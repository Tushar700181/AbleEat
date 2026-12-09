/**
 * API service for food analysis
 */

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

// Read a JSON body and surface the backend's own error message when there is one
async function readJson(response) {
  let body = null;
  try {
    body = await response.json();
  } catch {
    // not JSON
  }
  if (!response.ok || body?.error) {
    throw new Error(body?.error || `HTTP error! status: ${response.status}`);
  }
  return body;
}

class FoodAnalysisAPI {
  /**
   * Analyze a food image
   * @param {string} imageData - Base64 data URL of the image
   * @param {boolean} isFresh - true for fresh produce, false for packed food
   * @param {object} userProfile - User profile data
   * @returns {Promise<object>} Analysis results
   */
  async analyzeFood(imageData, isFresh = false, userProfile = {}) {
    if (!imageData || typeof imageData !== 'string') {
      throw new Error('Invalid image data provided');
    }
    const response = await fetch(`${API_BASE_URL}/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ image: imageData, is_fresh: isFresh, user_profile: userProfile })
    });
    return readJson(response);
  }

  /**
   * Get supported fresh food items
   * @returns {Promise<string[]>} List of supported items
   */
  async getSupportedItems() {
    const result = await readJson(await fetch(`${API_BASE_URL}/supported-items`));
    return result.supported_items || [];
  }

  /**
   * Chat with the AI nutrition assistant
   * @param {string} message - User message
   * @param {object} userProfile - User profile data
   * @param {object} analysisContext - Recent analysis context
   * @returns {Promise<string>} AI response
   */
  async chatWithAI(message, userProfile = {}, analysisContext = {}, healthReport = '') {
    const response = await fetch(`${API_BASE_URL}/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message,
        user_profile: userProfile,
        analysis_context: analysisContext,
        health_report: healthReport || undefined
      })
    });
    const result = await readJson(response);
    return result.response;
  }

  /**
   * Read the text out of a health report (PDF or .txt). The server keeps nothing:
   * the text comes back and is stored with the profile in this browser.
   * @param {File} file
   * @returns {Promise<{text: string, pages: number, truncated: boolean}>}
   */
  async uploadReport(file) {
    const form = new FormData();
    form.append('file', file);
    return readJson(await fetch(`${API_BASE_URL}/report`, { method: 'POST', body: form }));
  }

  /**
   * Health check
   * @returns {Promise<object>} Health status
   */
  async healthCheck() {
    return readJson(await fetch(`${API_BASE_URL}/health`));
  }

  /**
   * Transform backend response to frontend format
   * @param {object} backendResponse - Response from backend API
   * @param {boolean} isFresh - Whether it was fresh food analysis
   * @returns {object} Transformed response for frontend
   */
  transformResponse(backendResponse, isFresh) {
    const isBuy = (rec) => String(rec?.decision || '').trim().toLowerCase() === 'buy';
    if (backendResponse.error) {
      return {
        error: backendResponse.error,
        items: []
      };
    }

    if (isFresh) {
      // Transform fresh food response
      const detection = backendResponse.detection || {};
      const nutrition = backendResponse.nutrition || {};
      const recommendation = backendResponse.recommendation || {};

      return {
        items: [{
          name: detection.item || 'Unknown',
          type: 'fresh',
          confidence: detection.confidence || 0,
          decision: isBuy(recommendation) ? 'EAT' : 'AVOID',
          ingredients: [detection.item || 'Unknown'],
          warnings: isBuy(recommendation) ? [] : [recommendation.reasoning || 'Not recommended'],
          nutrition: {
            calories: nutrition.calories_per_100g || '0',
            sugar: nutrition.sugar_grams_per_100g || '0',
            fiber: nutrition.fiber_grams_per_100g || '0',
            nutrients: nutrition.main_nutrients || [],
            benefits: nutrition.health_benefits || []
          },
          recommendation: {
            reasoning: recommendation.reasoning || '',
            serving: recommendation.serving_suggestion || '',
            timing: recommendation.best_time_to_eat || ''
          }
        }],
        user: backendResponse.user || 'User'
      };
    } else {
      // Transform packed food response
      const product = backendResponse.product || {};
      const recommendation = backendResponse.recommendation || {};

      return {
        items: [{
          name: product.product_name || 'Unknown Product',
          type: 'packed',
          decision: isBuy(recommendation) ? 'EAT' : 'AVOID',
          ingredients: product.ingredients || [],
          warnings: isBuy(recommendation) ? [] : [recommendation.reasoning || 'Not recommended'],
          nutrition: {
            calories: product.calories || '0',
            sugar: product.sugar_grams || '0',
            protein: product.protein_grams || '0'
          },
          recommendation: {
            reasoning: recommendation.reasoning || ''
          }
        }],
        user: backendResponse.user || 'User'
      };
    }
  }
}

// Export singleton instance
export const foodAPI = new FoodAnalysisAPI();
export default foodAPI;
"""
Simple API endpoint for food analysis
Handles both fresh and packed food analysis
"""

from flask import Flask, request, jsonify
from flask_cors import CORS
import os
import tempfile
from unified_analyzer import UnifiedFoodAnalyzer

app = Flask(__name__)
CORS(app)  # Enable CORS for frontend communication

# Initialize the unified analyzer
analyzer = UnifiedFoodAnalyzer()

@app.route('/analyze', methods=['POST'])
def analyze_food():
    """
    Analyze food image
    
    Expected JSON payload:
    {
        "image": "base64_encoded_image_data",
        "is_fresh": true/false,
        "user_profile": {
            "name": "User Name",
            "age": 25,
            "goal": "Weight loss",
            "allergies": ["nuts"],
            "height": "170cm",
            "weight": "70kg"
        }
    }
    """
    try:
        data = request.get_json()
        
        if not data:
            return jsonify({"error": "No data provided"}), 400
        
        # Get parameters
        image_data = data.get('image')
        is_fresh = data.get('is_fresh', False)
        user_profile = data.get('user_profile', {})
        
        if not image_data:
            return jsonify({"error": "No image data provided"}), 400
        
        # Decode base64 image and save temporarily
        import base64
        try:
            image_bytes = base64.b64decode(image_data)
        except Exception as e:
            return jsonify({"error": "Invalid image data"}), 400
        
        # Save to temporary file
        with tempfile.NamedTemporaryFile(delete=False, suffix='.jpg') as temp_file:
            temp_file.write(image_bytes)
            temp_path = temp_file.name
        
        try:
            # Update analyzer with user profile
            if user_profile:
                analyzer.update_user_profile(user_profile)
            
            # Analyze the food
            results = analyzer.analyze_food(temp_path, is_fresh, user_profile)
            
            # Clean up temp file
            os.unlink(temp_path)
            
            return jsonify(results)
            
        except Exception as e:
            # Clean up temp file on error
            if os.path.exists(temp_path):
                os.unlink(temp_path)
            raise e
            
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/supported-items', methods=['GET'])
def get_supported_items():
    """Get list of supported fresh food items"""
    try:
        items = analyzer.get_supported_fresh_items()
        return jsonify({"supported_items": items})
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({"status": "healthy", "message": "Food analyzer API is running"})

if __name__ == '__main__':
    print("🚀 Starting Food Analysis API...")
    print("📦 Packed food analysis: ✅")
    print("🥬 Fresh food analysis: ✅")
    print("🌐 API ready at http://localhost:5000")
    
    app.run(debug=True, host='0.0.0.0', port=5000)
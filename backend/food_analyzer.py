"""
Sprint 1: Clean Food Analysis Backend
Upload image -> Extract text -> Get buy/not buy recommendation
"""

import os
import base64
import requests
import json
from typing import Dict
from groq import Groq
from dotenv import load_dotenv

load_dotenv()

class FoodAnalyzer:
    def __init__(self):
        """Initialize with API keys and user profile"""
        self.vision_api_key = os.environ.get('VISION_API_KEY')
        self.groq_client = Groq(api_key=os.environ.get('GROQ_API_KEY'))
        self.vision_api_url = f"https://vision.googleapis.com/v1/images:annotate?key={self.vision_api_key}"
        
        # User profile (fake data - replace later)
        self.user_profile = {
            "name": "Alex Johnson",
            "age": 28,
            "goal": "Weight loss and muscle gain",
            "target_daily_calories": 2200,
            "target_protein": "120g"
        }
    
    def extract_text_from_image(self, image_path: str) -> str:
        """Extract text from image using Google Vision API"""
        try:
            with open(image_path, 'rb') as image_file:
                image_content = image_file.read()
                image_base64 = base64.b64encode(image_content).decode('utf-8')
            
            request_payload = {
                "requests": [{
                    "image": {"content": image_base64},
                    "features": [{"type": "TEXT_DETECTION", "maxResults": 100}]
                }]
            }
            
            response = requests.post(self.vision_api_url, json=request_payload, 
                                   headers={'Content-Type': 'application/json'})
            
            if response.status_code != 200:
                return ""
            
            result = response.json()
            responses = result.get('responses', [])
            
            if not responses or 'textAnnotations' not in responses[0]:
                return ""
            
            return responses[0]['textAnnotations'][0]['description']
            
        except Exception as e:
            print(f"Error extracting text: {str(e)}")
            return ""
    
    def parse_nutrition_info(self, raw_text: str) -> Dict:
        """Parse ingredients and nutrition from raw text"""
        try:
            prompt = f"""
            Extract key information from this food package text: {raw_text}
            
            Return JSON format:
            {{
                "product_name": "brand and product name",
                "ingredients": ["ingredient1", "ingredient2"],
                "sugar_grams": "number only (e.g. 16)",
                "protein_grams": "number only (e.g. 2)",
                "calories": "number only (e.g. 140)"
            }}
            """
            
            response = self.groq_client.chat.completions.create(
                messages=[{"role": "user", "content": prompt}],
                model=os.environ.get('GROQ_TEXT_MODEL', 'llama-3.1-8b-instant'),
                temperature=0.1,
                max_tokens=500
            )
            
            result = response.choices[0].message.content.strip()
            
            # Clean JSON
            if "```json" in result:
                result = result.split("```json")[1].split("```")[0]
            elif "```" in result:
                result = result.split("```")[1].split("```")[0]
            
            return json.loads(result.strip())
                
        except Exception as e:
            print(f"Error parsing nutrition: {str(e)}")
            return {"product_name": "Unknown", "ingredients": [], "sugar_grams": "0", "protein_grams": "0", "calories": "0"}
    
    def get_recommendation(self, nutrition_data: Dict) -> Dict:
        """Get buy/not buy recommendation"""
        try:
            system_prompt = f"""
            You are a strict dietician. User goal: {self.user_profile['goal']}
            
            RULES FOR WEIGHT LOSS:
            - Sugar >10g = NOT BUY
            - Protein <5g + High sugar = NOT BUY  
            - Artificial colors/preservatives = NOT BUY
            - Processed junk food = NOT BUY
            
            Return ONLY JSON:
            {{
                "decision": "buy" or "not buy",
                "reasoning": "2-3 sentence explanation focusing on sugar/protein/health"
            }}
            """
            
            user_prompt = f"""
            Product: {nutrition_data.get('product_name', 'Unknown')}
            Sugar: {nutrition_data.get('sugar_grams', '0')}g
            Protein: {nutrition_data.get('protein_grams', '0')}g
            Calories: {nutrition_data.get('calories', '0')}
            Ingredients: {', '.join(nutrition_data.get('ingredients', [])[:5])}
            
            Should user buy this for weight loss goal?
            """
            
            response = self.groq_client.chat.completions.create(
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt}
                ],
                model=os.environ.get('GROQ_TEXT_MODEL', 'llama-3.1-8b-instant'),
                temperature=0.1,
                max_tokens=300
            )
            
            result = response.choices[0].message.content.strip()
            
            # Clean JSON
            if "```json" in result:
                result = result.split("```json")[1].split("```")[0]
            elif "```" in result:
                result = result.split("```")[1].split("```")[0]
            
            return json.loads(result.strip())
            
        except Exception as e:
            print(f"Error getting recommendation: {str(e)}")
            return {"decision": "not buy", "reasoning": "Unable to analyze product safely"}
    
    def analyze_food_product(self, image_path: str) -> Dict:
        """Complete analysis pipeline"""
        print(f"🎯 Analyzing: {image_path}")
        
        # Extract text
        raw_text = self.extract_text_from_image(image_path)
        if not raw_text:
            return {"error": "Could not extract text from image"}
        
        print(f"✅ Extracted {len(raw_text)} characters")
        
        # Parse nutrition
        nutrition_data = self.parse_nutrition_info(raw_text)
        print(f"✅ Parsed: {nutrition_data['product_name']}")
        
        # Get recommendation
        recommendation = self.get_recommendation(nutrition_data)
        print(f"✅ Decision: {recommendation['decision'].upper()}")
        
        return {
            "product": nutrition_data,
            "recommendation": recommendation,
            "user": self.user_profile['name']
        }

def main():
    """Test the analyzer"""
    analyzer = FoodAnalyzer()
    
    test_image = "t8.png"
    if not os.path.exists(test_image):
        print(f"❌ Image not found: {test_image}")
        return
    
    # Analyze
    results = analyzer.analyze_food_product(test_image)
    
    if "error" in results:
        print(f"❌ {results['error']}")
        return
    
    # Display results
    print(f"\n📊 RESULTS FOR {results['user']}")
    print("=" * 40)
    
    product = results['product']
    rec = results['recommendation']
    
    print(f"📦 Product: {product['product_name']}")
    print(f"🧪 Sugar: {product['sugar_grams']}g | Protein: {product['protein_grams']}g")
    print(f"🔥 Calories: {product['calories']}")
    
    decision_emoji = "✅" if rec['decision'] == "buy" else "❌"
    print(f"\n{decision_emoji} DECISION: {rec['decision'].upper()}")
    print(f"💭 Reasoning: {rec['reasoning']}")

if __name__ == "__main__":
    main()
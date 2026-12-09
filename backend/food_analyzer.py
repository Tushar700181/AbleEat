"""
Sprint 1: Clean Food Analysis Backend
Upload image -> Extract text -> Get buy/not buy recommendation
"""

import os
import base64
import requests
import json
import re
from typing import Dict, Optional
from groq import Groq
from dotenv import load_dotenv
from profile_utils import clean_profile, describe_profile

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
        """Read the label text: Google Vision OCR if a key is set, otherwise
        (or if it finds nothing) a Groq vision model, so the app also works
        with only a free Groq key."""
        text = ""
        if self.vision_api_key:
            text = self._ocr_with_google_vision(image_path)
        if not text:
            text = self._ocr_with_groq_vision(image_path)
        return text

    def _ocr_with_groq_vision(self, image_path: str) -> str:
        """Read the label with a Groq vision model (free-tier friendly fallback)"""
        try:
            from PIL import Image
            import io
            with Image.open(image_path) as img:
                img = img.convert("RGB")
                img.thumbnail((1280, 1280))
                buf = io.BytesIO()
                img.save(buf, format="JPEG", quality=90)
            data_url = "data:image/jpeg;base64," + base64.b64encode(buf.getvalue()).decode("utf-8")

            response = self.groq_client.chat.completions.create(
                model=os.environ.get('GROQ_VISION_MODEL', 'qwen/qwen3.8-27b'),
                messages=[{
                    "role": "user",
                    "content": [
                        {"type": "text", "text": (
                            "Transcribe all readable text on this food package: product name, "
                            "ingredients list and nutrition facts table. Output only the text. "
                            "If there is no readable text, output nothing."
                        )},
                        {"type": "image_url", "image_url": {"url": data_url}},
                    ],
                }],
                temperature=0,
                max_tokens=2000,
            )
            text = response.choices[0].message.content or ""
            return re.sub(r"<think>.*?</think>", "", text, flags=re.S).strip()
        except Exception as e:
            print(f"Error reading label with Groq vision: {str(e)}")
            return ""

    def _ocr_with_google_vision(self, image_path: str) -> str:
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
                model=os.environ.get('GROQ_TEXT_MODEL', 'openai/gpt-oss-20b'),
                temperature=0.1,
                max_tokens=2000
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
    
    def get_recommendation(self, nutrition_data: Dict, user_profile: Optional[Dict] = None) -> Dict:
        """Get buy/not buy recommendation for this user's goal and allergies"""
        try:
            profile = clean_profile(user_profile or self.user_profile)
            system_prompt = f"""
            You are a strict dietician. Decide if this user should buy the product.

            User profile:
            {describe_profile(profile)}

            RULES:
            - If any ingredient matches one of the user's allergies or dietary needs
              (e.g. dairy, peanuts, gluten, vegan), the answer is NOT BUY and the
              reasoning must name that ingredient.
            - Weight loss: sugar >10g, high calories with low protein, or processed
              junk food = NOT BUY.
            - Weight gain / muscle gain: prefer high protein and calorie dense
              whole foods; sugary junk food is still NOT BUY.
            - Health maintenance / healthy eating: avoid high sugar, artificial
              colours and preservatives.

            Return ONLY JSON:
            {{
                "decision": "buy" or "not buy",
                "reasoning": "2-3 sentence explanation that mentions the user's goal (and allergy if relevant)"
            }}
            """

            user_prompt = f"""
            Product: {nutrition_data.get('product_name', 'Unknown')}
            Sugar: {nutrition_data.get('sugar_grams', '0')}g
            Protein: {nutrition_data.get('protein_grams', '0')}g
            Calories: {nutrition_data.get('calories', '0')}
            Ingredients: {', '.join(nutrition_data.get('ingredients', [])[:15])}

            Should this user buy it for their goal: {profile['goal']}?
            """

            response = self.groq_client.chat.completions.create(
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt}
                ],
                model=os.environ.get('GROQ_TEXT_MODEL', 'openai/gpt-oss-20b'),
                temperature=0.1,
                max_tokens=2000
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
    
    def analyze_food_product(self, image_path: str, user_profile: Optional[Dict] = None) -> Dict:
        """Complete analysis pipeline"""
        print(f"🎯 Analyzing: {image_path}")
        
        # Extract text
        raw_text = self.extract_text_from_image(image_path)
        if not raw_text:
            return {"error": "Couldn't read any text on the label. Try a closer, sharper photo of the ingredients or nutrition table."}
        
        print(f"✅ Extracted {len(raw_text)} characters")
        
        # Parse nutrition
        nutrition_data = self.parse_nutrition_info(raw_text)
        print(f"✅ Parsed: {nutrition_data['product_name']}")
        
        # Get recommendation
        recommendation = self.get_recommendation(nutrition_data, user_profile)
        print(f"✅ Decision: {recommendation['decision'].upper()}")
        
        return {
            "product": nutrition_data,
            "recommendation": recommendation,
            "user": clean_profile(user_profile or self.user_profile)['name']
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
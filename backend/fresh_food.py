"""
Fresh Food Analysis Backend
Upload image -> Detect fruit/vegetable -> Get buy/not buy recommendation
Uses Hugging Face model for fruit/vegetable detection
"""

import os
import cv2
import torch
import torchvision.transforms as transforms
from transformers import AutoModelForImageClassification
from PIL import Image
import json
from typing import Dict
from groq import Groq
from dotenv import load_dotenv

load_dotenv()

class FreshFoodAnalyzer:
    def __init__(self):
        """Initialize with Hugging Face model and user profile"""
        self.groq_client = Groq(api_key=os.environ.get('GROQ_API_KEY'))
        
        # Load the Hugging Face model
        print("🤖 Loading Hugging Face model...")
        self.model = AutoModelForImageClassification.from_pretrained(
            "jazzmacedo/fruits-and-vegetables-detector-36"
        )
        
        # Get the list of labels from the model's configuration
        self.labels = list(self.model.config.id2label.values())
        
        # Define the preprocessing transformation
        self.preprocess = transforms.Compose([
            transforms.Resize((224, 224)),
            transforms.ToTensor(),
            transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225])
        ])
        
        print(f"✅ Model loaded with {len(self.labels)} fruit/vegetable classes")
        
        # User profile (will be passed from frontend later)
        self.user_profile = {
            "name": "Alex Johnson",
            "age": 28,
            "goal": "Weight loss and muscle gain",
            "target_daily_calories": 2200,
            "target_protein": "120g",
            "allergies": [],
            "health_conditions": []
        }
    
    def detect_fruit_vegetable(self, image_path: str) -> Dict:
        """Detect fruit/vegetable using Hugging Face model"""
        try:
            # Load and preprocess image
            image = cv2.imread(image_path)
            if image is None:
                return {"error": "Could not load image"}
            
            # Convert BGR to RGB
            image = cv2.cvtColor(image, cv2.COLOR_BGR2RGB)
            pil_image = Image.fromarray(image)
            
            # Preprocess for model
            input_tensor = self.preprocess(pil_image).unsqueeze(0)
            
            # Run inference
            with torch.no_grad():
                outputs = self.model(input_tensor)
            
            # Get prediction
            predicted_idx = torch.argmax(outputs.logits, dim=1).item()
            predicted_label = self.labels[predicted_idx]
            
            # Get confidence score
            probabilities = torch.nn.functional.softmax(outputs.logits, dim=1)
            confidence = probabilities[0][predicted_idx].item()
            
            return {
                "detected_item": predicted_label,
                "confidence": round(confidence * 100, 2),
                "all_labels": self.labels
            }
            
        except Exception as e:
            print(f"Error in fruit/vegetable detection: {str(e)}")
            return {"error": f"Detection failed: {str(e)}"}
    
    def get_nutrition_info(self, fruit_vegetable: str) -> Dict:
        """Get nutrition information for detected fruit/vegetable using AI"""
        try:
            prompt = f"""
            Provide nutrition information for: {fruit_vegetable}
            
            Return JSON format with typical values per 100g:
            {{
                "name": "{fruit_vegetable}",
                "calories_per_100g": "number only",
                "sugar_grams_per_100g": "number only", 
                "fiber_grams_per_100g": "number only",
                "vitamin_c_mg_per_100g": "number only",
                "potassium_mg_per_100g": "number only",
                "main_nutrients": ["nutrient1", "nutrient2", "nutrient3"],
                "health_benefits": ["benefit1", "benefit2", "benefit3"]
            }}
            """
            
            response = self.groq_client.chat.completions.create(
                messages=[{"role": "user", "content": prompt}],
                model="llama-3.1-8b-instant",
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
            print(f"Error getting nutrition info: {str(e)}")
            return {
                "name": fruit_vegetable,
                "calories_per_100g": "50",
                "sugar_grams_per_100g": "10",
                "fiber_grams_per_100g": "2",
                "vitamin_c_mg_per_100g": "20",
                "potassium_mg_per_100g": "200",
                "main_nutrients": ["Vitamin C", "Fiber", "Potassium"],
                "health_benefits": ["Antioxidants", "Digestive health", "Heart health"]
            }
    
    def get_fresh_food_recommendation(self, nutrition_data: Dict, user_profile: Dict = None) -> Dict:
        """Get buy/not buy recommendation for fresh produce"""
        try:
            profile = user_profile or self.user_profile
            
            # Safely get profile values with defaults
            goal = profile.get('goal', 'healthy eating')
            allergies = profile.get('allergies', [])
            name = profile.get('name', 'User')
            
            system_prompt = f"""
            You are a nutritionist specializing in fresh produce. 
            User goal: {goal}
            User allergies: {', '.join(allergies) if allergies else 'None'}
            
            RULES FOR FRESH PRODUCE RECOMMENDATIONS:
            - Fresh fruits/vegetables are generally healthy
            - Consider user's goal (weight loss, muscle gain, etc.)
            - Check for allergies
            - High sugar fruits may not be ideal for weight loss in large quantities
            - Vegetables are almost always recommended
            - Consider seasonal availability and freshness
            
            Return ONLY JSON:
            {{
                "decision": "buy" or "not buy",
                "reasoning": "2-3 sentence explanation focusing on health benefits and user goals",
                "serving_suggestion": "recommended serving size and preparation",
                "best_time_to_eat": "morning/afternoon/evening recommendation"
            }}
            """
            
            user_prompt = f"""
            Fresh produce: {nutrition_data.get('name', 'Unknown')}
            Calories per 100g: {nutrition_data.get('calories_per_100g', '0')}
            Sugar per 100g: {nutrition_data.get('sugar_grams_per_100g', '0')}g
            Fiber per 100g: {nutrition_data.get('fiber_grams_per_100g', '0')}g
            Main nutrients: {', '.join(nutrition_data.get('main_nutrients', []))}
            Health benefits: {', '.join(nutrition_data.get('health_benefits', []))}
            
            Should user buy this for their goal: {goal}?
            """
            
            response = self.groq_client.chat.completions.create(
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt}
                ],
                model="llama-3.1-8b-instant",
                temperature=0.1,
                max_tokens=400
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
            return {
                "decision": "buy", 
                "reasoning": "Fresh produce is generally healthy and recommended.",
                "serving_suggestion": "1-2 servings per day",
                "best_time_to_eat": "anytime"
            }
    
    def analyze_fresh_food(self, image_path: str, user_profile: Dict = None) -> Dict:
        """Complete fresh food analysis pipeline"""
        print(f"🥬 Analyzing fresh food: {image_path}")
        
        # Detect fruit/vegetable
        detection_result = self.detect_fruit_vegetable(image_path)
        if "error" in detection_result:
            return {"error": detection_result["error"]}
        
        detected_item = detection_result["detected_item"]
        confidence = detection_result["confidence"]
        
        print(f"✅ Detected: {detected_item} (confidence: {confidence}%)")
        
        # Get nutrition information
        nutrition_data = self.get_nutrition_info(detected_item)
        print(f"✅ Got nutrition info for: {nutrition_data['name']}")
        
        # Get recommendation
        recommendation = self.get_fresh_food_recommendation(nutrition_data, user_profile)
        print(f"✅ Decision: {recommendation['decision'].upper()}")
        
        return {
            "detection": {
                "item": detected_item,
                "confidence": confidence,
                "type": "fresh_produce"
            },
            "nutrition": nutrition_data,
            "recommendation": recommendation,
            "user": (user_profile or self.user_profile)['name']
        }

def main():
    """Test the fresh food analyzer"""
    analyzer = FreshFoodAnalyzer()
    
    # Test with a sample image (you can change this)
    test_image = "test.jpg"  # Make sure you have a fruit/vegetable image
    
    if not os.path.exists(test_image):
        print(f"❌ Image not found: {test_image}")
        print("Please provide a fruit or vegetable image for testing")
        return
    
    # Analyze
    results = analyzer.analyze_fresh_food(test_image)
    
    if "error" in results:
        print(f"❌ {results['error']}")
        return
    
    # Display results
    print(f"\n🥬 FRESH FOOD ANALYSIS FOR {results['user']}")
    print("=" * 50)
    
    detection = results['detection']
    nutrition = results['nutrition']
    rec = results['recommendation']
    
    print(f"🔍 Detected: {detection['item']} (confidence: {detection['confidence']}%)")
    print(f"🧪 Calories: {nutrition['calories_per_100g']}/100g | Sugar: {nutrition['sugar_grams_per_100g']}g/100g")
    print(f"🌟 Key nutrients: {', '.join(nutrition['main_nutrients'])}")
    print(f"💚 Benefits: {', '.join(nutrition['health_benefits'])}")
    
    decision_emoji = "✅" if rec['decision'] == "buy" else "❌"
    print(f"\n{decision_emoji} DECISION: {rec['decision'].upper()}")
    print(f"💭 Reasoning: {rec['reasoning']}")
    print(f"🍽️ Serving: {rec['serving_suggestion']}")
    print(f"⏰ Best time: {rec['best_time_to_eat']}")

if __name__ == "__main__":
    main()
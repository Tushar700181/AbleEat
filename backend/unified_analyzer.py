"""
Unified Food Analysis Backend
Handles both packed food (OCR + ingredients) and fresh food (HF model + nutrition)
Routes analysis based on food type toggle from frontend
"""

import os
from typing import Dict, Optional
from food_analyzer import FoodAnalyzer
from fresh_food import FreshFoodAnalyzer

class UnifiedFoodAnalyzer:
    def __init__(self):
        """Initialize both analyzers"""
        print("🚀 Initializing Unified Food Analyzer...")
        
        # Initialize both analyzers
        self.packed_analyzer = FoodAnalyzer()
        self.fresh_analyzer = FreshFoodAnalyzer()
        
        print("✅ Both analyzers ready!")
    
    def analyze_food(self, image_path: str, is_fresh: bool = False, user_profile: Optional[Dict] = None) -> Dict:
        """
        Analyze food based on type
        
        Args:
            image_path: Path to the food image
            is_fresh: True for fresh produce, False for packed food
            user_profile: User's dietary profile and preferences
        
        Returns:
            Analysis results with recommendation
        """
        
        if not os.path.exists(image_path):
            return {"error": f"Image not found: {image_path}"}
        
        try:
            if is_fresh:
                print("🥬 Analyzing as FRESH PRODUCE...")
                return self.fresh_analyzer.analyze_fresh_food(image_path, user_profile)
            else:
                print("📦 Analyzing as PACKED FOOD...")
                # For packed food, we use the existing analyzer
                # Note: The existing analyzer doesn't take user_profile yet
                return self.packed_analyzer.analyze_food_product(image_path)
                
        except Exception as e:
            return {"error": f"Analysis failed: {str(e)}"}
    
    def get_supported_fresh_items(self) -> list:
        """Get list of fruits/vegetables the model can detect"""
        return self.fresh_analyzer.labels
    
    def update_user_profile(self, profile: Dict):
        """Update user profile for both analyzers"""
        self.packed_analyzer.user_profile.update(profile)
        self.fresh_analyzer.user_profile.update(profile)

def main():
    """Test the unified analyzer with both food types"""
    analyzer = UnifiedFoodAnalyzer()
    
    # Test user profile
    test_profile = {
        "name": "Test User",
        "age": 25,
        "goal": "Weight loss",
        "allergies": ["nuts"],
        "target_daily_calories": 1800
    }
    
    # Update profile
    analyzer.update_user_profile(test_profile)
    
    print("\n" + "="*60)
    print("TESTING UNIFIED FOOD ANALYZER")
    print("="*60)
    
    # Test fresh food analysis
    fresh_image = "test.jpg"  # Should be a fruit/vegetable
    if os.path.exists(fresh_image):
        print(f"\n🥬 TESTING FRESH FOOD: {fresh_image}")
        fresh_results = analyzer.analyze_food(fresh_image, is_fresh=True, user_profile=test_profile)
        
        if "error" not in fresh_results:
            print(f"✅ Fresh analysis successful!")
            print(f"Detected: {fresh_results['detection']['item']}")
            print(f"Decision: {fresh_results['recommendation']['decision']}")
        else:
            print(f"❌ Fresh analysis failed: {fresh_results['error']}")
    
    # Test packed food analysis  
    packed_image = "backend/t8.png"  # Should be a packaged food
    if os.path.exists(packed_image):
        print(f"\n📦 TESTING PACKED FOOD: {packed_image}")
        packed_results = analyzer.analyze_food(packed_image, is_fresh=False)
        
        if "error" not in packed_results:
            print(f"✅ Packed analysis successful!")
            print(f"Product: {packed_results['product']['product_name']}")
            print(f"Decision: {packed_results['recommendation']['decision']}")
        else:
            print(f"❌ Packed analysis failed: {packed_results['error']}")
    
    # Show supported fresh items
    print(f"\n🎯 SUPPORTED FRESH ITEMS ({len(analyzer.get_supported_fresh_items())}):")
    supported_items = analyzer.get_supported_fresh_items()[:10]  # Show first 10
    print(", ".join(supported_items))
    if len(analyzer.get_supported_fresh_items()) > 10:
        print(f"... and {len(analyzer.get_supported_fresh_items()) - 10} more")

if __name__ == "__main__":
    main()
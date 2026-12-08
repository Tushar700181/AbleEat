"""
Simple usage example
"""

from food_analyzer import FoodAnalyzer

def analyze_food(image_path):
    """Analyze food and return recommendation"""
    analyzer = FoodAnalyzer()
    return analyzer.analyze_food_product(image_path)

# Example usage
if __name__ == "__main__":
    result = analyze_food("t8.png")
    
    if "error" not in result:
        recommendation = result['recommendation']
        print(f"Decision: {recommendation['decision']}")
        print(f"Reason: {recommendation['reasoning']}")
    else:
        print("Error:", result['error'])
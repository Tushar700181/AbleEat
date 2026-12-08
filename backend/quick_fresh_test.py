"""
Quick test of fresh food detection with a real image
"""

import os
from fresh_food import FreshFoodAnalyzer

def test_fresh_detection():
    print("🧪 Quick Fresh Food Test")
    print("=" * 30)
    
    # Initialize analyzer
    analyzer = FreshFoodAnalyzer()
    
    # Test with available images
    test_images = ["../test.jpg", "../t2.jpg", "../t3.png", "../t4.png", "../t5.png"]
    
    for image_path in test_images:
        if os.path.exists(image_path):
            print(f"\n🖼️  Testing: {image_path}")
            
            try:
                # Just test detection (not full analysis to save time)
                detection_result = analyzer.detect_fruit_vegetable(image_path)
                
                if "error" not in detection_result:
                    print(f"✅ Detected: {detection_result['detected_item']}")
                    print(f"✅ Confidence: {detection_result['confidence']}%")
                    
                    # Quick recommendation
                    if detection_result['confidence'] > 70:
                        print("🎯 High confidence - good for analysis!")
                    else:
                        print("⚠️  Lower confidence - may need better image")
                        
                    return True  # Found a working example
                else:
                    print(f"❌ Error: {detection_result['error']}")
                    
            except Exception as e:
                print(f"❌ Failed: {e}")
    
    print("\n❌ No suitable test images found")
    return False

if __name__ == "__main__":
    success = test_fresh_detection()
    if success:
        print(f"\n🎉 Fresh food detection is working!")
        print("Ready for frontend integration!")
    else:
        print(f"\n⚠️  Add some fruit/vegetable images for testing")
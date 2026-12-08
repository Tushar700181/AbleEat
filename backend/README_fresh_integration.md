# Fresh Food Integration

This integration adds Hugging Face-powered fresh produce analysis to your existing food analyzer backend.

## 🚀 Features

- **Dual Analysis**: Handles both packed food (OCR) and fresh produce (AI vision)
- **Smart Routing**: Automatically uses the right analyzer based on food type toggle
- **Unified API**: Single endpoint for both analysis types
- **Rich Recommendations**: Personalized buy/not buy decisions with serving suggestions

## 📁 New Files

- `fresh_food.py` - Hugging Face model integration for fruit/vegetable detection
- `unified_analyzer.py` - Routes between packed and fresh food analysis
- `api.py` - Flask API endpoint for frontend integration
- `test_fresh_integration.py` - Test suite for the integration

## 🔧 Setup

1. **Install Dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

2. **Environment Variables** (same as existing):
   ```
   GROQ_API_KEY=your_groq_key
   VISION_API_KEY=your_google_vision_key  # Only needed for packed food
   ```

3. **Test the Integration**:
   ```bash
   python test_fresh_integration.py
   ```

4. **Start the API**:
   ```bash
   python api.py
   ```

## 🌐 API Usage

### Analyze Food
```http
POST /analyze
Content-Type: application/json

{
  "image": "base64_encoded_image_data",
  "is_fresh": true,  // true for fresh produce, false for packed food
  "user_profile": {
    "name": "John Doe",
    "age": 30,
    "goal": "Weight loss",
    "allergies": ["nuts"],
    "height": "180cm",
    "weight": "75kg"
  }
}
```

### Response Format

**Fresh Produce Response**:
```json
{
  "detection": {
    "item": "apple",
    "confidence": 95.2,
    "type": "fresh_produce"
  },
  "nutrition": {
    "name": "apple",
    "calories_per_100g": "52",
    "sugar_grams_per_100g": "10",
    "fiber_grams_per_100g": "2",
    "main_nutrients": ["Vitamin C", "Fiber", "Potassium"],
    "health_benefits": ["Antioxidants", "Heart health", "Digestive health"]
  },
  "recommendation": {
    "decision": "buy",
    "reasoning": "Apples are excellent for weight loss due to high fiber and low calories.",
    "serving_suggestion": "1-2 medium apples per day",
    "best_time_to_eat": "morning or as snack"
  },
  "user": "John Doe"
}
```

**Packed Food Response** (existing format):
```json
{
  "product": {
    "product_name": "Granola Bar",
    "ingredients": ["oats", "honey", "nuts"],
    "sugar_grams": "12",
    "protein_grams": "4",
    "calories": "150"
  },
  "recommendation": {
    "decision": "not buy",
    "reasoning": "High sugar content exceeds daily limit for weight loss."
  },
  "user": "John Doe"
}
```

## 🤖 Supported Fresh Items

The Hugging Face model can detect 36 different fruits and vegetables:
- Common fruits: apple, banana, orange, strawberry, etc.
- Vegetables: carrot, broccoli, tomato, lettuce, etc.
- Get full list via: `GET /supported-items`

## 🔄 Frontend Integration

Update your frontend toggle to send the `is_fresh` parameter:

```javascript
// When user toggles between packed/fresh
const analysisData = {
  image: base64ImageData,
  is_fresh: isFreshToggleEnabled,  // true/false based on toggle
  user_profile: {
    name: userProfile.name,
    age: userProfile.age,
    goal: userProfile.goal,
    allergies: userProfile.allergies,
    // ... other profile data
  }
};

fetch('/analyze', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(analysisData)
});
```

## 🧪 Testing

Run the test suite to verify everything works:

```bash
cd backend
python test_fresh_integration.py
```

The test will:
- ✅ Initialize both analyzers
- ✅ Test fresh food detection
- ✅ Test packed food analysis  
- ✅ Show supported items
- ✅ Verify API format

## 🚨 Troubleshooting

**Model Loading Issues**:
- First run downloads the HF model (~500MB)
- Ensure stable internet connection
- Check available disk space

**Detection Accuracy**:
- Model works best with clear, well-lit images
- Single fruit/vegetable per image recommended
- Confidence scores help assess reliability

**API Errors**:
- Check all dependencies installed
- Verify API keys in .env file
- Ensure images are valid base64 format

## 🎯 Next Steps

1. **Frontend Updates**: Update the Phase-1 frontend to use the new API
2. **User Profiles**: Enhance profile management with health conditions
3. **Batch Analysis**: Support multiple items in one image
4. **Offline Mode**: Cache model for offline usage

The integration is ready for your frontend to consume! 🚀
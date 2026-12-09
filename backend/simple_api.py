"""
Simple API for testing - loads models on demand
"""

from flask import Flask, request, jsonify
from flask_cors import CORS
import os
import tempfile
import base64
from profile_utils import describe_profile

app = Flask(__name__)
CORS(app)

# Global instances (loaded on demand)
analyzer = None
rag_system = None

def get_analyzer():
    """Load analyzer on demand"""
    global analyzer
    if analyzer is None:
        print("🚀 Loading analyzer on first request...")
        from unified_analyzer import UnifiedFoodAnalyzer
        analyzer = UnifiedFoodAnalyzer()
        print("✅ Analyzer ready!")
    return analyzer

def get_rag_system():
    """Load RAG system on demand"""
    global rag_system
    if rag_system is None:
        print("🧠 Loading RAG system on first request...")
        if os.environ.get('ABLEEAT_LITE', '0').lower() in ('1', 'true', 'yes'):
            from rag_lite import HealthReportRAG   # free-hosting mode
        else:
            from rag import HealthReportRAG        # full LangChain + FAISS RAG
        rag_system = HealthReportRAG()
        rag_system.setup()
        print("✅ RAG system ready!")
    return rag_system

@app.route('/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    lite = os.environ.get('ABLEEAT_LITE', '0').lower() in ('1', 'true', 'yes')
    return jsonify({
        "status": "healthy",
        "message": "Food analyzer API is running",
        "mode": "lite" if lite else "full",
        "ocr": "google-vision" if os.environ.get('VISION_API_KEY') else "groq-vision",
    })

@app.route('/analyze', methods=['POST'])
def analyze_food():
    """Analyze food image"""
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
        try:
            # Remove data URL prefix if present
            if ',' in image_data:
                image_data = image_data.split(',')[1]
            image_bytes = base64.b64decode(image_data)
        except Exception as e:
            return jsonify({"error": f"Invalid image data: {str(e)}"}), 400
        
        # Save to temporary file
        with tempfile.NamedTemporaryFile(delete=False, suffix='.jpg') as temp_file:
            temp_file.write(image_bytes)
            temp_path = temp_file.name
        
        try:
            # Get analyzer (loads on first use)
            food_analyzer = get_analyzer()
            
            # The profile travels with the request (no shared server-side state,
            # so two users of the demo never mix up profiles)
            # Analyze the food
            results = food_analyzer.analyze_food(temp_path, is_fresh, user_profile)
            
            # Clean up temp file
            os.unlink(temp_path)
            
            return jsonify(results)
            
        except Exception as e:
            # Clean up temp file on error
            if os.path.exists(temp_path):
                os.unlink(temp_path)
            return jsonify({"error": f"Analysis failed: {str(e)}"}), 500
            
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/supported-items', methods=['GET'])
def get_supported_items():
    """Get list of supported fresh food items"""
    try:
        food_analyzer = get_analyzer()
        items = food_analyzer.get_supported_fresh_items()
        return jsonify({"supported_items": items})
    except Exception as e:
        return jsonify({"error": str(e)}), 500

MAX_REPORT_BYTES = 5 * 1024 * 1024   # 5 MB upload limit
MAX_REPORT_CHARS = 15000             # what we keep and send to the LLM


@app.route('/report', methods=['POST'])
def read_health_report():
    """Read the text of an uploaded health report (PDF or .txt).
    Nothing is stored: the text goes back to the browser, which keeps it
    with the profile and sends it along with each chat message."""
    upload = request.files.get('file')
    if not upload or not upload.filename:
        return jsonify({"error": "No file uploaded"}), 400

    data = upload.read(MAX_REPORT_BYTES + 1)
    if len(data) > MAX_REPORT_BYTES:
        return jsonify({"error": "File is too big (max 5 MB)"}), 413

    name = upload.filename.lower()
    try:
        if name.endswith('.pdf') or data[:5] == b'%PDF-':
            import io
            from pypdf import PdfReader
            reader = PdfReader(io.BytesIO(data))
            pages = len(reader.pages)
            text = "\n".join((page.extract_text() or "") for page in reader.pages[:30])
        elif name.endswith('.txt'):
            pages = 1
            text = data.decode('utf-8', errors='ignore')
        else:
            return jsonify({"error": "Please upload a PDF or .txt file"}), 400
    except Exception as e:
        return jsonify({"error": f"Couldn't read that file: {e}"}), 400

    text = " ".join(text.split())  # collapse whitespace from PDF layout
    if len(text) < 20:
        return jsonify({"error": "No readable text found. Is it a scanned image? Try a text-based PDF."}), 422

    return jsonify({
        "text": text[:MAX_REPORT_CHARS],
        "pages": pages,
        "truncated": len(text) > MAX_REPORT_CHARS,
    })


@app.route('/chat', methods=['POST'])
def chat_with_ai():
    """Chat with AI using RAG over the health report, personalised with the profile"""
    try:
        data = request.get_json()

        if not data:
            return jsonify({"error": "No data provided"}), 400

        message = data.get('message', '')
        analysis_context = data.get('analysis_context', {})
        user_profile = data.get('user_profile', {})
        health_report = (data.get('health_report') or '')[:MAX_REPORT_CHARS]

        if not message:
            return jsonify({"error": "No message provided"}), 400

        # Get RAG system (loads on first use)
        rag = get_rag_system()

        try:
            # Build the query: who the user is, what they just scanned, then the question
            parts = [f"About me (my AbleEat profile):\n{describe_profile(user_profile)}"]
            if analysis_context and 'last_analysis' in analysis_context:
                parts.append(f"I just analyzed: {analysis_context['last_analysis']}")
            parts.append(f"Question: {message}")
            enhanced_message = "\n\n".join(parts)

            # Uses the user's uploaded report when there is one, else the sample report
            ai_response = rag.query(enhanced_message, report=health_report or None)

            return jsonify({
                "response": ai_response,
                "report": "uploaded" if health_report else "sample",
                "status": "success"
            })

        except Exception as e:
            return jsonify({"error": f"RAG query failed: {str(e)}"}), 500

    except Exception as e:
        return jsonify({"error": str(e)}), 500

if __name__ == '__main__':
    print("🚀 Starting Food Analysis API...")
    print("📦 Packed food analysis: ✅")
    print("🥬 Fresh food analysis: ✅ (loads on first use)")
    print("🧠 RAG health assistant: ✅ (loads on first use)")
    print("🌐 API ready at http://localhost:5000")
    
    app.run(debug=True, host='0.0.0.0', port=int(os.environ.get('PORT', 5000)))
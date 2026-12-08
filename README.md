# AbleEat: AI-powered food analysis

AbleEat helps you decide whether to eat something. Point your camera at a packaged food label or a piece of fresh produce, and AbleEat reads it, checks it against your profile (allergies, goals, height and weight) and tells you **EAT** or **AVOID**, with the reasons. A built-in diet assistant answers follow-up questions.

![AbleEat screenshot](docs/screenshot.png)

## Features

- **Packed food analysis**: Google Vision OCR reads the ingredient label, and a Groq-hosted LLM judges it against your profile.
- **Fresh produce detection**: a Hugging Face image model identifies fruits and vegetables and returns nutrition per 100 g, a serving suggestion and the best time to eat it.
- **Diet assistant chat**: a RAG pipeline (LangChain + FAISS + Groq) answers nutrition questions using a health-report knowledge base and your latest scan.
- **Personal profile**: height, weight, gender, allergies and goal (weight loss, weight gain, maintenance) shape every recommendation.
- **Camera or upload**: live camera capture in the browser, or upload an existing photo.
- **Dark glass UI**: animated mesh-gradient background with frosted-glass panels.

## Tech stack

| Part | Tech |
|---|---|
| Frontend | React 19, Vite, Tailwind CSS, Lucide icons, `@paper-design/shaders-react` |
| Backend | Python, Flask, Flask-CORS |
| AI | Google Cloud Vision (OCR), Groq LLM (`llama-3.1-8b-instant`), Hugging Face Transformers, LangChain, FAISS, Sentence-Transformers |

## Project structure

```
AbleEat/
├── frontend/              React + Vite app
│   └── src/
│       ├── App.jsx        Page layout and app state
│       ├── services/api.js  Calls to the backend
│       ├── features/      camera, results, chat, profile
│       ├── components/    Mesh background, UI button
│       └── hooks/         Chat auto-scroll
└── backend/               Flask API
    ├── simple_api.py      API server (start here)
    ├── unified_analyzer.py  Routes packed vs fresh analysis
    ├── food_analyzer.py   Packed food: OCR + LLM
    ├── fresh_food.py      Fresh produce: image model + LLM
    ├── rag.py             Diet assistant (RAG)
    ├── vector_store/      Prebuilt FAISS index
    └── experiments/       Early OCR experiments
```

## Run it locally

You need Node.js 18+, Python 3.10+, a [Groq API key](https://console.groq.com/keys) and a [Google Cloud Vision API key](https://cloud.google.com/vision/docs/setup).

**1. Backend**

```bash
cd backend
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env            # then put your keys in .env
python simple_api.py            # runs on http://localhost:5000
```

The image model and the RAG system load on the first request, so the first scan or chat message takes a little longer.

**2. Frontend** (in a second terminal)

```bash
cd frontend
npm install
npm run dev                     # opens on http://localhost:5173
```

To point the frontend at a backend somewhere else, set `VITE_API_URL` (for example in `frontend/.env`).

## API

| Method | Path | What it does |
|---|---|---|
| GET | `/health` | Health check |
| POST | `/analyze` | `{ image, is_fresh, user_profile }` → analysis and EAT/AVOID decision |
| POST | `/chat` | `{ message, user_profile, analysis_context }` → assistant reply |
| GET | `/supported-items` | Fresh produce the image model knows |

## Team

Built as a team project by **Tushar Venkat Challa** ([@Tushar700181](https://github.com/Tushar700181)) and **Lokesh** ([@Lokesh-916](https://github.com/Lokesh-916)).

- Tushar: frontend design (dark glass theme, mesh background, smart chat with auto-scroll), OCR experiments, and joining the frontend and backend into this repository.
- Lokesh: Flask backend, packed and fresh food analyzers, RAG assistant, and the original API integration ([original repository](https://github.com/Lokesh-916/AbleEat)).

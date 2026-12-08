# AbleEat: AI-powered food analysis

AbleEat helps you decide whether to eat something. Point your camera at a packaged food label or a piece of fresh produce, and AbleEat reads it, checks it against your profile (allergies, goals, height and weight) and tells you **EAT** or **AVOID**, with the reasons. A built-in diet assistant answers follow-up questions.

**Live demo:** _coming soon_ (the first load can take up to a minute while the free server wakes up)

![AbleEat screenshot](docs/screenshot.png)

## Features

- **Packed food analysis**: Google Vision OCR reads the ingredient label, and a Groq-hosted LLM judges it against your profile.
- **Fresh produce detection**: a vision model identifies the fruit or vegetable and returns nutrition per 100 g, a serving suggestion and the best time to eat it.
- **Diet assistant chat**: answers nutrition questions using a health-report knowledge base and your latest scan. (The first version used a LangChain + FAISS RAG pipeline, kept in `backend/rag_langchain.py`; since the report is small, the hosted version passes it to the LLM directly.)
- **Personal profile**: height, weight, gender, allergies and goal (weight loss, weight gain, maintenance) shape every recommendation.
- **Camera or upload**: live camera capture in the browser, or upload an existing photo.
- **Dark glass UI**: animated mesh-gradient background with frosted-glass panels.

## Tech stack

| Part | Tech |
|---|---|
| Frontend | React 19, Vite, Tailwind CSS, Lucide icons, `@paper-design/shaders-react` |
| Backend | Python, Flask, Flask-CORS |
| AI | Google Cloud Vision (OCR), Groq LLMs (`llama-3.1-8b-instant` for text, a Groq vision model for produce). Earlier local-model versions: Hugging Face Transformers, PyTorch, LangChain, FAISS |
| Hosting | Vercel (frontend), Render free tier (backend) |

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
    ├── rag.py             Diet assistant
    ├── rag_langchain.py   Earlier LangChain + FAISS version
    ├── vector_store/      FAISS index for the earlier version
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

To try the earlier local-model versions, install `requirements-ml.txt` instead.

**2. Frontend** (in a second terminal)

```bash
cd frontend
npm install
npm run dev                     # opens on http://localhost:5173
```

To point the frontend at a backend somewhere else, set `VITE_API_URL` (for example in `frontend/.env`).

## Deploy (free)

**Backend on Render**
1. Sign in at [render.com](https://render.com) with GitHub.
2. **New → Blueprint**, pick this repository. Render reads `render.yaml`.
3. Paste your `GROQ_API_KEY` and `VISION_API_KEY` when asked, then **Apply**.
4. Copy the service URL, e.g. `https://ableeat-api.onrender.com`.

**Frontend on Vercel**
1. Sign in at [vercel.com](https://vercel.com) with GitHub.
2. **Add New → Project**, import this repository.
3. Set **Root Directory** to `frontend`.
4. Under **Environment Variables**, add `VITE_API_URL` = your Render URL.
5. **Deploy**.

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

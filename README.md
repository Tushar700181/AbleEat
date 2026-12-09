# AbleEat: AI-powered food analysis

AbleEat helps you decide whether to eat something. Point your camera at a packaged food label or a piece of fresh produce, and AbleEat reads it, checks it against your profile (allergies, goals, height and weight) and tells you **EAT** or **AVOID**, with the reasons. A built-in diet assistant answers follow-up questions.

**Live demo: [ableeat-frontend.vercel.app](https://ableeat-frontend.vercel.app)** (runs in lite mode, see below; the first load can take up to a minute while the free server wakes up)

![AbleEat UI tour](docs/demo/ui-tour.gif)

<!-- DEMO-GIFS: scan demos recorded from the live site go here -->

<p>
  <img src="docs/screenshot.png" alt="AbleEat on desktop" width="68%">
  <img src="docs/mobile.png" alt="AbleEat on a phone" width="28%">
</p>

## Features

- **Packed food analysis**: Google Cloud Vision OCR reads the ingredient label (or a Groq vision model, when no Google key is set), and a Groq-hosted LLM judges it against your profile.
- **Fresh produce detection**: a Hugging Face image classifier (`jazzmacedo/fruits-and-vegetables-detector-36`, run locally with PyTorch) identifies the fruit or vegetable, then an LLM returns nutrition per 100 g, a serving suggestion and the best time to eat it.
- **Diet assistant chat (RAG)**: a LangChain pipeline embeds a health-report knowledge base with Sentence-Transformers, retrieves the relevant parts from a FAISS index, and answers with a Groq LLM, using your profile and latest scan as context. Upload your own health report (PDF) in Profile and the assistant answers from it; otherwise it uses a sample report.
- **Personal profile**: height, weight, gender, allergies and goal (weight loss, weight gain, maintenance) shape every recommendation, and are remembered in the browser.
- **Works on phones**: responsive layout, with suggested questions in the chat.
- **Camera, upload or drag & drop**: live camera capture, file upload, drag a photo onto the page, or try a built-in sample label.
- **How it works panel**: the app explains its own pipelines and tech stack, and shows whether the server runs in full or lite mode.
- **Dark glass UI**: animated mesh-gradient background with frosted-glass panels.

## Architecture

![AbleEat architecture](docs/architecture.svg)

## Tech stack

| Part | Tech |
|---|---|
| Frontend | React 19, Vite, Tailwind CSS, Lucide icons, `@paper-design/shaders-react` |
| Backend | Python, Flask, Flask-CORS |
| AI / ML | PyTorch, Hugging Face Transformers, LangChain, FAISS, Sentence-Transformers (`all-MiniLM-L6-v2`), Google Cloud Vision (OCR), Groq LLMs (`llama-3.1-8b-instant`) |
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
    ├── rag.py             Diet assistant: LangChain + FAISS RAG
    ├── rag_lite.py        Lite assistant for free hosting
    ├── vector_store/      Prebuilt FAISS index
    └── experiments/       Early OCR experiments
```

## Run it locally

You need Node.js 18+, Python 3.10+ and a free [Groq API key](https://console.groq.com/keys). A [Google Cloud Vision API key](https://cloud.google.com/vision/docs/setup) is optional: with it, label reading uses Google's OCR; without it, a Groq vision model reads the label.

**1. Backend**

```bash
cd backend
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env            # then put your keys in .env
python simple_api.py            # runs on http://localhost:5000
```

The image model and the RAG index load on the first request, so the first scan or chat message takes a little longer.

**2. Frontend** (in a second terminal)

```bash
cd frontend
npm install
npm run dev                     # opens on http://localhost:5173
```

To point the frontend at a backend somewhere else, set `VITE_API_URL` (for example in `frontend/.env`).

## Full mode and lite mode

The backend has two modes, chosen with the `ABLEEAT_LITE` environment variable:

| | Full mode (default) | Lite mode (`ABLEEAT_LITE=1`) |
|---|---|---|
| Fresh produce | Local Hugging Face model on PyTorch | Groq vision model (`GROQ_VISION_MODEL`) |
| Diet assistant | LangChain + FAISS RAG with local embeddings | Whole report passed to the LLM |
| Install | `requirements.txt` | `requirements-lite.txt` |
| Memory | roughly 1 to 2 GB | about 70 MB |

Full mode is the real project and what you get locally. The free live demo runs in **lite mode**, because free hosting (Render: 512 MB RAM) can't hold PyTorch and the models. Packed-food analysis and the UI are identical in both modes. To host full mode, use a server with at least 2 GB of RAM and drop `ABLEEAT_LITE`.

## Deploy (free, lite mode)

**Backend on Render**
1. Sign in at [render.com](https://render.com) with GitHub.
2. **New → Blueprint**, pick this repository. Render reads `render.yaml`.
3. Paste your `GROQ_API_KEY` when asked (`VISION_API_KEY` is optional; leave it blank to use Groq for label reading), then **Apply**.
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
| POST | `/chat` | `{ message, user_profile, analysis_context, health_report? }` → assistant reply |
| POST | `/report` | multipart `file` (PDF or .txt) → `{ text, pages }`, the report's text (nothing is stored on the server) |
| GET | `/supported-items` | Fresh produce the image model knows |

## Team

Built as a team project by **Tushar Venkat Challa** ([@Tushar700181](https://github.com/Tushar700181)) and **Lokesh** ([@Lokesh-916](https://github.com/Lokesh-916)).

- Tushar: frontend design (dark glass theme, mesh background, smart chat with auto-scroll), OCR experiments, and joining the frontend and backend into this repository.
- Lokesh: Flask backend, packed and fresh food analyzers, RAG assistant, and the original API integration ([original repository](https://github.com/Lokesh-916/AbleEat)).

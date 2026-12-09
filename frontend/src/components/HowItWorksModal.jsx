import { useEffect } from 'react';
import { X, Camera, ScanText, Brain, MessageSquare, Leaf, Server, Github } from 'lucide-react';

const PIPELINES = [
    {
        title: 'Packed food',
        icon: ScanText,
        tone: 'text-indigo-300',
        steps: [
            'Photo of the label is sent to the Flask API',
            'OCR reads the text (Google Cloud Vision, or a Groq vision model)',
            'An LLM turns the raw text into structured nutrition data',
            'A second LLM call judges it against your profile: EAT or AVOID',
        ],
    },
    {
        title: 'Fresh produce',
        icon: Leaf,
        tone: 'text-emerald-300',
        steps: [
            'A Hugging Face image classifier (PyTorch) identifies the item',
            'An LLM estimates nutrition per 100 g',
            'Your goal and allergies decide the recommendation',
        ],
    },
    {
        title: 'Diet assistant',
        icon: MessageSquare,
        tone: 'text-amber-300',
        steps: [
            'Retrieval-augmented generation over a health-report knowledge base',
            'LangChain + FAISS vector search with Sentence-Transformers embeddings',
            'Your latest scan is added as context to every question',
        ],
    },
];

const STACK = [
    ['Frontend', 'React 19, Vite, Tailwind CSS, WebGL shader background'],
    ['Backend', 'Python, Flask, Gunicorn'],
    ['ML / AI', 'PyTorch, Hugging Face Transformers, LangChain, FAISS, Sentence-Transformers'],
    ['APIs', 'Groq LLMs, Google Cloud Vision'],
    ['Hosting', 'Vercel (frontend), Render (backend)'],
];

export default function HowItWorksModal({ isOpen, onClose, server }) {
    useEffect(() => {
        if (!isOpen) return;
        const onKey = (e) => e.key === 'Escape' && onClose();
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60" onClick={onClose}>
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="how-title"
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-3xl bg-gray-900/95 border border-white/10 shadow-2xl text-white"
            >
                <div className="sticky top-0 flex items-center justify-between px-6 py-4 bg-gray-900/95 border-b border-white/10">
                    <h2 id="how-title" className="text-xl font-bold flex items-center gap-2">
                        <Brain className="w-5 h-5 text-indigo-400" /> How AbleEat works
                    </h2>
                    <button onClick={onClose} aria-label="Close" className="p-2 rounded-lg hover:bg-white/10">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <div className="p-6 space-y-6">
                    <p className="text-gray-300 text-sm leading-relaxed flex gap-2">
                        <Camera className="w-4 h-4 mt-0.5 shrink-0 text-gray-400" />
                        You scan a food. The React app sends the photo, your scan mode and your profile to a Flask API,
                        which runs one of these pipelines and returns a decision with reasons.
                    </p>

                    <div className="grid md:grid-cols-3 gap-4">
                        {PIPELINES.map(({ title, icon, tone, steps }) => {
                            const PipelineIcon = icon;
                            return (
                            <div key={title} className="rounded-2xl bg-white/5 border border-white/10 p-4">
                                <h3 className={`font-bold mb-3 flex items-center gap-2 ${tone}`}>
                                    <PipelineIcon className="w-4 h-4" /> {title}
                                </h3>
                                <ol className="space-y-2 text-sm text-gray-200 list-decimal list-inside">
                                    {steps.map((step) => <li key={step}>{step}</li>)}
                                </ol>
                            </div>
                        );
                        })}
                    </div>

                    <div>
                        <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-3">Tech stack</h3>
                        <dl className="grid sm:grid-cols-[120px_1fr] gap-x-4 gap-y-2 text-sm">
                            {STACK.map(([k, v]) => (
                                <div key={k} className="contents">
                                    <dt className="font-semibold text-gray-300">{k}</dt>
                                    <dd className="text-gray-200">{v}</dd>
                                </div>
                            ))}
                        </dl>
                    </div>

                    <div className="rounded-2xl bg-indigo-500/10 border border-indigo-400/20 p-4 text-sm text-indigo-100 flex gap-3">
                        <Server className="w-4 h-4 mt-0.5 shrink-0" />
                        <p>
                            {server?.mode === 'lite'
                                ? 'This live demo runs in lite mode: free hosting has 512 MB of memory, so the image model and RAG run through Groq APIs instead of locally. Running the project locally uses the full PyTorch + LangChain stack.'
                                : server?.mode === 'full'
                                    ? 'This server runs in full mode, with the local PyTorch model and the LangChain + FAISS RAG pipeline.'
                                    : 'The backend can run in full mode (local PyTorch + LangChain RAG) or lite mode (API-only, for free hosting).'}
                        </p>
                    </div>

                    <a
                        href="https://github.com/Tushar700181/AbleEat"
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white text-gray-900 font-semibold text-sm hover:bg-gray-100"
                    >
                        <Github className="w-4 h-4" /> View the source on GitHub
                    </a>
                </div>
            </div>
        </div>
    );
}

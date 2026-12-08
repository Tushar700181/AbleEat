"""
Lite health report assistant, used when ABLEEAT_LITE=1 (the free live demo).

The health report (report_raw.txt) is only about 8 KB, so instead of a vector
search this passes the whole report to the LLM as context. No PyTorch, no
embedding model, no FAISS, so it fits on small free hosting.
The full RAG pipeline (LangChain + FAISS + Hugging Face embeddings) is rag.py.
"""

import os
from pathlib import Path
from dotenv import load_dotenv
from groq import Groq

load_dotenv()

REPORT_FILE = Path(__file__).parent / 'report_raw.txt'

SYSTEM_PROMPT = """You are a direct health and nutrition assistant inside the AbleEat app.
Answer the user's question using the health report below when it is relevant, and general nutrition knowledge otherwise.
Keep responses short (2-3 sentences maximum). Be direct and to the point. Answer what is asked without disclaimers.
Don't mention the user's age, height or weight in any response; they know them.

Health report:
{report}"""


class HealthReportRAG:
    def __init__(self):
        self.client = None
        self.report = ""
        self.model = os.environ.get('GROQ_TEXT_MODEL', 'llama-3.1-8b-instant')

    def setup(self):
        """Load the report and create the Groq client"""
        if not os.getenv("GROQ_API_KEY"):
            raise RuntimeError("GROQ_API_KEY not found. Create backend/.env with GROQ_API_KEY=your_key_here")
        if not REPORT_FILE.exists():
            raise FileNotFoundError(f"Report file not found at {REPORT_FILE}")
        self.report = REPORT_FILE.read_text(encoding='utf-8')
        self.client = Groq(api_key=os.environ["GROQ_API_KEY"])

    def query(self, question: str) -> str:
        """Answer a question with the report as context"""
        if not self.client:
            raise RuntimeError("Assistant not initialized. Call setup() first.")
        response = self.client.chat.completions.create(
            model=self.model,
            messages=[
                {"role": "system", "content": SYSTEM_PROMPT.format(report=self.report)},
                {"role": "user", "content": question},
            ],
            temperature=0.2,
            max_tokens=400,
        )
        return response.choices[0].message.content.strip()


if __name__ == "__main__":
    rag = HealthReportRAG()
    rag.setup()
    print("Type your question or 'exit' to quit")
    while True:
        q = input("\nYou: ").strip()
        if q.lower() in ("exit", "quit", "q"):
            break
        if q:
            print("\nAnswer:", rag.query(q))

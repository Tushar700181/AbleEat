import os
import sys
from pathlib import Path
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# Check for required API Key
if not os.getenv("GROQ_API_KEY"):
    # Raise instead of exiting so the API server keeps running and /chat returns a clear error
    raise RuntimeError("GROQ_API_KEY not found. Create backend/.env with GROQ_API_KEY=your_key_here")

# Import required modules
try:
    from langchain_community.document_loaders import TextLoader
    from langchain_text_splitters import RecursiveCharacterTextSplitter
    from langchain_community.vectorstores import FAISS
    from langchain_groq import ChatGroq
    from langchain_huggingface import HuggingFaceEmbeddings
    from langchain_core.prompts import ChatPromptTemplate
    from langchain_core.output_parsers import StrOutputParser
    from langchain_core.runnables import RunnablePassthrough
except ImportError as e:
    raise RuntimeError(f"Missing module: {e}. Install with: pip install -r requirements.txt")

# Configuration
REPORT_FILE = Path(__file__).parent / 'report_raw.txt'
VECTOR_STORE_PATH = Path(__file__).parent / 'vector_store'
GROQ_MODEL = os.environ.get("GROQ_TEXT_MODEL", "openai/gpt-oss-20b")
EMBEDDING_MODEL = "sentence-transformers/all-MiniLM-L6-v2"

class HealthReportRAG:
    def __init__(self):
        self.vectorstore = None
        self.chain = None
        
    def setup(self):
        """Initialize the complete RAG system"""
        print("\n" + "="*60)
        print("🏥  HEALTH REPORT AI ASSISTANT".center(60))
        print("="*60)
        
        # Load and process documents
        print("\n📄 Loading health report...")
        documents = self._load_documents()
        
        # Build or load vector store
        print("🧠 Building vector index...")
        self.vectorstore = self._build_vectorstore(documents)
        
        # Create RAG chain
        print("⚙️  Creating RAG chain...")
        self.chain = self._create_chain()
        
        print("✅ System ready!\n")
        
    def _load_documents(self):
        """Load and split documents into chunks"""
        if not REPORT_FILE.exists():
            raise FileNotFoundError(f"Report file not found at {REPORT_FILE}")
            
        # Load document
        loader = TextLoader(str(REPORT_FILE), encoding='utf-8')
        documents = loader.load()
        
        # Split into chunks
        text_splitter = RecursiveCharacterTextSplitter(
            chunk_size=1000,
            chunk_overlap=200,
            length_function=len
        )
        chunks = text_splitter.split_documents(documents)
        
        print(f"   Created {len(chunks)} chunks")
        return chunks
    
    def _get_embeddings(self):
        """Load the embedding model once and reuse it"""
        if getattr(self, "embeddings", None) is None:
            self.embeddings = HuggingFaceEmbeddings(
                model_name=EMBEDDING_MODEL,
                model_kwargs={'device': 'cpu'},
                encode_kwargs={'normalize_embeddings': True}
            )
        return self.embeddings

    def _build_vectorstore(self, documents):
        """Build or load FAISS vector store"""
        # Initialize embeddings
        embeddings = self._get_embeddings()
        
        # Load existing or create new vector store
        if VECTOR_STORE_PATH.exists():
            print("   Loading existing vector store...")
            vectorstore = FAISS.load_local(
                str(VECTOR_STORE_PATH),
                embeddings,
                allow_dangerous_deserialization=True
            )
        else:
            print("   Creating new vector store...")
            vectorstore = FAISS.from_documents(documents, embeddings)
            VECTOR_STORE_PATH.mkdir(parents=True, exist_ok=True)
            vectorstore.save_local(str(VECTOR_STORE_PATH))
            
        return vectorstore
    
    def _create_chain(self, vectorstore=None):
        """Create RAG chain using LCEL (LangChain Expression Language)"""
        vectorstore = vectorstore or self.vectorstore
        # Initialize LLM
        llm = ChatGroq(
            temperature=0.2,
            model_name=GROQ_MODEL,
            max_tokens=2000
        )
        
        # Create retriever
        retriever = vectorstore.as_retriever(
            search_type="mmr",
            search_kwargs={"k": 3}
        )
        
        # Create prompt template
        prompt = ChatPromptTemplate.from_messages([
            ("system", """You are a direct health assistant. Answer the user's question using their profile (sent with the question) and the health report data provided.
The profile's goal and allergies take priority over the report.
Keep responses short (2-3 sentences maximum). Be direct and to the point. Answer what is asked without disclaimers.
Dont mention my age,height,weight in any response, I know them. 

Context: {context}"""),
            ("human", "{question}")
        ])
        
        # Helper function to format documents
        def format_docs(docs):
            return "\n\n".join(doc.page_content for doc in docs)
        
        # Build the RAG chain using LCEL
        rag_chain = (
            {
                "context": retriever | format_docs,
                "question": RunnablePassthrough()
            }
            | prompt
            | llm
            | StrOutputParser()
        )
        
        return rag_chain
    
    def query(self, question, report=None):
        """Process a query and return the answer.
        report: text of the user's own uploaded report. It gets its own small
        in-memory FAISS index (same embeddings), so the same RAG chain runs on it."""
        if not self.chain:
            print("❌ System not initialized. Run setup() first.")
            return None

        if report:
            splitter = RecursiveCharacterTextSplitter(chunk_size=1000, chunk_overlap=200)
            chunks = splitter.create_documents([report])
            user_store = FAISS.from_documents(chunks, self._get_embeddings())
            return self._create_chain(user_store).invoke(question)

        result = self.chain.invoke(question)
        return result


def main():
    """Main entry point"""
    # Initialize RAG system
    rag = HealthReportRAG()
    rag.setup()
    
    # Display help
    print("Type your question or 'exit' to quit")
    print("Examples:")
    print("  • What are my key health metrics?")
    print("  • What does my hemoglobin level indicate?")
    print("  • Do I have any concerning test results?")
    print("-" * 60)
    
    # Main interaction loop
    while True:
        try:
            query = input("\n💬 You: ").strip()
            
            if not query:
                continue
            if query.lower() in ['exit', 'quit', 'q']:
                print("\n👋 Thank you for using Health Report AI Assistant!")
                break
                
            print("\n🤔 Processing...")
            answer = rag.query(query)
            print(f"\n💡 Answer:\n{answer}")
            print("-" * 60)
            
        except KeyboardInterrupt:
            print("\n\n👋 Goodbye!")
            break
        except Exception as e:
            print(f"\n❌ Error: {str(e)}")


if __name__ == "__main__":
    main()
import asyncio
import os
from dotenv import load_dotenv
from langchain_community.embeddings import CohereEmbeddings
from langchain_community.vectorstores import FAISS
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_community.document_loaders import PyPDFLoader
from langchain_core.documents import Document
import cohere


# Load ENV Keys
load_dotenv()

# Setup Embeddings (Same as main.py)
class FixedCohereEmbeddings(CohereEmbeddings):
    def __init__(self, **kwargs):
        # Force creation of a proper Cohere client manually
        if "client" not in kwargs:
            api_key = kwargs.get("cohere_api_key") or os.getenv("COHERE_API_KEY")
            if not api_key:
                # raise ValueError("COHERE_API_KEY not found. Please set the key.")
                print("WARNING: COHERE_API_KEY not found. Vector operations will fail.")
            else:
                kwargs["client"] = cohere.Client(api_key)
        super().__init__(**kwargs)
        
    @classmethod
    def validate_environment(cls, values): 
        values["user_agent"] = "LangChainFixedCohere/0.3"
        return values

async def main():
    current_dir = os.path.dirname(os.path.abspath(__file__))
    persist_dir = os.path.join(current_dir, "knowledgebase")
    
    print("Initializing Embeddings...")
    try:
        print("Attempting to initialize AWS Bedrock Titan Multilingual Embeddings...")
        from langchain_aws import BedrockEmbeddings
        new_embedder = BedrockEmbeddings(
            model_id="amazon.titan-embed-text-v2:0",
            region_name=os.getenv("AWS_REGION", "us-east-1")
        )
        new_embedder.embed_query("test")
        print("[OK] AWS Bedrock Titan Embeddings initialized successfully!")
    except Exception as e:
        print(f"AWS Bedrock Titan Embeddings failed to initialize: {e}")
        print("Falling back to standard Cohere API embeddings...")
        try:
            new_embedder = FixedCohereEmbeddings(model="embed-multilingual-v3.0")
            print("[OK] Standard Cohere embeddings initialized successfully!")
        except Exception as cohere_e:
            print(f"[ERROR] Standard Cohere embeddings initialization failed: {cohere_e}")
            return

    # Prepare Documents
    docs = []
    
    # 1. Load PDF
    pdf_path = os.path.join(current_dir, "Operating System Notes.pdf")
    if os.path.exists(pdf_path):
        print(f"Loading {pdf_path}...")
        try:
            loader = PyPDFLoader(pdf_path)
            loaded_docs = loader.load()
            text_splitter = RecursiveCharacterTextSplitter(chunk_size=1000, chunk_overlap=200)
            chunked_docs = text_splitter.split_documents(loaded_docs)
            for doc in chunked_docs:
                doc.metadata["source"] = "Operating System Notes.pdf"
                doc.metadata["file_id"] = "os_notes_base"
            docs.extend(chunked_docs)
        except Exception as e:
            print(f"Error loading PDF: {e}")
    else:
            print(f"Warning: {pdf_path} not found.")

    # 2. Load TXT (college_data.txt)
    txt_path = os.path.join(persist_dir, "college_data.txt")
    if os.path.exists(txt_path):
        print(f"Loading {txt_path}...")
        try:
            with open(txt_path, "r", encoding="utf-8") as f:
                text = f.read()
            
            text_splitter = RecursiveCharacterTextSplitter(chunk_size=1000, chunk_overlap=200)
            texts = text_splitter.split_text(text)
            for t in texts:
                docs.append(Document(page_content=t, metadata={"source": "college_data.txt", "file_id": "college_data_base"}))
        except Exception as e:
            print(f"Error loading TXT: {e}")
    else:
            print(f"Warning: {txt_path} not found.")
            
    # 3. Check uploads folder
    uploads_dir = os.path.join(current_dir, "uploads")
    if os.path.exists(uploads_dir):
        for filename in os.listdir(uploads_dir):
            if filename.lower().endswith(".pdf"):
                file_path = os.path.join(uploads_dir, filename)
                print(f"Loading upload: {filename}...")
                try:
                    loader = PyPDFLoader(file_path)
                    loaded_docs = loader.load()
                    text_splitter = RecursiveCharacterTextSplitter(chunk_size=1000, chunk_overlap=200)
                    chunked_docs = text_splitter.split_documents(loaded_docs)
                    file_id = filename.replace(".", "_")
                    for doc in chunked_docs:
                         doc.metadata["source"] = filename
                         doc.metadata["file_id"] = file_id
                    docs.extend(chunked_docs)
                except Exception as e:
                    print(f"Error loading upload {filename}: {e}")

    # Create & Save FAISS Index Safely
    if docs:
        import time
        total_chunks = len(docs)
        print(f"Creating FAISS index with {total_chunks} documents using safe batching...")
        batch_size = 250
        vector_store = None
        
        for i in range(0, total_chunks, batch_size):
            batch = docs[i:i+batch_size]
            print(f"Vectorizing batch {i//batch_size + 1}/{(total_chunks + batch_size - 1)//batch_size} (Chunks {i} to {i+len(batch)})...")
            
            success = False
            retries = 3
            while not success and retries > 0:
                try:
                    if vector_store is None:
                        vector_store = FAISS.from_documents(batch, new_embedder)
                    else:
                        vector_store.add_documents(batch)
                    success = True
                except Exception as e:
                    error_str = str(e).lower()
                    if "rate limit" in error_str or "too many requests" in error_str:
                        print(f"Rate limit hit! Sleeping for 65 seconds...")
                        time.sleep(65)
                        retries -= 1
                    else:
                        print(f"Unexpected error: {e}")
                        break
                        
            if not success:
                print("Failed to vectorize batch after retries. Aborting.")
                return
                
            vector_store.save_local(persist_dir)
            if i + batch_size < total_chunks and "cohere" in getattr(new_embedder, "model_id", "").lower():
                print("Sleeping for 60 seconds to reset rate limit...")
                time.sleep(60)
            elif i + batch_size < total_chunks:
                print("Sleeping for 1 second...")
                time.sleep(1)
        
        print(f"Success! Knowledgebase safely built and saved to {persist_dir}")
    else:
        print("No documents found to seed.")

if __name__ == "__main__":
    asyncio.run(main())

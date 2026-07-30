from langchain_community.document_loaders import PyPDFLoader, TextLoader
from langchain_community.vectorstores import FAISS
from langchain_text_splitters import RecursiveCharacterTextSplitter
import os
import glob

def get_loader(file_path):
    ext = os.path.splitext(file_path)[1].lower()
    if ext == ".pdf":
        return PyPDFLoader(file_path)
    elif ext == ".txt":
        return TextLoader(file_path, encoding='utf-8')
    # Add more loaders here if needed (e.g. CSV, PPTX)
    else:
        return None

from langchain_core.documents import Document

def split_docs(docs, file_name):
    if file_name == "college_data.txt":
        print(f"Using custom block splitter for {file_name}...")
        chunked_docs = []
        for doc in docs:
            # Split by the exact block delimiter
            parts = doc.page_content.split("\n\n---\n\n")
            for part in parts:
                part = part.strip()
                if part:
                    chunked_docs.append(Document(page_content=part, metadata=doc.metadata.copy()))
        return chunked_docs
    else:
        text_splitter = RecursiveCharacterTextSplitter(chunk_size=1000, chunk_overlap=200)
        return text_splitter.split_documents(docs)

async def vectorize_file(file_path, vector_store, embedder):
    """Adds a single file to existing vector store (append mode)"""
    loader = get_loader(file_path)
    if not loader:
        print(f"Unsupported file type: {file_path}")
        return

    documents = loader.load()
    file_name = os.path.basename(file_path)
    
    # Add metadata first
    for doc in documents:
        doc.metadata["source"] = file_name
        doc.metadata["file_id"] = file_name

    chunked_docs = split_docs(documents, file_name)
    
    if chunked_docs:
        vector_store.add_documents(chunked_docs)
        vector_store.save_local("knowledgebase")
        print(f"Vectorized {len(chunked_docs)} chunks from {file_name}")

async def rebuild_index(source_dir, embedder):
    """Rebuilds the entire index from scratch based on files in source_dir"""
    print(f"Rebuilding index from {source_dir}...")
    
    # Walk through all files and load them
    all_chunks = []
    
    # 1. Load structured chunks deliverable JSON if available in uploads directory
    backend_dir = os.path.dirname(os.path.abspath(__file__))
    uploads_deliverable_path = os.path.join(backend_dir, "uploads", "structured_chunks_deliverable.json")
    if os.path.exists(uploads_deliverable_path):
        try:
            import json
            with open(uploads_deliverable_path, "r", encoding="utf-8") as f:
                deliv_data = json.load(f)
            chunk_sets = deliv_data.get("chunk_sets", {})
            for set_name, chunk_list in chunk_sets.items():
                for item in chunk_list:
                    doc = Document(page_content=item["content"], metadata=item["metadata"])
                    all_chunks.append(doc)
            print(f"Loaded {sum(len(v) for v in chunk_sets.values())} structured chunks from {uploads_deliverable_path}")
        except Exception as e:
            print(f"Error loading structured_chunks_deliverable.json: {e}")

    for root, dirs, files in os.walk(source_dir):
        for file in files:
            file_path = os.path.join(root, file)
            # Skip the index files themselves (index.faiss, index.pkl)
            if file.endswith(".faiss") or file.endswith(".pkl"):
                continue
                
            loader = get_loader(file_path)
            if loader:
                try:
                    docs = loader.load()
                    for doc in docs:
                        doc.metadata["source"] = file
                    
                    # Split this file's documents specifically
                    chunks = split_docs(docs, file)
                    all_chunks.extend(chunks)
                    print(f"Loaded and split {file} into {len(chunks)} chunks.")
                except Exception as e:
                    print(f"Failed to load/split {file}: {e}")

    if not all_chunks:
        print("No documents found to index.")
        return None

    print(f"Total chunks to index: {len(all_chunks)}")

    if all_chunks:
        print(f"Creating vector store in batches...")
        batch_size = 100
        vector_store = None
        for i in range(0, len(all_chunks), batch_size):
            batch = all_chunks[i:i + batch_size]
            if i == 0:
                vector_store = FAISS.from_documents(batch, embedder)
            else:
                vector_store.add_documents(batch)
            print(f"Indexed batch {i//batch_size + 1} / {(len(all_chunks)-1)//batch_size + 1}")
            import time
            time.sleep(0.5)  # Safe delay to prevent AWS Bedrock throttling

        vector_store.save_local("knowledgebase")
        print("Index saved successfully.")
        return vector_store
    return None


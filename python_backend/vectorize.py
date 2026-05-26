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

async def vectorize_file(file_path, vector_store, embedder):
    """Adds a single file to existing vector store (append mode)"""
    loader = get_loader(file_path)
    if not loader:
        print(f"Unsupported file type: {file_path}")
        return

    documents = loader.load()
    text_splitter = RecursiveCharacterTextSplitter(chunk_size=1000, chunk_overlap=200)
    chunked_docs = text_splitter.split_documents(documents)
    
    # Add metadata
    file_name = os.path.basename(file_path)
    for doc in chunked_docs:
        doc.metadata["source"] = file_name
        doc.metadata["file_id"] = file_name

    if chunked_docs:
        vector_store.add_documents(chunked_docs)
        vector_store.save_local("knowledgebase")
        print(f"Vectorized {len(chunked_docs)} chunks from {file_name}")

async def rebuild_index(source_dir, embedder):
    """Rebuilds the entire index from scratch based on files in source_dir"""
    print(f"Rebuilding index from {source_dir}...")
    
    documents = []
    text_splitter = RecursiveCharacterTextSplitter(chunk_size=1000, chunk_overlap=200)

    # Walk through all files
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
                    documents.extend(docs)
                    print(f"Loaded {file}")
                except Exception as e:
                    print(f"Failed to load {file}: {e}")

    if not documents:
        print("No documents found to index.")
        return None

    chunked_docs = text_splitter.split_documents(documents)
    print(f"Total chunks to index: {len(chunked_docs)}")

    if chunked_docs:
        vector_store = FAISS.from_documents(chunked_docs, embedder)
        vector_store.save_local("knowledgebase")
        print("Index saved successfully.")
        return vector_store
    return None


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
    new_embedder = None
    if os.getenv("AWS_ACCESS_KEY_ID") and os.getenv("AWS_SECRET_ACCESS_KEY"):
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
            print(f"AWS Bedrock Titan Embeddings failed: {e}")
            new_embedder = None

    if not new_embedder:
        print("Using standard Cohere API embeddings...")
        try:
            new_embedder = FixedCohereEmbeddings(model="embed-multilingual-v3.0")
            print("[OK] Standard Cohere embeddings initialized successfully!")
        except Exception as cohere_e:
            print(f"[ERROR] Standard Cohere embeddings initialization failed: {cohere_e}")
            return

    # Prepare Documents
    docs = []

    # Path to frontend JSON datasets
    src_data_dir = os.path.join(current_dir, "..", "src", "data")
    import json

    # 1. Load cutoffs dataset (final_json.json)
    final_json_path = os.path.join(src_data_dir, "final_json.json")
    if os.path.exists(final_json_path):
        print(f"Loading {final_json_path}...")
        try:
            with open(final_json_path, "r", encoding="utf-8") as f:
                cutoffs = json.load(f)

            # Group cutoffs by college and course into structured text blocks
            cutoff_groups = {}
            for item in cutoffs:
                key = f"{item.get('college_name', '')} - {item.get('course_name', '')}"
                if key not in cutoff_groups:
                    cutoff_groups[key] = []
                cutoff_groups[key].append(item)

            for key, items in list(cutoff_groups.items())[:1500]:
                first = items[0]
                lines = [f"College: {first.get('college_name', '')}", f"Course: {first.get('course_name', '')}"]
                for it in items[:10]:
                    lines.append(f"Year: {it.get('year', '')} | Stage: {it.get('stage', '')} | Category: {it.get('category', '')} | Rank: #{it.get('rank', 'N/A')} | Cutoff: {it.get('percent', 'N/A')}%")
                
                content = "\n".join(lines)
                docs.append(Document(page_content=content, metadata={"source": "final_json.json", "file_id": "cutoffs_base"}))
            print(f"Loaded {len(cutoff_groups)} cutoff group documents.")
        except Exception as e:
            print(f"Error loading final_json.json: {e}")

    # 2. Load fees dataset (fees.json)
    fees_path = os.path.join(src_data_dir, "fees.json")
    if os.path.exists(fees_path):
        print(f"Loading {fees_path}...")
        try:
            with open(fees_path, "r", encoding="utf-8") as f:
                fees = json.load(f)

            for item in fees:
                code = item.get("college_code", "")
                dist = item.get("district", "")
                t_fee = item.get("tuition_fee", 0)
                d_fee = item.get("development_fee", 0)
                tot_fee = item.get("total_fee", t_fee + d_fee)
                content = f"College Code: {code}\nDistrict: {dist}\nTuition Fee: ₹{t_fee:,}\nDevelopment Fee: ₹{d_fee:,}\nTotal Annual Fee: ₹{tot_fee:,}"
                docs.append(Document(page_content=content, metadata={"source": "fees.json", "file_id": "fees_base"}))
            print(f"Loaded {len(fees)} fee documents.")
        except Exception as e:
            print(f"Error loading fees.json: {e}")

    # 3. Load seat matrix dataset (seat_matrix.json)
    seat_matrix_path = os.path.join(src_data_dir, "seat_matrix.json")
    if os.path.exists(seat_matrix_path):
        print(f"Loading {seat_matrix_path}...")
        try:
            with open(seat_matrix_path, "r", encoding="utf-8") as f:
                seat_data = json.load(f)

            for item in seat_data:
                code = item.get("instituteCode", "")
                if not code: continue
                name = item.get("instituteName", "")
                course = item.get("courseName", "")
                status = item.get("status", "")
                vacant = item.get("vacantSeatsWithinSI", 0)
                lat = item.get("lateralEntry", 0)
                content = f"College Code: {code}\nInstitute Name: {name}\nCourse: {course}\nStatus: {status}\nVacant SI Seats: {vacant}\nLateral Entry Seats: {lat}"
                docs.append(Document(page_content=content, metadata={"source": "seat_matrix.json", "file_id": "seat_matrix_base"}))
            print(f"Loaded {len(seat_data)} seat matrix documents.")
        except Exception as e:
            print(f"Error loading seat_matrix.json: {e}")

    # 4. Load student review ranks dataset (ranks.json)
    ranks_path = os.path.join(src_data_dir, "ranks.json")
    if os.path.exists(ranks_path):
        print(f"Loading {ranks_path}...")
        try:
            with open(ranks_path, "r", encoding="utf-8") as f:
                ranks = json.load(f)

            for item in ranks:
                code = item.get("code", "")
                rk = item.get("rank", 0)
                content = f"College Code: {code}\nStudent Review Rank: #{rk}"
                docs.append(Document(page_content=content, metadata={"source": "ranks.json", "file_id": "ranks_base"}))
            print(f"Loaded {len(ranks)} ranking documents.")
        except Exception as e:
            print(f"Error loading ranks.json: {e}")

    # 5. Load college details dataset (college_details.json)
    details_path = os.path.join(src_data_dir, "college_details.json")
    if os.path.exists(details_path):
        print(f"Loading {details_path}...")
        try:
            with open(details_path, "r", encoding="utf-8") as f:
                details_map = json.load(f)

            for code, detail in details_map.items():
                desc = detail.get("description", "")
                rating = detail.get("rating", "")
                placement = detail.get("placement", {})
                web_list = detail.get("websites", [])
                links = [f"Visit Official Website: {w.get('url')}" for w in web_list if w.get('url')]
                content = f"College Code: {code}\nRating: {rating}\nDescription: {desc}\nPlacements: {placement.get('highest_package', '')} (Highest), {placement.get('average_package', '')} (Avg)\nTop Recruiters: {', '.join(placement.get('top_recruiters', []))}\n" + "\n".join(links)
                docs.append(Document(page_content=content, metadata={"source": "college_details.json", "file_id": "details_base"}))
            print(f"Loaded {len(details_map)} college detail documents.")
        except Exception as e:
            print(f"Error loading college_details.json: {e}")

    # 6. Check uploads folder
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
                        print(f"Transient network error ({e}). Retrying in 10 seconds...")
                        time.sleep(10)
                        retries -= 1
                        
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

import os, logging
from fastapi import HTTPException
from chromadb import PersistentClient
from chromadb.config import Settings
from typing import List

# Always resolve to the same absolute path
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
CHROMA_DIR = os.path.join(BASE_DIR, "..", "chroma_storage")  
COLLECTION_NAME = "health_records"

client = PersistentClient(path=CHROMA_DIR)


def get_or_create_collection():
    return client.get_or_create_collection(COLLECTION_NAME)


def add_to_chroma(record_id: str, user_id: str, chunks: list[str], metadata: list[dict] = None):
    # print("Persisting to:", CHROMA_DIR)
    collection = get_or_create_collection()
    
    # Use the passed metadata if available, otherwise fallback to the default
    final_metadatas = metadata if metadata else [{"record_id": record_id, "user_id": user_id}] * len(chunks)
    
    collection.add(
        documents=chunks,
        metadatas=final_metadatas,
        ids=[f"{record_id}_{i}" for i in range(len(chunks))]
    )


def query_chroma(query: str, user_id: str, record_id:str, top_k: int = 15):
    collection = get_or_create_collection()
    results = collection.query(
        query_texts=[query],
        n_results=top_k,
        include=["documents", "metadatas"],
        where={
            "$and": [
                {"user_id": {"$eq": user_id}},
                {"record_id": {"$eq": record_id}}
            ]
        }
    )
    return results


def get_record_by_id(record_id: str, user_id: str):
    collection = get_or_create_collection()
    results = collection.get(
        where={
            "$and": [
                {"user_id": {"$eq": user_id}},
                {"record_id": {"$eq": record_id}}
            ]
        }
    )

    if not results["ids"]:
         raise HTTPException(status_code=404, detail="Noooooo embeddings found for this record")

    return results


def get_chroma_records( user_id: str):
    collection = get_or_create_collection()
    results = collection.get(
        where={
           "user_id": user_id
        },
        include=["documents", "metadatas"]
    )
    return results


def delete_chroma_record(record_id: str, user_id: str):
    collection = get_or_create_collection()
    # Fetch all IDs for the given record_id and user_id
    results = get_record_by_id(record_id, user_id)

    ids_to_delete = results["ids"]

    if not ids_to_delete:
        return {"status": "not_found", "message": "No embeddings found for this record"}

    collection.delete(ids=ids_to_delete)
    return {"status": "deleted", "deleted_count": len(ids_to_delete)}


def get_recent_chroma_chunks(user_id: str, limit: int = 10) -> List[str]:
    try:
        collection = get_or_create_collection()
        
        # 1. Fetch all documents for the user
        results = collection.get(
            where={"user_id": str(user_id)},
            include=["documents", "metadatas"]
        )
        
        if not results or not results["documents"]:
            return []

        # 2. Combine documents and metadata so we can sort them
        docs = results["documents"]
        metas = results["metadatas"]
        combined = list(zip(docs, metas))

        # Filter out chunks from pure imaging records
        combined = [
            item for item in combined
            if not item[1] or item[1].get("is_pure_image") != "true"
        ]

        # 3. Sort by our 'created_at' timestamp (newest first)
        # If created_at is missing, it defaults to 0
        combined.sort(key=lambda x: x[1].get("created_at", 0), reverse=True)

        # 4. Take only the top N newest chunks and extract just the text
        recent_chunks = [item[0] for item in combined[:limit]]
        
        return recent_chunks

    except Exception as e:
        logging.error(f"Error fetching recent Chroma records for user {user_id}: {e}")
        return []


def search_chroma(user_id: str, query_text: str, record_type: str = None, n_results: int = 3) -> List[str]:
    try:
        collection = get_or_create_collection()

        where_filter = {"user_id": str(user_id)}

        if record_type:
             where_filter = {
                 "$and": [
                     {"user_id": str(user_id)},
                     {"type": record_type}
                 ]
             }
        
        # This uses the embedding model to find chunks mathematically similar to the question
        results = collection.query(
            query_texts=[query_text],
            n_results=n_results,
            where=where_filter
        )
        
        if not results or not results["documents"] or not results["documents"][0]:
            return []
            
        # Chroma returns a list of lists for queries, so we grab the first one
        return results["documents"][0]

    except Exception as e:
        logging.error(f"Error querying Chroma by similarity for user {user_id}: {e}")
        return []


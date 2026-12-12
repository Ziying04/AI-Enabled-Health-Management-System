import os
from chromadb import PersistentClient
from chromadb.config import Settings
from app.chroma import get_or_create_collection


collection = get_or_create_collection()

print("Total docs stored:", collection.count())

result = collection.get(include=["metadatas", "documents"])
for i, doc in enumerate(result["documents"]):
    print(f"\n--- Document {i+1} ---")
    print("ID:", result["ids"][i])
    print("Preview:", doc[:200], "...")
    print("Metadata:", result["metadatas"][i])

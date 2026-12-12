from fastapi import  HTTPException
import ollama, json, logging, httpx, asyncio, os


logging.basicConfig(level=logging.INFO)

OLLAMA_BASE_URL = os.getenv("OLLAMA_BASE_URL", "http://host.docker.internal:11434")


# --- SYSTEM PROTECTION (SEMAPHORE) ---
# Protects the entire app. Only 3 LLM requests can process simultaneously.
MAX_CONCURRENT_CHUNKS = 1
llm_semaphore = asyncio.Semaphore(MAX_CONCURRENT_CHUNKS)

async def call_ollama(
    prompt: str, 
    model: str = "llama3", 
    response_format: str = None, 
    timeout: int = 120, 
    client: httpx.AsyncClient = None,
    max_tokens: int = 150
):
    base_url = OLLAMA_BASE_URL
    url = f"{base_url}/api/generate"

    payload = {
        "model": model,
        "prompt": prompt,
        "stream": False,  # Returns ONE clean JSON response
        
        # SPEED OPTIMIZATION
        "options": {
            "num_predict": max_tokens,  # Dynamic token limit
            "num_ctx": 2048,            # Lower context for faster inference
            "temperature": 0.3,         # Slightly faster generation
            "num_gpu": 99               # Keep more on GPU if possible
        }
    }
    
    if response_format:
        payload["format"] = response_format
        
    async def _make_request(c: httpx.AsyncClient):
        try:
            res = await c.post(url, json=payload, timeout=timeout)
            res.raise_for_status()
            data = res.json()
            return data.get("response", "").strip()

        except httpx.TimeoutException:
            raise HTTPException(
                status_code=408,
                detail="Ollama request timed out"
            )
        except Exception as e:
            logging.exception("Ollama Error")
            raise HTTPException(
                status_code=500,
                detail=str(e)
            )

    # --- THE GLOBAL LOCK ---
    # Every single AI call in your app must pass through this gate
    async with llm_semaphore:
        if client:
            return await _make_request(client)
        else:
            async with httpx.AsyncClient() as new_client:
                return await _make_request(new_client)





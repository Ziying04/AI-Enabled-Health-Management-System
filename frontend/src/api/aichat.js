import axios from "axios";

const API = "http://localhost:8002/AIProcess"; 


export const syncContext = async (token) => {
  if (!token) throw new Error("No authentication token provided");

  const response = await axios.get(`${API}/sync-context`, {
    headers: {
      Authorization: `${token.token_type} ${token.access_token}`,
    },
  });

  return response.data;
};

export const askAiQuestion = async (query, token, recordIdsString = null, mode = "chat") => {
  // We use URL parameters just like your FastAPI route expects
  let url = `${API}/ask?query=${encodeURIComponent(query)}&mode=${mode}`;
  if (recordIdsString) {
    url += `&record_ids=${recordIdsString}`;
  }

  const response = await axios.post(url, {}, {
    headers: {
      Authorization: `${token.token_type} ${token.access_token}`,
    },
  });

  return response.data;
};

export const askAiAsync = async (query, token, recordIdsString = null, mode = "chat") => {
  let url = `${API}/ask/async?query=${encodeURIComponent(query)}&mode=${mode}`;
  if (recordIdsString) {
    url += `&record_ids=${recordIdsString}`;
  }

  const response = await axios.post(url, {}, {
    headers: {
      Authorization: `${token.token_type} ${token.access_token}`,
    },
  });

  return response.data;
};

export const getChatHistory = async (token, limit = 15) => {
  const response = await axios.get(`${API}/chat/history?limit=${limit}`, {
    headers: {
      Authorization: `${token.token_type} ${token.access_token}`,
    },
  });
  return response.data;
};

// --- Smart Habit Suggestions ---

/** Fire-and-forget: kick off background LLM generation */
export async function triggerBackgroundSuggestions(token, excludeNames = []) {
  const excludeParam = excludeNames.length > 0 ? `?exclude=${encodeURIComponent(excludeNames.join(","))}` : "";
  const res = await axios.post(`${API}/habits/smart-suggestions/background${excludeParam}`, {}, {
    headers: { Authorization: `${token.token_type} ${token.access_token}` },
  });
  return res.data; // { status: "generating" | "already_generating" }
}

/** Poll: check if cached suggestions are ready */
export async function getCachedSuggestions(token) {
  const res = await axios.get(`${API}/habits/smart-suggestions/cached`, {
    headers: { Authorization: `${token.token_type} ${token.access_token}` },
  });
  return res.data; // { status: "pending" | "ready", suggestions: [...] }
}

/** On-demand reload with exclusion list (synchronous, used by Reload button) */
export async function getSmartSuggestions(token, excludeNames = []) {
  const excludeParam = excludeNames.length > 0 ? `?exclude=${encodeURIComponent(excludeNames.join(","))}` : "";
  const res = await axios.get(`${API}/habits/smart-suggestions${excludeParam}`, {
    headers: { Authorization: `${token.token_type} ${token.access_token}` },
  });
  return res.data.suggestions; // array of suggestion objects
}



//--------------------------------


export async function processRecord(token, recordId) {
  const res = await axios.post(`${API}/process/${recordId}`, {}, {
    headers: {
      Authorization: `${token.token_type} ${token.access_token}`,
    },
  });
  return res.data;
}

export async function getChromaRecords(token) {
  const res = await axios.get(`${API}/chromaRecords`, {
    headers: {
      Authorization: `${token.token_type} ${token.access_token}`,
    },
  });
  return res.data;
}



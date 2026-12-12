import axios from "axios";

const API = "http://localhost:8005/habits";

// --- Templates ---

export async function getTemplates(token) {
  const res = await axios.get(`${API}/templates/`, {
    headers: {
      Authorization: `${token.token_type} ${token.access_token}` 
    },
  });
  return res.data;
}

export async function createTemplate(token, templateData) {
  const res = await axios.post(`${API}/templates/`, templateData, {
    headers: {
      Authorization: `${token.token_type} ${token.access_token}` 
    },
  });
  return res.data;
}

export async function updateTemplate(token, templateId, templateData) {
  const res = await axios.put(`${API}/templates/${templateId}`, templateData, {
    headers: {
      Authorization: `${token.token_type} ${token.access_token}` 
    },
  });
  return res.data;
}

export async function deleteTemplate(token, templateId) {
  await axios.delete(`${API}/templates/${templateId}`, {
    headers: {
      Authorization: `${token.token_type} ${token.access_token}` 
    },
  });
}

// --- Logs ---

export async function getLogs(token, templateId) {
  const res = await axios.get(`${API}/templates/${templateId}/logs`, {
    headers: {
      Authorization: `${token.token_type} ${token.access_token}` 
    },
  });
  return res.data;
}


export async function logHabit(token, templateId, logData) {
  const res = await axios.post(`${API}/templates/${templateId}/logs`, logData, {
    headers: {
      Authorization: `${token.token_type} ${token.access_token}` 
    },
  });
  return res.data;
}

export async function resetTodayLog(token, templateId, date) {
  await axios.delete(`${API}/templates/${templateId}/logs/${date}`, {
    headers: {
      Authorization: `${token.token_type} ${token.access_token}`
    },
  });
}

// --- Smart Suggestions ---

export async function getSmartSuggestions(token) {
  const res = await axios.get("http://localhost:8001/ai-agent/habits/smart-suggestions", {
    headers: {
      Authorization: `${token.token_type} ${token.access_token}`
    },
  });
  return res.data.suggestions;
}

// --- Symptom Logs ---

export async function getSymptoms(token) {
  const res = await axios.get(`${API}/symptoms/`, {
    headers: {
      Authorization: `${token.token_type} ${token.access_token}`
    },
  });
  return res.data;
}

export async function createSymptom(token, logData) {
  const res = await axios.post(`${API}/symptoms/`, logData, {
    headers: {
      Authorization: `${token.token_type} ${token.access_token}`
    },
  });
  return res.data;
}

export async function deleteSymptom(token, logId) {
  await axios.delete(`${API}/symptoms/${logId}`, {
    headers: {
      Authorization: `${token.token_type} ${token.access_token}`
    },
  });
}



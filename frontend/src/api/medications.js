import axios from "axios";

const API = "http://localhost:8005/medications";

export async function getMedications(token) {
  const res = await axios.get(`${API}/`, {
    headers: {
      Authorization: `${token.token_type} ${token.access_token}` 
    },
  });
  return res.data;
}

export async function createMedication(token, medicationData) {
  const res = await axios.post(`${API}/`, medicationData, {
    headers: {
      Authorization: `${token.token_type} ${token.access_token}` 
    },
  });
  return res.data;
}

export async function toggleMedicationStatus(token, medicationId) {
  const res = await axios.post(`${API}/${medicationId}/toggle`, {}, {
    headers: {
      Authorization: `${token.token_type} ${token.access_token}` 
    },
  });
  return res.data;
}

export async function deleteMedication(token, medicationId) {
  await axios.delete(`${API}/${medicationId}`, {
    headers: {
      Authorization: `${token.token_type} ${token.access_token}` 
    },
  });
}

// --- Logs ---

export async function getMedicationLogs(token, startDate = null) {
  const url = startDate ? `${API}/logs/?start_date=${startDate}` : `${API}/logs/`;
  const res = await axios.get(url, {
    headers: {
      Authorization: `${token.token_type} ${token.access_token}` 
    },
  });
  return res.data;
}

export async function createOrUpdateMedicationLog(token, logData) {
  const res = await axios.post(`${API}/logs/`, logData, {
    headers: {
      Authorization: `${token.token_type} ${token.access_token}` 
    },
  });
  return res.data;
}

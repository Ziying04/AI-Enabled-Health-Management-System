import axios from "axios";

const API = "http://localhost:8000/records"; // health-record-service port

// Need token from login
export async function getRecords(token) {
  const res = await axios.get(`${API}/`, {
    headers: {
       Authorization: `${token.token_type} ${token.access_token}` 
      },
  });
  return res.data;
}


export async function createRecord(token, recordData) {
  const formData = new FormData();
  formData.append("title", recordData.title);
  formData.append("record_type", recordData.record_type);
  formData.append("date", recordData.date);
  if (recordData.tags) formData.append("tags", recordData.tags);
  if (recordData.description) formData.append("description", recordData.description);
  if (recordData.file) formData.append("file", recordData.file);
  if (recordData.file_type) formData.append("file_type", recordData.file_type);

  const res = await axios.post(`${API}/create`, formData, {
    headers: {
      Authorization: `${token.token_type} ${token.access_token}`,
    },
  });
  return res.data;
}

export async function uploadFile(token, file){
  const formData = new FormData();
  formData.append("file", file);

  const res = await axios.post(`${API}/upload`, formData, {
    headers: {
      Authorization: `${token.token_type} ${token.access_token}`,
    },
  });
  return res.data;
}


export async function deleteRecord(token, recordId) {
  await axios.delete(`${API}/${recordId}`, {
    headers: {
      Authorization: `${token.token_type} ${token.access_token}`,
    },
  });
}


export async function getRecordFileUrl(token, recordId) {
  const res = await axios.get(`${API}/file/${recordId}`, {
    headers: {
      Authorization: `${token.token_type} ${token.access_token}`,
    },
    responseType: "blob",
  });

  return res;
}

export async function getRecordById(token, recordId) {
  const res = await axios.get(`${API}/${recordId}`, {
    headers: {
      Authorization: `${token.token_type} ${token.access_token}`,
    },
  });
  return res.data;
}

export async function editRecord(token, recordId, updatedData) {
  const formData = new FormData();
  if (updatedData.title) formData.append("title", updatedData.title);
  if (updatedData.record_type) formData.append("record_type", updatedData.record_type);
  if (updatedData.date) formData.append("date", updatedData.date);
  if (updatedData.tags) formData.append("tags", updatedData.tags);
  if (updatedData.description) formData.append("description", updatedData.description);
  if (updatedData.file) formData.append("file", updatedData.file);
  if (updatedData.file_type) formData.append("file_type", updatedData.file_type);
  
  const res = await axios.patch(`${API}/edit/${recordId}`, formData, {
    headers: {
      "Content-Type": "multipart/form-data",
      Authorization: `${token.token_type} ${token.access_token}`,   
    },
  });
  return res.data;
}

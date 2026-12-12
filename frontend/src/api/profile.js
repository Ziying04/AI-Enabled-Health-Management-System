// src/api/profile.js
import axios from "axios";

const API = "http://localhost:8004/profile"; // user-profile-service port

export async function getProfile(token) {
  const res = await axios.get(`${API}/`, {
    headers: { Authorization: `${token.token_type} ${token.access_token}` },
  });
  return res.data;
}

export async function updateProfile(token, profileData) {
  const res = await axios.patch(`${API}/edit`, profileData, {
    headers: { Authorization: `${token.token_type} ${token.access_token}` },
  });
  return res.data;
}

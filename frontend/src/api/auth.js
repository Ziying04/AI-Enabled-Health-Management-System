import axios from "axios";

const API = "http://localhost:8001/auth"; // auth-service port

export async function login(email, password) {
  const res = await axios.post(
    `${API}/login`, 
     new URLSearchParams({ username: email, password }),
    { headers: { "Content-Type": "application/x-www-form-urlencoded" } }
  );
  return res.data;
}

export async function register(email, password) {
  const res = await axios.post(`${API}/register`, { email, password });
  return res.data;
}


export function logout(setToken) {
  localStorage.removeItem("token"); // clear token
  setToken(null); // clear token state in React
}

export async function getCurrentUser(token) {
  if (!token) throw new Error("No token provided");


  const res = await axios.get(`${API}/users/me`, {
    headers: {
       Authorization: `${token.token_type} ${token.access_token}` 
      },
  });
  return res.data;
}
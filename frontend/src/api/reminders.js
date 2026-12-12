import axios from "axios";

const API = "http://localhost:8005/reminders";

export async function getReminders(token) {
  const res = await axios.get(`${API}/`, {
    headers: {
      Authorization: `${token.token_type} ${token.access_token}` 
    },
  });
  return res.data;
}

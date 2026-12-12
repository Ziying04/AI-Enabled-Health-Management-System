import axios from "axios";

const API = "http://localhost:8003/wearable"; 

export const connectFitbit = async (token) => {
  try {
    const appJWT = token.access_token;
    const res = await axios.get(`${API}/auth/fitbit/login` , {
      params: { user_jwt: appJWT } 
    });

    window.location.href = res.data.auth_url;
  } catch (err) {
    console.error("Failed to connect Fitbit", err);
    throw err;
  }
};


export async function syncData(token) {
  try {
    const res = await axios.post(`${API}/fitbit/sync` , {}, {
     headers: {
       Authorization: `${token.token_type} ${token.access_token}` 
      },
    });

    return res.data;
  } catch (err) {
    console.error("Failed to sync data", err);
    throw err;
  }
}

export async function get_summary(token) {
  try {
    const res = await axios.get(`${API}/fitbit/summary`, {
      headers: {
        Authorization: `${token.token_type} ${token.access_token}`
      },
    });
    return res.data;
  } catch (err) {
    console.error("Failed to fetch summary", err);
    throw err;
  }
}

export async function get_step(token) {
  try {
 
    const res = await axios.get(`${API}/fitbit/steps` , {
     headers: {
       Authorization: `${token.token_type} ${token.access_token}` 
      },
    });

    return res.data

  } catch (err) {
    console.error("Failed to fetch steps", err);
    throw err;
  }

} 


export async function check_fitbit_status(token) {
  try {
 
    const res = await axios.get(`${API}/fitbit/status` , {
     headers: {
       Authorization: `${token.token_type} ${token.access_token}` 
      },
    });

    return res.data

  } catch (err) {
    console.error("Failed to fetch steps", err);
    throw err;
  }

} 

export async function disconnect_fitbit(token) {
  try {
    const res = await axios.post(`${API}/fitbit/disconnect`, {}, {
      headers: {
        Authorization: `${token.token_type} ${token.access_token}`
      },
    });
    return res.data;
  } catch (err) {
    console.error("Failed to disconnect fitbit", err);
    throw err; // Re-throw error so the UI knows it failed
  }
}

export async function get_devices(token) {
  try {
    const res = await axios.get(`${API}/fitbit/devices`, {
      headers: {
        Authorization: `${token.token_type} ${token.access_token}`
      },
    });
    return res.data;
  } catch (err) {
    console.error("Failed to fetch devices", err);
    throw err;
  }
}
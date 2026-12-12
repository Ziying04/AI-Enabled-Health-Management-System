import { useState } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Navbar from './components/Navbar';
import Sidebar  from './components/Sidebar';
import Auth from './pages/Auth';
import ProtectedRoute from './components/ProtectedRoute';
import AppRoutes from './routes.jsx';

function App() {
    // Initialize `token` state from localStorage
    // 🔹 We pass a function () => {...} to useState (lazy initialization)
    // 🔹 This function runs ONLY on the first render, not on every re-render
   // 🔹 It tries to read the "token" from localStorage
    // 🔹 If found, parse it from JSON string back into an object (access_token + token_type)
    // 🔹 If not found, default to null (no token yet)
   const [token, setToken] = useState(() => {
    const saved = localStorage.getItem("token");
    return saved ? JSON.parse(saved) : null;
  });


return (
    <BrowserRouter>
      <AppRoutes token={token} setToken={setToken}/>
    </BrowserRouter>
  );
}

export default App

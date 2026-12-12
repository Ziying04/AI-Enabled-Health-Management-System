// src/routes.jsx
import { Routes, Route } from "react-router-dom";
import ProtectedRoute from './components/ProtectedRoute';
import Layout from "./components/Layout";
import { NotificationProvider } from "./contexts/NotificationContext"; 


import Records from "./pages/Records";
import Auth from "./pages/Auth";
import AIChat from "./pages/AIChat";
import HabitTrackerPage from "./pages/HabitTracker";
import Dashboard from "./pages/Dashboard";
import ProfileSetup from "./pages/ProfileSetup";
import Profile from "./pages/Profile";

const AppRoutes = ({ token, setToken }) => {
  return (
    /* 1. PASS THE TOKEN HERE */
    <NotificationProvider token={token}> 
      <Routes>
        {/* Landing/Auth Route */}
        <Route path="/" element={<Auth setToken={setToken} />} />

        {/* Profile Setup — Protected but standalone (no sidebar/navbar) */}
        <Route
          path="/profile-setup"
          element={
            <ProtectedRoute token={token}>
              <ProfileSetup token={token} />
            </ProtectedRoute>
          }
        />

        {/* Protected App Routes (with Layout) */}
        <Route element={
            <ProtectedRoute token={token}>
              <Layout token={token} setToken={setToken} />
            </ProtectedRoute>
        }>
          <Route path="/records" element={<Records token={token} />} />
          <Route path="/aichat" element={<AIChat token={token}/>} />
          <Route path="/habittracker/*" element={<HabitTrackerPage token={token}/>} />
          <Route path="/dashboard" element={<Dashboard token={token}/>} />
          <Route path="/profile" element={<Profile token={token}/>} />
        </Route>
      </Routes>
    </NotificationProvider>
  )
}

export default AppRoutes;
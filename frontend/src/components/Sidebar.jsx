// src/components/Sidebar.jsx
import React, { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { 
  Home, LibraryBig, Bot, NotebookPen, 
  ChevronLeft, ChevronRight, Bell, Settings, 
  LogOut, User, UserCog
} from "lucide-react";
import { logout, getCurrentUser } from "../api/auth";
import { getProfile } from "../api/profile";

// 1. IMPORT THESE
import { useNotifications } from "../contexts/NotificationContext";
import { NotificationDropdown } from "./NotificationDropdown"; 

export default function Sidebar({ token, setToken }) {
  const [expanded, setExpanded] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [user, setUser] = useState(null);
  const [profileName, setProfileName] = useState("");
  const navigate = useNavigate();
  const location = useLocation();

  // 2. GET UNREAD COUNT
  const { unreadCount } = useNotifications();

  useEffect(() => {
    async function fetchUser() {
      try {
        const data = await getCurrentUser(token);
        setUser(data);
      } catch (err) {
        console.error("Failed to fetch user:", err);
      }
    }
    if (token) fetchUser();
  }, [token]);

  useEffect(() => {
    async function fetchProfile() {
      try {
        const profileData = await getProfile(token);
        setProfileName(profileData.full_name || "");
      } catch (err) {
        console.error("Failed to fetch profile:", err);
      }
    }
    if (token) fetchProfile();
  }, [token, location.pathname]);

  const handleLogout = () => {
    logout(setToken);
    navigate("/");
  };

  const menuItems = [
    { icon: <Home className="h-6 w-6" />, label: "Dashboard", path: "/dashboard" },
    { icon: <LibraryBig className="h-6 w-6" />, label: "Health Records", path: "/records" },
    { icon: <Bot className="h-6 w-6" />, label: "AI Assistant", path: "/aichat" },
    { icon: <NotebookPen className="h-6 w-6" />, label: "Habit Tracker", path: "/habittracker" }
  ];

  return (
    <div
      className={`h-screen bg-blue-700 text-white flex flex-col transition-all duration-300 relative ${
        expanded ? "w-45" : "w-15"
      }`}
    >
      {/* Top Section */}
      <div className={`flex items-center h-20 px-4 ${expanded ? "justify-between" : "justify-center"}`}>
        {/* {expanded && <span className="font-bold text-xl ml-2">HealthApp</span>} */}
        <button
          onClick={() => setExpanded(!expanded)}
          className="p-2 hover:bg-blue-600 rounded-lg transition-colors"
        >
          {expanded ? <ChevronLeft /> : <ChevronRight />}
        </button>
      </div>

      {/* Navigation Links */}
      <ul className="flex-1 space-y-2 mt-4">
        {menuItems.map((item, idx) => (
          <li key={idx}>
            <Link
              to={item.path}
              className={`flex items-center py-3 hover:bg-blue-600 cursor-pointer transition-colors relative group
                ${expanded ? "px-4 gap-3 justify-start" : "justify-center px-2"}
              `}
            >
              <div className="relative flex items-center justify-center">
                {item.icon}
              </div>
              {expanded && <span className="whitespace-nowrap">{item.label}</span>}
              {!expanded && (
                <div className="absolute left-full ml-6 px-2 py-1 bg-gray-900 text-white text-xs rounded opacity-0 group-hover:opacity-100 whitespace-nowrap z-50 pointer-events-none shadow-lg">
                  {item.label}
                </div>
              )}
            </Link>
          </li>
        ))}
      </ul>

      {/* Bottom Section */}
      <div className="border-t border-blue-600 p-2 space-y-2">
        
        {/* 3. WRAP THE NOTIFICATION BUTTON */}
        <NotificationDropdown>
          <button 
            className={`flex items-center w-full py-3 hover:bg-blue-600 rounded-lg transition-colors relative group
              ${expanded ? "px-2 gap-3 justify-start" : "justify-center"}
            `}
          >
              <div className="relative flex items-center justify-center">
                <Bell className="h-6 w-6" />
                
                {/* 4. SHOW REAL UNREAD COUNT */}
                {unreadCount > 0 && (
                  <span className="absolute top-0 right-0 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-blue-700"></span>
                )}
              </div>
              
              {expanded && <span>Notifications</span>}
              
              {!expanded && (
                <div className="absolute left-full ml-6 px-2 py-1 bg-gray-900 text-white text-xs rounded opacity-0 group-hover:opacity-100 whitespace-nowrap z-50 pointer-events-none">
                  Notifications
                </div>
              )}
          </button>
        </NotificationDropdown>

        {/* User Profile */}
        <div className="relative">
          <button 
            onClick={() => setDropdownOpen(!dropdownOpen)}
            className={`flex items-center w-full py-3 hover:bg-blue-600 rounded-lg transition-colors
              ${expanded ? "px-2 gap-3 justify-start" : "justify-center"}
            `}
          >
            <div className="h-8 w-8 rounded-full bg-blue-500 flex items-center justify-center font-bold text-white border-2 border-blue-400 shrink-0">
               {profileName ? profileName[0].toUpperCase() : (user?.username ? user.username[0].toUpperCase() : <User className="h-4 w-4" />)}
            </div>
            {expanded && (
              <div className="text-left overflow-hidden">
                <p className="text-sm font-medium truncate w-32">{profileName || user?.username || "User"}</p>
              </div>
            )}
          </button>

          {/* User Dropdown */}
          {dropdownOpen && (
            <div 
              className={`absolute bg-white text-gray-800 rounded-lg shadow-xl border border-gray-100 w-56 z-50 overflow-hidden
                ${expanded 
                  ? "bottom-full left-0 mb-2"
                  : "left-full bottom-0 ml-2"
                }
              `}
            >
              <div className="px-4 py-3 bg-gray-50 border-b border-gray-100">
                 <p className="text-sm font-medium">{profileName || "User"}</p>
                 <p className="text-xs text-gray-500 truncate">{user?.username || "user@example.com"}</p>
              </div>

              <div className="py-1">
                 <Link to="/profile" className="flex items-center px-4 py-2 hover:bg-gray-100 text-gray-700">
                  <UserCog className="mr-2 h-4 w-4" />
                  <span>My Profile</span>
                </Link>

                <button 
                  onClick={handleLogout}
                  className="flex w-full items-center px-4 py-2 text-sm text-red-600 hover:bg-red-50"
                >
                  <LogOut className="w-4 h-4 mr-2" />
                  Log out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
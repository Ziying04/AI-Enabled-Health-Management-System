import { Link, useNavigate } from "react-router-dom";
import { Bell, Search, UserCog, LogOut, Menu, Heart } from "lucide-react";
import { useState, useEffect } from "react";
import {logout, getCurrentUser} from "../api/auth";

export default function Navbar({ token, setToken }) {
  const navigate = useNavigate();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [user, setUser] = useState([]); // store user info


  // Placeholder user data
  useEffect(() => {
      async function fetchUser() {
        try {
          console.log("Fetching user with token:", token);
          const data = await getCurrentUser(token);
          console.log("Fetched user data:", data);
          setUser(data); // e.g. {id, username, email}
        } catch (err) {
          console.error("Failed to fetch user:", err);
          if (err.response) {
            console.error("Backend says:", err.response.data);
          }
        }
      }
      if (token) {
        fetchUser();
      }
    }, [token]);

    const handleLogout = () => {
      logout(setToken);
      console.log("Logged out");
      navigate("/"); // redirect back to login page
    };

    
  

  return (
    <header className=" h-20 border-b bg-white shadow flex items-center justify-between px-6 sticky top-0">
      {/* Left side - Sidebar trigger and search */}
      <div className="flex items-center gap-4 flex-1">

        {/* Sidebar toggle */}
        {/* <button
          onClick={toggleSidebar}
          className="p-2 rounded hover:bg-gray-100"
        >
          <Menu className="h-6 w-6 text-gray-700" />
        </button> */}


        {/* Logo */}
        <div className="w-12 h-12 bg-gray-200 rounded-xl flex items-center justify-center shadow">
            <Heart className="w-7 h-7 text-gray-600" />
        </div>

        {/* Search bar */}
        <div className="relative max-w-md flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
          <input
            placeholder="Search health records, medications..."
            className="pl-10 pr-4 py-2 w-full rounded bg-gray-100 border border-gray-200 focus:outline-none focus:ring-2 focus:ring-gray-300 text-gray-800"
          />
        </div>
      </div>

      {/* Right side - Notifications and user menu */}
      <div className="flex items-center gap-3">
        {/* Notifications */}
        <button className="relative p-2 rounded hover:bg-gray-100">
          <Bell className="w-5 h-5 text-gray-700" />
          <span className="absolute -top-1 -right-1 w-3 h-3 bg-blue-500 rounded-full text-xs flex items-center justify-center text-white">
            3
          </span>
        </button>

        {/* User dropdown */}
        <div className="relative">
          <button
            className="h-8 w-8 rounded-full bg-gray-200 flex items-center justify-center font-bold text-gray-700"
            onClick={() => setDropdownOpen(!dropdownOpen)}
          >
            {user?.username ? user.username[0].toUpperCase() : "?"}
          </button>
          {dropdownOpen && (
            <div className="absolute right-0 mt-2 w-56 bg-white border border-gray-200 rounded shadow-lg z-50">
              <div className="flex items-center gap-2 p-3">
                <div className="h-8 w-8 rounded-full bg-gray-200 flex items-center justify-center font-bold text-gray-700">
                  {user.username[0].toUpperCase()}
                </div>
                <div className="flex flex-col space-y-1 leading-none">
                  <p className="font-medium text-sm">{user.username}</p>
                  <p className="w-[160px] truncate text-xs text-gray-400">
                    email
                  </p>
                </div>
              </div>
              <div className="border-t border-gray-100" />
              <Link to="/profile" className="flex items-center px-4 py-2 hover:bg-gray-100 text-gray-700">
                <UserCog className="mr-2 h-4 w-4" />
                <span>My Profile</span>
              </Link>

              <div className="border-t border-gray-100" />

              <button
                onClick= {handleLogout}
                className="flex items-center w-full px-4 py-2 hover:bg-gray-100 text-gray-700"
              >
                <LogOut className="mr-2 h-4 w-4" />
                <span>Log out</span>
              </button>
            
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
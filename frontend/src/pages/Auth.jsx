import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { login, register } from "../api/auth";
import { getProfile } from "../api/profile";
import { Heart, Mail, Lock, User, Eye, EyeOff } from "lucide-react";

export default function Auth({ setToken }) {
  const [isLogin, setIsLogin] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    confirmPassword: ""
  });
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const validateEmail = (email) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

  const validatePasswordStrength = (password) => {
    const hasMinLength = password.length >= 8;
    const hasUppercase = /[A-Z]/.test(password);
    const hasLowercase = /[a-z]/.test(password);
    const hasNumber = /[0-9]/.test(password);
    const hasSpecial = /[^A-Za-z0-9]/.test(password);
    
    if (!hasMinLength) return "Password must be at least 8 characters long.";
    if (!hasUppercase) return "Password must contain at least one uppercase letter.";
    if (!hasLowercase) return "Password must contain at least one lowercase letter.";
    if (!hasNumber) return "Password must contain at least one number.";
    if (!hasSpecial) return "Password must contain at least one special character.";
    return null;
  };

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (!formData.email || !formData.password || (!isLogin && !formData.confirmPassword)) {
      setError("Please fill in all required fields.");
      return;
    }
    
    // Email Validation (Always done, but critical for sign up)
    if (!validateEmail(formData.email)) {
      setError("Please enter a valid email address.");
      return;
    }

    if (!isLogin) {
      const pwdError = validatePasswordStrength(formData.password);
      if (pwdError) {
        setError(pwdError);
        return;
      }
      if (formData.password !== formData.confirmPassword) {
        setError("Passwords do not match.");
        return;
      }
    }

    try {
      let data;
      if (isLogin) {
        data = await login(formData.email, formData.password);
      } else {
        await register(formData.email, formData.password);
        data = await login(formData.email, formData.password);
      }
      setToken(data);
      localStorage.setItem("token", JSON.stringify(data));
      console.log(data);

      if (!isLogin) {
        // New registration → always go to profile setup
        navigate("/profile-setup");
      } else {
        // Existing user login → check if they've completed their profile
        try {
          const profile = await getProfile(data);
          if (!profile.is_profile_complete) {
            navigate("/profile-setup");
          } else {
            navigate("/dashboard");
          }
        } catch {
          // If profile check fails, just go to dashboard
          navigate("/dashboard");
        }
      }
    } catch (err) {
      setError(
        err?.response?.data?.detail ||
        "Something went wrong. Please try again."
      );
    }
  }


  const password = formData.password || "";
  const meetsLength = password.length >= 8;
  const meetsUpper = /[A-Z]/.test(password);
  const meetsLower = /[a-z]/.test(password);
  const meetsNumber = /[0-9]/.test(password);
  const meetsSpecial = /[^A-Za-z0-9]/.test(password);

  return (
    <div className="w-screen h-screen flex items-center justify-center bg-white p-4">
      <div className="w-full max-w-md">
        {/* Logo/Brand */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-3 mb-4">
            <div className="w-12 h-12 bg-gray-200 rounded-xl flex items-center justify-center shadow">
              <Heart className="w-7 h-7 text-gray-600" />
            </div>
            <div className="text-left">
              <h1 className="text-2xl font-bold text-gray-800">Health Management System</h1>
              <p className="text-sm text-gray-400">Your Personal Health Assistant</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-3xl shadow p-8 border border-gray-200">
          <h2 className="text-2xl font-bold text-center mb-2 text-gray-800">
            {isLogin ? "Welcome back" : "Create account"}
          </h2>
          <p className="text-center text-gray-500 mb-6">
            {isLogin
              ? "Sign in to your health dashboard"
              : "Join thousands managing their health"}
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="email" className="block text-gray-700 font-semibold mb-2">
                Email
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-300 w-4 h-4" />
                <input
                  id="email"
                  type="email"
                  placeholder="Enter your email address"
                  value={formData.email}
                  onChange={e => handleInputChange("email", e.target.value)}
                  className="w-full p-3 pl-10 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-400 text-gray-900 text-lg font-semibold bg-gray-50"
                  required
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="block text-gray-700 font-semibold mb-2">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-300 w-4 h-4" />
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={formData.password}
                  onChange={e => handleInputChange("password", e.target.value)}
                  className="w-full p-3 pl-10 pr-10 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-400 text-gray-900 text-lg font-semibold bg-gray-50"
                  required
                  autoComplete={isLogin ? "current-password" : "new-password"}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-700 cursor-pointer"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {!isLogin && (
                <div className="mt-3 p-3.5 bg-gray-50 border border-gray-200 rounded-xl text-xs space-y-1.5 shadow-sm">
                  <p className="font-semibold text-gray-600 mb-1.5">Password must satisfy:</p>
                  <div className="flex items-center gap-2">
                    <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-bold ${meetsLength ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-400"}`}>
                      {meetsLength ? "✓" : "○"}
                    </span>
                    <span className={meetsLength ? "text-green-800 font-medium" : "text-gray-500"}>At least 8 characters</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-bold ${meetsUpper ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-400"}`}>
                      {meetsUpper ? "✓" : "○"}
                    </span>
                    <span className={meetsUpper ? "text-green-800 font-medium" : "text-gray-500"}>At least one uppercase letter (A-Z)</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-bold ${meetsLower ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-400"}`}>
                      {meetsLower ? "✓" : "○"}
                    </span>
                    <span className={meetsLower ? "text-green-800 font-medium" : "text-gray-500"}>At least one lowercase letter (a-z)</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-bold ${meetsNumber ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-400"}`}>
                      {meetsNumber ? "✓" : "○"}
                    </span>
                    <span className={meetsNumber ? "text-green-800 font-medium" : "text-gray-500"}>At least one number (0-9)</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-bold ${meetsSpecial ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-400"}`}>
                      {meetsSpecial ? "✓" : "○"}
                    </span>
                    <span className={meetsSpecial ? "text-green-800 font-medium" : "text-gray-500"}>At least one special character</span>
                  </div>
                </div>
              )}
            </div>

            {!isLogin && (
              <div>
                <label htmlFor="confirmPassword" className="block text-gray-700 font-semibold mb-2">
                  Confirm Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-300 w-4 h-4" />
                  <input
                    id="confirmPassword"
                    type={showPassword ? "text" : "password"}
                    placeholder="Confirm your password"
                    value={formData.confirmPassword}
                    onChange={e => handleInputChange("confirmPassword", e.target.value)}
                    className="w-full p-3 pl-10 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-400 text-gray-900 text-lg font-semibold bg-gray-50"
                    required={!isLogin}
                  />
                </div>
              </div>
            )}

            {error && (
              <div className="text-red-600 text-center text-sm">{error}</div>
            )}

            <button
              type="submit"
              className="w-full bg-blue-600 text-white p-3 rounded-lg font-bold hover:bg-blue-700 transition duration-150 cursor-pointer"
            >
              {isLogin ? "Sign In" : "Create Account"}
            </button>
          </form>

          <div className="mt-6 text-center text-sm">
            <span className="text-gray-700">
              {isLogin ? "Don't have an account? " : "Already have an account? "}
            </span>
            <button
              type="button"
              className="text-blue-800 font-semibold hover:underline ml-1 cursor-pointer"
              onClick={() => setIsLogin(!isLogin)}
            >
              {isLogin ? "Sign up" : "Sign in"}
            </button>
          </div>
        </div>

        <p className="text-center text-xs text-gray-400 mt-6">
          By continuing, you agree to our Terms of Service and Privacy Policy.
          Your health data is encrypted and secure.
        </p>
      </div>
    </div>
  );
}
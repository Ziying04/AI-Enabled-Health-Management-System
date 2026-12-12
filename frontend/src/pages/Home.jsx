import { Link } from "react-router-dom";

export default function Home() {
  return (
    <div className="flex flex-col items-center justify-center w-screen h-screen bg-gradient-to-br from-blue-100 via-blue-300 to-blue-500">
      <div className="bg-white rounded-3xl shadow-2xl p-12 max-w-xl w-full text-center">
        <h1 className="text-4xl font-extrabold text-blue-700 mb-6">Welcome to Health Assistant</h1>
        <p className="text-gray-700 text-lg mb-8">
          Manage your health records securely and easily.
        </p>
        <div className="flex flex-col gap-4">
          <Link
            to="/login"
            className="w-full bg-blue-600 text-white py-3 rounded-lg font-bold hover:bg-blue-700 transition"
          >
            Login
          </Link>
          <Link
            to="/register"
            className="w-full bg-green-600 text-white py-3 rounded-lg font-bold hover:bg-green-700 transition"
          >
            Register
          </Link>
        </div>
      </div>
    </div>
  );
}
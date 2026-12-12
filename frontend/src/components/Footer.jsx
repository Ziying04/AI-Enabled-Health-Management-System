import { Link } from "react-router-dom";

export default function Footer() {
  return (
     <footer className="bg-black text-white py-10 px-6 text-center">
      <h3 className="text-xl font-bold mb-4">Zen and Clouds Center</h3>
      <p className="mb-2">123 Anywhere St. | Any City, ST 12345</p>
      <p className="mb-2">Call: +123-456-7980 | Email: hello@reallygreatsite.com</p>
      <p className="text-sm">All branches are wheelchair accessible</p>
      <p className="mt-4 text-gray-400 text-sm">© 2025 Zen and Clouds. All rights reserved.</p>
    </footer>
  );
}
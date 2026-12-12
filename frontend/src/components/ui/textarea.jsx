import React from "react";

function Textarea({ className = "", ...props }) {
  return (
    <textarea
      {...props}
      className={`w-full rounded-lg border border-gray-300 px-3 py-2 text-sm 
        focus:border-indigo-500 focus:ring focus:ring-indigo-200 ${className}`}
    />
  );
}

export { Textarea };

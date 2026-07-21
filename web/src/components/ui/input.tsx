import React from "react";

export function Input({
  className = "",
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={`w-full rounded-[10px] border border-[rgba(29,43,46,0.16)] bg-white px-3 py-2 text-sm font-sans text-[#1D2B2E] placeholder:text-[rgba(29,43,46,0.70)] transition-colors outline-none focus-visible:border-[#4FC3F7] focus-visible:ring-[3px] focus-visible:ring-[rgba(79,195,247,0.42)] disabled:opacity-40 disabled:pointer-events-none ${className}`}
      {...props}
    />
  );
}

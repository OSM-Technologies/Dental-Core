import React from "react";

export function Label({
  className = "",
  ...props
}: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label
      className={`block text-xs font-semibold font-sans text-[#1D2B2E] mb-1.5 ${className}`}
      {...props}
    />
  );
}

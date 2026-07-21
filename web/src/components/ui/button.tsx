import React from "react";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline";
  loading?: boolean;
}

export function Button({
  className = "",
  variant = "primary",
  loading = false,
  disabled,
  children,
  ...props
}: ButtonProps) {
  const base =
    "inline-flex items-center justify-center rounded-[10px] px-5 py-2.5 text-sm font-semibold font-sans transition-all outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(79,195,247,0.42)] disabled:opacity-40 disabled:pointer-events-none";
  const variants = {
    primary:
      "bg-[#4FC3F7] text-[#1D2B2E] hover:brightness-95",
    secondary:
      "bg-[#4DB6AC] text-[#1D2B2E] hover:brightness-95",
    outline:
      "bg-white text-[#1D2B2E] border border-[rgba(29,43,46,0.16)] hover:bg-[#EAF8FE]",
  };

  return (
    <button
      className={`${base} ${variants[variant]} ${className}`}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? "Cargando..." : children}
    </button>
  );
}

import React from "react";

export function Card({
  className = "",
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={`bg-white rounded-[12px] border border-[rgba(29,43,46,0.16)] shadow-[0_1px_3px_rgba(29,43,46,0.06)] p-6 flex flex-col gap-4 ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({ className = "", children, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={`text-center space-y-2 ${className}`} {...props}>{children}</div>;
}

export function CardTitle({ className = "", children, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <h2 className={`font-heading font-bold text-[#1D2B2E] text-2xl ${className}`} {...props}>{children}</h2>;
}

export function CardDescription({ className = "", children, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <p className={`text-sm text-[rgba(29,43,46,0.70)] font-sans ${className}`} {...props}>{children}</p>;
}

export function CardContent({ className = "", children, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={`space-y-4 ${className}`} {...props}>{children}</div>;
}

export function CardFooter({ className = "", children, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={`mt-2 ${className}`} {...props}>{children}</div>;
}

import React from "react";

export function Card({
  className = "",
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={`bg-white rounded-2xl shadow-sm border border-gray-200 p-6 flex flex-col gap-4 ${className}`}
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
  return <div className={`text-2xl font-semibold text-gray-900 ${className}`} {...props}>{children}</div>;
}

export function CardDescription({ className = "", children, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={`text-sm text-gray-500 ${className}`} {...props}>{children}</div>;
}

export function CardContent({ className = "", children, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={`space-y-4 ${className}`} {...props}>{children}</div>;
}

export function CardFooter({ className = "", children, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={`mt-2 ${className}`} {...props}>{children}</div>;
}

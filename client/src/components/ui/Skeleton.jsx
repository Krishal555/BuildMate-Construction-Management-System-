import React from "react";

const Skeleton = ({ className = "", variant = "rectangular" }) => {
  const baseClasses = "relative overflow-hidden bg-foreground/[0.03] dark:bg-foreground/5 before:absolute before:inset-0 before:-translate-x-full before:animate-shimmer before:bg-gradient-to-r before:from-transparent before:via-foreground/[0.08] dark:before:via-white/[0.08] before:to-transparent";
  
  const variantClasses = {
    rectangular: "rounded-xl",
    circular: "rounded-full",
    text: "rounded-md h-4 w-full",
  };

  return (
    <div 
      className={`${baseClasses} ${variantClasses[variant] || ""} ${className}`}
    />
  );
};

export default Skeleton;

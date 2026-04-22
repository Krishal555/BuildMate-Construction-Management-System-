import React from "react";

const Skeleton = ({ className = "", variant = "rectangular" }) => {
  const baseClasses = "animate-pulse bg-foreground/10";
  
  const variantClasses = {
    rectangular: "rounded-lg",
    circular: "rounded-full",
    text: "rounded h-4 w-full",
  };

  return (
    <div 
      className={`${baseClasses} ${variantClasses[variant] || ""} ${className}`}
    />
  );
};

export default Skeleton;

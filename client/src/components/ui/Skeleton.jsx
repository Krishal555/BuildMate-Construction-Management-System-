import React from "react";

const Skeleton = ({ className = "", variant = "rectangular" }) => {
  const baseClasses = "animate-pulse bg-foreground/10 dark:bg-foreground/5";
  
  const variantClasses = {
    rectangular: "rounded-xl",
    circular: "rounded-full",
    text: "rounded-md h-4.5 w-full",
  };

  return (
    <div 
      className={`${baseClasses} ${variantClasses[variant] || ""} ${className}`}
    />
  );
};

export default Skeleton;

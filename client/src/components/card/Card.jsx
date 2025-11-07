import React from "react";

const Card = ({ title, value, className }) => {
  return (
    <div className={`card ${className || ""}`}>
      <h2>{title}</h2>
      <p>{value}</p>
    </div>
  );
};

export default Card;

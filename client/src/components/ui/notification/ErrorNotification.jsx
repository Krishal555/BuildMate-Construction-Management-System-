// src/components/ui/ErrorNotification.jsx
import React from "react";
import "../../../styles/notification.css";

const ErrorNotification = ({ message, onClose }) => {
  if (!message) return null;

  return (
    <div className="notification error">
      <p>{message}</p>
      <button onClick={onClose}>&times;</button>
    </div>
  );
};

export default ErrorNotification;

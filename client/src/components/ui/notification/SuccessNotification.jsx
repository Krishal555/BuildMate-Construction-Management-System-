// src/components/ui/SuccessNotification.jsx
import React from "react";
import "../../../styles/notification.css";

const SuccessNotification = ({ message, onClose }) => {
  if (!message) return null;

  return (
    <div className="notification success">
      <p>{message}</p>
      <button onClick={onClose}>&times;</button>
    </div>
  );
};

export default SuccessNotification;

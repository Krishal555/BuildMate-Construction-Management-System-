import React, { createContext, useContext, useState, useCallback } from "react";
import UserProfileModal from "../components/ui/UserProfileModal.jsx";

const UserProfileContext = createContext();

export const useUserProfile = () => {
  const context = useContext(UserProfileContext);
  if (!context) {
    throw new Error("useUserProfile must be used within a UserProfileProvider");
  }
  return context;
};

export const UserProfileProvider = ({ children }) => {
  const [selectedUser, setSelectedUser] = useState(null);
  const [loading, setLoading] = useState(false);

  const viewProfile = useCallback(async (userId) => {
    if (!userId) return;

    // If we passed the full user object already
    if (typeof userId === 'object' && userId._id) {
      setSelectedUser(userId);
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`http://localhost:5000/api/users/${userId}`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });
      const data = await response.json();
      if (response.ok) {
        setSelectedUser(data);
      } else {
        console.error("Failed to fetch user:", data.message);
      }
    } catch (error) {
      console.error("Error fetching user profile:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  const closeProfile = () => {
    setSelectedUser(null);
  };

  return (
    <UserProfileContext.Provider value={{ viewProfile, closeProfile, loading }}>
      {children}
      {selectedUser && (
        <UserProfileModal user={selectedUser} onClose={closeProfile} />
      )}
    </UserProfileContext.Provider>
  );
};

import React, { createContext, useContext, useState, useCallback } from "react";
import UserProfileModal from "../components/ui/UserProfileModal.jsx";
import api from "../services/apiClient.js";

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

    if (typeof userId === 'object' && userId._id) {
      setSelectedUser(userId);
      return;
    }

    setLoading(true);
    try {
      const result = await api.get(`users/${userId}`);
      if (result.success) {
        setSelectedUser(result.data || result);
      } else {
        console.error("Failed to fetch user:", result.message);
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

import React, { createContext, useContext, useEffect, useState } from "react";
import { io } from "socket.io-client";
import { AuthContext } from "./AuthContext";

const SocketContext = createContext();

export const useSocket = () => useContext(SocketContext);

export const SocketProvider = ({ children }) => {
  const { user } = useContext(AuthContext);
  const [socket, setSocket] = useState(null);
  const backendUrl = import.meta.env.VITE_API_URL || "";

  useEffect(() => {
    if (!user || !user._id) {
      if (socket) {
        socket.disconnect();
        setSocket(null);
      }
      return;
    }

    const socketOptions = {
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
      autoConnect: true,
    };
    const socketUrl = backendUrl.replace(/\/+$/, "");
    const newSocket = socketUrl ? io(socketUrl, socketOptions) : io(socketOptions);

    newSocket.on("connect", () => {
      console.log("Socket connected:", newSocket.id);
      newSocket.emit("join", { userId: user._id, role: user.role });
    });

    setSocket(newSocket);

    return () => {
      newSocket.off("connect");
      newSocket.disconnect();
    };
  }, [user?._id]);

  return (
    <SocketContext.Provider value={socket}>
      {children}
    </SocketContext.Provider>
  );
};

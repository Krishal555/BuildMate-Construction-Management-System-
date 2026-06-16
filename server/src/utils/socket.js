import { Server } from "socket.io";

let io;

export const initSocket = (server) => {
  io = new Server(server, {
    cors: {
      origin: "*", // Adjust in production
      methods: ["GET", "POST"],
    },
  });

  io.on("connection", (socket) => {
    console.log(`User connected: ${socket.id}`);

    // Join a room based on userId for targeted notifications, and optional role
    socket.on("join", ({ userId, role }) => {
      const uId = typeof userId === 'object' ? userId._id || userId : userId;
      if (uId) {
        socket.join(uId.toString());
        console.log(`User joined room: ${uId}`);
      }
      
      if (role) {
        socket.join(`role:${role}`);
        console.log(`User joined role room: role:${role}`);
      }
    });

    socket.on("join_project", (projectId) => {
      if (projectId) {
        socket.join(projectId.toString());
        console.log(`User joined project room: ${projectId}`);
      }
    });

    socket.on("disconnect", () => {
      console.log("User disconnected");
    });
  });

  return io;
};

export const getIO = () => {
  if (!io) {
    throw new Error("Socket.io not initialized!");
  }
  return io;
};

export const emitToUser = (userId, event, data) => {
  if (io && userId) {
    io.to(userId.toString()).emit(event, data);
  }
};

export const emitToRole = (role, event, data) => {
  if (io && role) {
    io.to(`role:${role}`).emit(event, data);
  }
};

export const emitToProject = (projectId, event, data) => {
  if (io && projectId) {
    io.to(projectId.toString()).emit(event, data);
  }
};

export const emitToAll = (event, data) => {
  if (io) {
    io.emit(event, data);
  }
};


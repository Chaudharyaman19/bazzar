import { Server as HTTPServer } from "http";
import { Server as SocketServer, Socket } from "socket.io";
import jwt from "jsonwebtoken";
import { User } from "../models/index";

export const initSocket = (server: HTTPServer): SocketServer => {
  const io = new SocketServer(server, {
    cors: {
      origin: process.env.FRONTEND_URL || "http://localhost:3000",
      methods: ["GET", "POST"],
      credentials: true,
    },
    pingTimeout: 60000,
  });

  // Auth middleware
  io.use(async (socket: Socket, next: Function) => {
    try {
      const token =
        (socket.handshake.auth as any)?.token ||
        socket.handshake.headers?.authorization?.split(" ")[1];
      if (!token) {
        next(new Error("Authentication required"));
        return;
      }
      const decoded = jwt.verify(token, process.env.JWT_SECRET || "secret") as {
        id: string;
      };
      const user = await User.findById(decoded.id).select("-password");
      if (!user) {
        next(new Error("User not found"));
        return;
      }
      (socket as any).user = user;
      next();
    } catch {
      next(new Error("Invalid token"));
    }
  });

  const onlineUsers = new Map<string, string>();

  io.on("connection", (socket: Socket) => {
    const user = (socket as any).user;
    console.log(`🔌 ${user.name} connected [${socket.id}]`);

    onlineUsers.set(user._id.toString(), socket.id);
    socket.broadcast.emit("user_online", { userId: user._id });

    socket.on("join_conversation", (conversationId: string) => {
      socket.join(conversationId);
    });

    socket.on("leave_conversation", (conversationId: string) => {
      socket.leave(conversationId);
    });

    socket.on(
      "typing",
      ({
        conversationId,
        isTyping,
      }: {
        conversationId: string;
        isTyping: boolean;
      }) => {
        socket
          .to(conversationId)
          .emit("user_typing", { userId: user._id, isTyping });
      },
    );

    socket.on("track_order", (orderId: string) => {
      socket.join(`order_${orderId}`);
    });

    if (["ADMIN", "SUPER_ADMIN"].includes(user.role)) {
      socket.join("admin_room");
    }
    if (user.role === "SELLER") {
      socket.join(`seller_${user._id}`);
    }

    socket.on("disconnect", () => {
      onlineUsers.delete(user._id.toString());
      socket.broadcast.emit("user_offline", { userId: user._id });
      console.log(`🔌 ${user.name} disconnected`);
    });
  });

  (io as any).emitToUser = (userId: string, event: string, data: any) => {
    const socketId = onlineUsers.get(userId);
    if (socketId) io.to(socketId).emit(event, data);
  };

  console.log("⚡ Socket.io initialized");
  return io;
};

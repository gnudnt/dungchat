"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Socket } from "socket.io-client";
import { getSocket } from "@/utils/socketSingleton";

export interface Message {
  _id?: string;
  content?: string;
  userId: string;
  roomId: string;
  isPinned?: boolean;
  pinnedBy?: string;
  pinnedAt?: string;
  images?: string[];
  fileUrl?: string;
  createdAt?: string;
  readBy?: string[];
  reactions?: { userId: string; type: string }[];
  isRevoked?: boolean;
  replyTo?: {
    messageId: string;
    userId: string;
    content?: string;
    images?: string[];
    fileUrl?: string;
  } | null;
}

export interface ReplyPreview {
  messageId: string;
  userId: string;
  content?: string;
  images?: string[];
  fileUrl?: string;
}

export function useChat(userId?: string | null) {
  // 🔑 CACHE MESSAGE THEO ROOM
  const [messagesByRoom, setMessagesByRoom] = useState<
    Record<string, Message[]>
  >({});

  const [onlineUsers, setOnlineUsers] = useState<string[]>([]);

  const socketRef = useRef<Socket | null>(null);
  const currentRoom = useRef<string>("");

  /* ===============================
   * SOCKET INIT (CHỈ 1 LẦN)
   * =============================== */
  useEffect(() => {
    if (!socketRef.current) {
      socketRef.current = getSocket();
    }
    const socket = socketRef.current;

    socket.on("connect", () => {
      console.log("🔌 Socket connected:", socket.id);
    });

    socket.on("onlineUsers", (users: string[]) => {
      setOnlineUsers(users);
    });

    // 🔹 LOAD MESSAGE KHI JOIN ROOM
    socket.on("loadMessages", (msgs: Message[]) => {
      const roomId = currentRoom.current;
      if (!roomId) return;

      setMessagesByRoom((prev) => ({
        ...prev,
        [roomId]: msgs,
      }));
    });

    // 🔹 RECEIVE MESSAGE REALTIME
    socket.on("receiveMessage", (msg: Message) => {
      setMessagesByRoom((prev) => {
        const roomMsgs = prev[msg.roomId] || [];
        const exists = roomMsgs.some((m) => m._id === msg._id);
        if (exists) return prev;

        return {
          ...prev,
          [msg.roomId]: [...roomMsgs, msg],
        };
      });
    });

    // 🔹 REACTION UPDATE
    socket.on("reactionUpdated", (msg: Message) => {
      setMessagesByRoom((prev) => {
        const roomMsgs = prev[msg.roomId] || [];
        return {
          ...prev,
          [msg.roomId]: roomMsgs.map((m) =>
            m._id === msg._id ? msg : m
          ),
        };
      });
    });

    // 🔹 PIN / UNPIN
    socket.on("messagePinned", ({ messageId, pinnedBy, pinnedAt }) => {
      const roomId = currentRoom.current;
      if (!roomId) return;

      setMessagesByRoom((prev) => ({
        ...prev,
        [roomId]: (prev[roomId] || []).map((m) =>
          m._id === messageId
            ? { ...m, isPinned: true, pinnedBy, pinnedAt }
            : { ...m, isPinned: false }
        ),
      }));
    });

    socket.on("messageUnpinned", ({ messageId }) => {
      const roomId = currentRoom.current;
      if (!roomId) return;

      setMessagesByRoom((prev) => ({
        ...prev,
        [roomId]: (prev[roomId] || []).map((m) =>
          m._id === messageId
            ? { ...m, isPinned: false, pinnedBy: undefined, pinnedAt: undefined }
            : m
        ),
      }));
    });

    // 🔹 SEEN
    socket.on("messagesRead", ({ roomId, userId: reader }) => {
      setMessagesByRoom((prev) => ({
        ...prev,
        [roomId]: (prev[roomId] || []).map((msg) => ({
          ...msg,
          readBy: msg.readBy?.includes(reader)
            ? msg.readBy
            : [...(msg.readBy || []), reader],
        })),
      }));
    });

    return () => {
      socket.off("onlineUsers");
      socket.off("loadMessages");
      socket.off("receiveMessage");
      socket.off("reactionUpdated");
      socket.off("messagePinned");
      socket.off("messageUnpinned");
      socket.off("messagesRead");
    };
  }, []);

  /* ===============================
   * REGISTER USER
   * =============================== */
  useEffect(() => {
    const socket = socketRef.current;
    if (!socket || !userId) return;

    socket.emit("registerUser", userId);

    if (currentRoom.current) {
      socket.emit("joinRoom", currentRoom.current);
    }
  }, [userId]);

  /* ===============================
   * JOIN ROOM (KHÔNG XOÁ MESSAGE)
   * =============================== */
  const joinRoom = useCallback((roomId: string) => {
    const socket = socketRef.current;
    if (!socket || !roomId) return;

    if (currentRoom.current && currentRoom.current !== roomId) {
      socket.emit("leaveRoom", currentRoom.current);
    }

    currentRoom.current = roomId;
    socket.emit("joinRoom", roomId);
  }, []);

  /* ===============================
   * SEND MESSAGE
   * =============================== */
  const sendMessage = useCallback(
    (
      content: string,
      images?: string[],
      fileUrl?: string,
      replyTo?: ReplyPreview | null
    ) => {
      const socket = socketRef.current;
      if (!socket || !currentRoom.current || !userId) return;
      if (!content && !images?.length && !fileUrl) return;

      socket.emit("sendMessage", {
        content,
        images: images || [],
        fileUrl: fileUrl || "",
        userId,
        roomId: currentRoom.current,
        replyTo: replyTo ?? null,
      });

      socket.emit("stopTyping", {
        roomId: currentRoom.current,
        userId,
      });
    },
    [userId]
  );

  /* ===============================
   * REACTION
   * =============================== */
  const sendReaction = useCallback(
    (messageId: string, type: string) => {
      const socket = socketRef.current;
      if (!socket || !userId) return;

      socket.emit("sendReaction", {
        messageId,
        userId,
        type,
      });
    },
    [userId]
  );

  /* ===============================
   * TYPING
   * =============================== */
  const sendTyping = useCallback(
    (roomId: string) => {
      const socket = socketRef.current;
      if (!socket || !userId) return;

      socket.emit("typing", { roomId, userId });
    },
    [userId]
  );

  const sendStopTyping = useCallback(
    (roomId: string) => {
      const socket = socketRef.current;
      if (!socket || !userId) return;

      socket.emit("stopTyping", { roomId, userId });
    },
    [userId]
  );

  /* ===============================
   * UPLOAD FILE
   * =============================== */
  const uploadFile = useCallback(async (file: File): Promise<string> => {
    const ACTIONS_URL = process.env.NEXT_PUBLIC_ACTIONS_URL!;
    const formData = new FormData();
    formData.append("file", file);

    const res = await fetch(`${ACTIONS_URL}/api/upload`, {
      method: "POST",
      body: formData,
    });

    const data = await res.json();
    if (!res.ok || !data?.url) {
      throw new Error(data?.error || "Upload failed");
    }

    return `${ACTIONS_URL}${data.url}`;
  }, []);

  /* ===============================
   * MESSAGE HIỆN TẠI (THEO ROOM)
   * =============================== */
  const messages = currentRoom.current
    ? messagesByRoom[currentRoom.current] || []
    : [];

  return {
    messages,
    onlineUsers,
    joinRoom,
    sendMessage,
    sendReaction,
    uploadFile,
    sendTyping,
    sendStopTyping,
  };
}

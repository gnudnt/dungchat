"use client";

import { useEffect, useState } from "react";
import { Socket } from "socket.io-client";
import { getSocket } from "@/utils/socketSingleton";

export interface Conversation {
  _id?: string;
  roomId: string;
  members: string[];
  lastMessage?: string;
  updatedAt: string;
  unreadCount: number;
  otherUserName?: string;
  otherUserId?: string;
}

export function useConversations(
  currentUser: string,
  activeRoom: string | null
) {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const socket: Socket = getSocket();

  /*  REGISTER USER (SOCKET)  */
  useEffect(() => {
    if (!currentUser) return;
    socket.emit("registerUser", currentUser);
  }, [currentUser, socket]);

  /* LOAD TỪ BACKEND (CHỈ 1 LẦN)*/
  useEffect(() => {
    if (!currentUser) return;

    const ACTIONS_URL = process.env.NEXT_PUBLIC_ACTIONS_URL!;
    let cancelled = false;

    fetch(`${ACTIONS_URL}/api/conversations?userId=${currentUser}`)
      .then((res) => {
        if (!res.ok) throw new Error("API error");
        return res.json();
      })
      .then((data) => {
        if (cancelled) return;

        const mapped: Conversation[] = data.map((c: any) => ({
          ...c,
          unreadCount: c.unreadCount ?? 0,
        }));

        setConversations(
          mapped.sort(
            (a, b) =>
              new Date(b.updatedAt).getTime() -
              new Date(a.updatedAt).getTime()
          )
        );
      })
      .catch((err) => {
        console.error("❌ load conversations failed", err);       
      });

    return () => {
      cancelled = true;
    };
  }, [currentUser]);

  /* REALTIME UPDATE (KHÔNG CREATE) */
  useEffect(() => {
  const handleUpdate = (data: any) => {
    setConversations((prev) => {
      const index = prev.findIndex(c => c.roomId === data.roomId);
      if (index === -1) return prev;

      const target = prev[index];
      const isRealNewMessage =
  data.lastMessage &&
  data.lastMessage !== target.lastMessage;


      const isSendByMe = data.lastSenderId === currentUser;
      const isReceiveFromOther = data.lastSenderId !== currentUser;

      const updatedConversation: Conversation = {
  ...target,
  lastMessage: data.lastMessage ?? target.lastMessage,
  updatedAt: data.updatedAt ?? target.updatedAt,
  unreadCount:
    activeRoom === data.roomId
      ? 0
      : isRealNewMessage
      ? data.unreadCount ?? target.unreadCount
      : target.unreadCount,
};


     if (isRealNewMessage) {
  return [
    updatedConversation,
    ...prev.filter(c => c.roomId !== data.roomId),
  ];
}

      return [
        ...prev.slice(0, index),
        updatedConversation,
        ...prev.slice(index + 1),
      ];
    });
  };

  socket.on("conversationUpdated", handleUpdate);
  return () => socket.off("conversationUpdated", handleUpdate);
}, [activeRoom, currentUser, socket]);


  /* RESET UNREAD KHI MỞ ROOM */
  useEffect(() => {
    if (!activeRoom) return;

    setConversations((prev) =>
      prev.map((c) =>
        c.roomId === activeRoom
          ? { ...c, unreadCount: 0 }
          : c
      )
    );

    socket.emit("markAsRead", {
      roomId: activeRoom,
      userId: currentUser,
    });
  }, [activeRoom, currentUser, socket]);

  return {
    conversations,
    setConversations,
  };
}

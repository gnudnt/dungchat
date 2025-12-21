"use client";

import { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { useChat } from "@/hooks/useChat";
import { useConversations } from "@/hooks/useConversations"; // ✅ ADD
import Sidebar from "./Sidebar";
import ChatWindow from "./ChatWindow";

export default function ChatPageContent() {
  const { user, loading } = useAuth();
  const [activeRoom, setActiveRoom] = useState<string | null>(null);

  const userId = user?.id || null;
  const chat = useChat(userId);
 const { conversations } = useConversations(userId || "", activeRoom);

const activeConversation = conversations.find(
  (c) => c.roomId === activeRoom
);


  if (loading) {
    return (
      <div className="flex h-[calc(100vh-64px)] items-center justify-center bg-[#18191A] text-white">
        Loading...
      </div>
    );
  }

  if (!userId) {
    return (
      <div className="flex h-[calc(100vh-64px)] items-center justify-center bg-[#18191A] text-white">
        Please login to use chat.
      </div>
    );
  }

  return (
    <div className="flex h-[calc(100vh-64px)] min-h-0 bg-[#18191A] text-white">
      <Sidebar
        currentUser={userId}
        onlineUsers={chat.onlineUsers}
        activeRoom={activeRoom}
        conversations={conversations} // ✅ ADD
        onSelectRoom={setActiveRoom}
      />

      <ChatWindow
        roomId={activeRoom}
        userId={userId}
        messages={chat.messages}
        joinRoom={chat.joinRoom}
        sendMessage={chat.sendMessage}
        uploadFile={chat.uploadFile}
        onlineUsers={chat.onlineUsers}
        sendReaction={chat.sendReaction}
        conversation={activeConversation}
      />
    </div>
  );
}

"use client";

import { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { useChat } from "@/hooks/useChat";
import { useConversations } from "@/hooks/useConversations"; 
import Sidebar from "./Sidebar";
import ChatWindow from "./ChatWindow";
import { useEffect } from "react";


export default function ChatPageContent() {
  const { user, loading } = useAuth();
  const [activeRoom, setActiveRoom] = useState<string | null>(null);

  const userId = user?.id || null;
  const chat = useChat(userId);
 const { conversations } = useConversations(userId || "", activeRoom);

const activeConversation = conversations.find(
  (c) => c.roomId === activeRoom
);

useEffect(() => {
  const originalOverflow = document.body.style.overflow;

  // ❌ khóa scroll toàn trang khi ở chat
  document.body.style.overflow = "hidden";

  return () => {
    // ✅ trả lại scroll khi rời chat
    document.body.style.overflow = originalOverflow || "auto";
  };
}, []);


  if (loading) {
    return (
      <div className="flex h-[calc(100vh-64px)] items-center justify-center bg-white text-gray-400">
        Loading...
      </div>
    );
  }

  if (!userId) {
    return (
      <div className="flex h-[calc(100vh-64px)] items-center justify-center bg-white text-gray-400">
        Please login to use chat.
      </div>
    );
  }
  

  return (
  <div
    className="
      fixed
      top-16
      left-0
      right-0
      bottom-0
      flex
      bg-[#18191A]
      text-white
      overflow-hidden
    "
  >
    <Sidebar
      currentUser={userId}
      activeRoom={activeRoom}
      conversations={conversations}
      onSelectRoom={setActiveRoom}
    />

    <ChatWindow
      roomId={activeRoom}
      userId={userId}
      messages={chat.messages}
      joinRoom={chat.joinRoom}
      sendMessage={chat.sendMessage}
      uploadFile={chat.uploadFile}
      sendReaction={chat.sendReaction}
      conversation={activeConversation}
    />
  </div>
);
}

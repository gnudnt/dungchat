"use client";

import { useEffect } from "react";
import ChatContainer from "../ui/ChatContainer";
import type { Message } from "@/hooks/useChat";
import type { Conversation } from "@/hooks/useConversations";


interface ChatWindowProps {
  roomId: string | null;
  userId: string;
  messages: Message[];
  joinRoom: (roomId: string) => void;
  sendMessage: (content: string, images?: string[], fileUrl?: string) => void;
  uploadFile: (file: File) => Promise<string>;
  sendReaction: (messageId: string, type: string) => void;
  conversation?: Conversation; 
}

export default function ChatWindow({
  roomId,
  userId,
  messages,
  joinRoom,
  sendMessage,
  uploadFile,
  sendReaction,
  conversation,
}: ChatWindowProps) {
  useEffect(() => {
    if (!roomId) return;
    joinRoom(roomId);
  }, [roomId, joinRoom]);

  if (!roomId) {
    return (
      <div className="flex flex-1 items-center justify-center bg-white text-gray-400">
        Choose a chat to start.
      </div>
    );
  }

  //const otherUser = roomId.split("_").find((x) => x !== userId) ?? "";

  return (
    <div className="flex-1 bg-[#18191A] text-white">
      <ChatContainer
         userId={userId}
  otherUserId={conversation?.otherUserId || ""}
  otherUserName={conversation?.otherUserName || "Chat"} 
  roomId={roomId}
  messages={messages}
  onSendMessage={sendMessage}
  uploadFile={uploadFile}
  onSendReaction={sendReaction}
      />
    </div>
  );
}

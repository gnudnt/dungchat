"use client";

import { useRef, useState, useEffect } from "react";
import Picker from "@emoji-mart/react";
import data from "@emoji-mart/data";
import { getSocket } from "@/utils/socketSingleton";

/* TYPE FOR REPLY (NEW)*/
export interface ReplyPreview {
  messageId: string;
  userId: string;
  content?: string;
  images?: string[];
  fileUrl?: string;
}

interface ChatInputProps {
  sendMessage: (
    content: string,
    images?: string[],
    fileUrl?: string,
    replyTo?: ReplyPreview | null 
  ) => void;
  uploadFile: (file: File) => Promise<string>;
  roomId?: string;
  replyingMessage?: ReplyPreview | null;
  clearReply?: () => void;
   otherUserId: string;
  otherUserName: string;
  currentUserId: string;
}

export default function ChatInput({
  sendMessage,
  uploadFile,
  roomId,
  replyingMessage,
  clearReply,
  otherUserId,
  otherUserName,
  currentUserId,
}: ChatInputProps) {
  const [message, setMessage] = useState("");
  const [showEmoji, setShowEmoji] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewName, setPreviewName] = useState<string | null>(null);

  const fileRef = useRef<HTMLInputElement>(null);
  const emojiRef = useRef<HTMLDivElement>(null);
  const typingTimeout = useRef<NodeJS.Timeout | null>(null);
  const socket = getSocket();

  /*  EMOJI CLOSE (GIỮ NGUYÊN)*/
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (emojiRef.current && !emojiRef.current.contains(e.target as Node)) {
        setShowEmoji(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // ✅ RESET REPLY KHI ĐỔI ROOM
  useEffect(() => {
    clearReply?.();
  }, [roomId]);

  /* YPING EVENT (GIỮ NGUYÊN)*/
  const emitTyping = () => {
    if (!roomId) return;

    socket.emit("typing", { roomId });

    if (typingTimeout.current) clearTimeout(typingTimeout.current);

    typingTimeout.current = setTimeout(() => {
      socket.emit("stopTyping", { roomId });
    }, 2000);
  };

  /*  SEND MESSAGE (CHỈ THÊM replyTo) */
  const handleSend = () => {
    if (roomId) socket.emit("stopTyping", { roomId });

    if (previewUrl && previewName) {
      const isImage = previewName.match(/\.(jpg|jpeg|png|gif|webp|bmp)$/i);

      sendMessage(
        message.trim(),
        isImage ? [previewUrl] : [],
        isImage ? undefined : previewUrl,
        replyingMessage ?? null // ✅ ADD
      );

      setPreviewUrl(null);
      setPreviewName(null);
      setMessage("");
      clearReply?.(); // ✅ reset reply
      return;
    }

    if (!message.trim() && !previewUrl) return;

    sendMessage(message.trim(), undefined, undefined, replyingMessage ?? null);
    setMessage("");
    clearReply?.();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    emitTyping();

    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  /* UPLOAD FILE (GIỮ NGUYÊN)*/
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;

    const file = e.target.files[0];
    if (!file) return;
    setPreviewName(file.name);

    try {
      const url = await uploadFile(file);
      setPreviewUrl(url);
    } catch (err) {
      console.error("Upload failed:", err);
      alert("Upload failed");
    }

    e.target.value = "";
  };

  return (
<div className="flex flex-col gap-2 p-2 border-t border-gray-200 bg-white relative">
      {/*  REPLY PREVIEW (NEW) */}
      {replyingMessage && (
        <div className="flex items-start justify-between rounded-lg bg-gray-600/40 px-3 py-2 text-sm text-white">
          <div className="flex flex-col gap-1">
            <span className="text-xs text-blue-600 font-semibold">
  Replying to{" "}
  {replyingMessage.userId === currentUserId
    ? "You"
    : replyingMessage.userId === otherUserId
    ? otherUserName
    : "Someone"}
</span>


            {replyingMessage.content && (
              <span className="line-clamp-1 text-gray-200">
                {replyingMessage.content}
              </span>
            )}

            {replyingMessage.images?.length ? (
              <span className="text-xs italic text-gray-300">📷 Image</span>
            ) : replyingMessage.fileUrl ? (
              <span className="text-xs italic text-gray-300">📎 File</span>
            ) : null}
          </div>

          <button
            onClick={clearReply}
            className="ml-2 text-gray-400 hover:text-white"
          >
            ✕
          </button>
        </div>
      )}

      {/*  PREVIEW FILE */}
      {previewUrl && (
        <div className="flex items-center gap-2 px-2">
          {previewName?.match(/\.(jpg|jpeg|png|gif|webp|bmp)$/i) ? (
            <img
              src={previewUrl}
              alt="preview"
              className="max-h-24 rounded-md object-contain"
            />
          ) : (
            <div className="px-3 py-2 rounded-lg border border-gray-300 bg-gray-100 text-xs text-black flex items-center gap-2">
              📎 {previewName}
            </div>
          )}

          <button
            onClick={() => {
              setPreviewUrl(null);
              setPreviewName(null);
            }}
            className="text-xs text-black hover:underline"
          >
            Hủy
          </button>
        </div>
      )}

      {/*  INPUT BAR  */}
      <div className="flex items-center gap-2">
        <button
          onClick={() => setShowEmoji((prev) => !prev)}
className="h-10 w-10 flex items-center justify-center rounded-full hover:bg-gray-200"
        >
          😀
        </button>

        <input
          type="text"
          value={message}
          onChange={(e) => {
            setMessage(e.target.value);
            emitTyping();
          }}
          onKeyDown={handleKeyDown}
          placeholder="Type a message..."
  className="flex-1 px-4 py-2 rounded-full bg-gray-100 text-black outline-none focus:ring-1 focus:border-black"
        />

        <input type="file" ref={fileRef} className="hidden" onChange={handleFileChange} />

        <button
          onClick={() => fileRef.current?.click()}
className="h-10 w-10 flex items-center justify-center rounded-full hover:bg-gray-200"
        >
          📎
        </button>

        <button
          onClick={handleSend}
          className="h-10 w-10 flex items-center justify-center bg-primary text-black rounded-full hover:bg-orange-600"
        >
          ➤
        </button>

        {showEmoji && (
          <div ref={emojiRef} className="absolute bottom-12 left-2 z-50">
            <Picker
              data={data}
              onEmojiSelect={(emoji: any) =>
                setMessage((prev) => prev + emoji.native)
              }
            />
          </div>
        )}
      </div>
    </div>
  );
}

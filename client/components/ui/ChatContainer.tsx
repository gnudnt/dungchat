"use client";

import { useEffect, useRef, useState } from "react";
import ChatInput from "./ChatInput";
import type { Message } from "@/hooks/useChat";
import { getSocket } from "@/utils/socketSingleton";
import MessageSearchPanel from "../chat/MessageSearchPanel";
import { Video, Search } from "lucide-react";
import { useOnlineUsers } from "@/context/PresenceContext";



interface ChatContainerProps {
  userId: string;
  otherUserId: string;
  roomId: string;
  messages: Message[];
  onSendMessage: (content: string, images?: string[], fileUrl?: string) => void;
  uploadFile: (file: File) => Promise<string>;
  onSendReaction: (messageId: string, type: string) => void;
  otherUserName: string;
}

const REACTIONS = ["👍", "❤️", "😂", "😮", "😢", "😡"];

export default function ChatContainer({
  userId,
  otherUserId,
  roomId,
  messages,
  onSendMessage,
  uploadFile,
  onSendReaction,
  otherUserName,
}: ChatContainerProps) {
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const [openReactionFor, setOpenReactionFor] = useState<string | null>(null);
  const [openActionFor, setOpenActionFor] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const editInputRef = useRef<HTMLInputElement | null>(null);
const [replyingMessage, setReplyingMessage] = useState<{
  messageId: string;
  userId: string;
  content?: string;
  images?: string[];
  fileUrl?: string;
} | null>(null);

  // LOCAL EDIT CACHE 
  const [editedCache, setEditedCache] = useState<Record<string, string>>({});

   const messageListRef = useRef<HTMLDivElement | null>(null);
const [showNewMsgBtn, setShowNewMsgBtn] = useState(false);
const [isAtBottom, setIsAtBottom] = useState(true);
const lastMsgIdRef = useRef<string | null>(null);
const [hasUnreadNewMsg, setHasUnreadNewMsg] = useState(false);
const CHATSERVER_URL = process.env.NEXT_PUBLIC_CHATSERVER_URL!;
const searchPanelRef = useRef<HTMLDivElement | null>(null);



const resolveImageUrl = (img: string) => {
  if (!img) return "";

  if (img.startsWith("http://") || img.startsWith("https://")) {
    return img;
  }

  return `${CHATSERVER_URL}${img}`;
};


const [pendingScrollId, setPendingScrollId] = useState<string | null>(null);


  //  DELETE MENU STATE 
  const [openDeleteFor, setOpenDeleteFor] = useState<{
    messageId: string;
    isMine: boolean;
  } | null>(null);

  // HIDDEN MESSAGES (REMOVE FOR ME)
  const [hiddenMessages, setHiddenMessages] = useState<string[]>([]);
  useEffect(() => {
    const key = `hiddenMessages_${userId}_${roomId}`;
    const stored = localStorage.getItem(key);
    if (stored) {
      setHiddenMessages(JSON.parse(stored));
    } else {
      setHiddenMessages([]);
    }
  }, [userId, roomId]);

  //  REVOKED MESSAGES 
  const [revokedMessages, setRevokedMessages] = useState<string[]>([]);

//  SCROLL + HIGHLIGHT REPLY TARGET
const messageRefs = useRef<Record<string, HTMLDivElement | null>>({});
const [highlightMessageId, setHighlightMessageId] = useState<string | null>(null);

  //  TYPING STATE
  const [isTyping, setIsTyping] = useState(false);
  const typingTimeout = useRef<NodeJS.Timeout | null>(null);

  const socket = getSocket();

  const actionMenuRef = useRef<HTMLDivElement | null>(null);

  const [openSearch, setOpenSearch] = useState(false);
const [extraMessages, setExtraMessages] = useState<Message[]>([]);

const API_URL = process.env.NEXT_PUBLIC_API_URL!;

const onlineUsers = useOnlineUsers() ?? [];
const isOtherOnline = onlineUsers.includes(otherUserId);



  const handleRightClick = (e: React.MouseEvent, messageId: string) => {
    e.preventDefault();
    setOpenReactionFor(messageId);
  };

  // scroll khi có tin mới
useEffect(() => {
  if (!messages.length) return;

  const last = messages[messages.length - 1];
  if (!last?._id) return;

  if (lastMsgIdRef.current === last._id) return;
  lastMsgIdRef.current = last._id;

  //  MÌNH GỬI LUÔN SCROLL
  if (last.userId === userId) {
    requestAnimationFrame(() => {
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    });
    setHasUnreadNewMsg(false);
    return;
  }

  if (isAtBottom) {
    requestAnimationFrame(() => {
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    });
  } else {
    setHasUnreadNewMsg(true);
  }
}, [messages, isAtBottom, userId]);

useEffect(() => {
  if (!openSearch) return;

  const handleClickOutside = (e: MouseEvent) => {
    if (
      searchPanelRef.current &&
      !searchPanelRef.current.contains(e.target as Node)
    ) {
      setOpenSearch(false);
    }
  };

  document.addEventListener("mousedown", handleClickOutside);

  return () => {
    document.removeEventListener("mousedown", handleClickOutside);
  };
}, [openSearch]);


   // SCROLL LISTENER
  useEffect(() => {
  const el = messageListRef.current;
  if (!el) return;

  const handleScroll = () => {
    const distanceFromBottom =
      el.scrollHeight - el.scrollTop - el.clientHeight;

    const atBottom = distanceFromBottom < 80;
    setIsAtBottom(atBottom);

    if (atBottom) {
      setHasUnreadNewMsg(false);
    }
  };

  el.addEventListener("scroll", handleScroll);
  return () => el.removeEventListener("scroll", handleScroll);
}, []);


  // Close reaction bar
  useEffect(() => {
    const close = () => setOpenReactionFor(null);
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, []);

const roomMessages = [
  ...extraMessages,
  ...messages.filter((m) => m.roomId === roomId),
].filter(
  (msg, index, self) =>
    index === self.findIndex((m) => m._id === msg._id)
);

  const visibleMessages = roomMessages.filter(
    (m) => !hiddenMessages.includes(m._id!)
  );
  const lastMessage = visibleMessages[visibleMessages.length - 1];

  const isLastMine = lastMessage?.userId === userId;
  const isSeen = isLastMine && lastMessage?.readBy?.includes(otherUserId);
 const pinnedMessage = [...roomMessages]
  .reverse()
  .find(
    (m) =>
      m.isPinned &&
      !m.isRevoked &&
      !revokedMessages.includes(m._id!)
  );


  const pinnedByName =
  pinnedMessage?.pinnedBy === userId
    ? "You"
    : pinnedMessage?.pinnedBy === otherUserId
    ? otherUserName
    : "Someone";


//  PREVIEW TEXT FOR PINNED MESSAGE
const getPinnedPreview = (msg: Message) => {
  if (msg.images && msg.images.length > 0) {
    return "Ảnh";
  }

  if (msg.fileUrl) {
    return "File";
  }

  return msg.content || "Tin nhắn";
};

useEffect(() => {
  if (!pendingScrollId) return;

  if (messageRefs.current[pendingScrollId]) return;

  const fetchMessage = async () => {
    try {
      const res = await fetch(
        `http://localhost:8888/messages/${pendingScrollId}`
      );
      const msg = await res.json();

      if (msg && msg._id && msg.roomId === roomId) {
  setExtraMessages((prev) => [msg, ...prev]);
}

    } catch (e) {
      console.error("Load message failed", e);
    }
  };

  fetchMessage();
}, [pendingScrollId]);


useEffect(() => {
  if (!pendingScrollId) return;

  const raf = requestAnimationFrame(() => {
    const el = messageRefs.current[pendingScrollId];
    if (!el) return;

    el.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });

    setHighlightMessageId(pendingScrollId);

    setTimeout(() => {
      setHighlightMessageId(null);
    }, 1500);

    setPendingScrollId(null);
  });

  return () => cancelAnimationFrame(raf);
}, [pendingScrollId, extraMessages]);




  //  REALTIME SEEN
  useEffect(() => {
    const handler = ({
      roomId: rId,
      userId: reader,
    }: {
      roomId: string;
      userId: string;
    }) => {
      if (rId !== roomId) return;

      roomMessages.forEach((m) => {
        if (!m.readBy) m.readBy = [];
        if (!m.readBy.includes(reader)) {
          m.readBy.push(reader);
        }
      });
    };

    socket.on("messagesRead", handler);
    return () => socket.off("messagesRead", handler);
  }, [messages, roomId]); 
  

  //  REALTIME REVOKE MESSAGE 
  useEffect(() => {
    const handler = ({ messageId }: { messageId: string }) => {
      setRevokedMessages((prev) =>
        prev.includes(messageId) ? prev : [...prev, messageId]
      );
    };

    socket.on("messageRevoked", handler);
    return () => socket.off("messageRevoked", handler);
  }, []);



  //  HỦY EDIT
useEffect(() => {
  if (!editingId) return;

  const handleClickOutside = (e: MouseEvent) => {
    if (
      editInputRef.current &&
      !editInputRef.current.contains(e.target as Node)
    ) {
      setEditingId(null);
    }
  };

  document.addEventListener("mousedown", handleClickOutside);

  return () => {
    document.removeEventListener("mousedown", handleClickOutside);
  };
}, [editingId]);


 // REALTIME EDIT MESSAGE 
useEffect(() => {
  const handler = (payload: any) => {
    // Case 1: server emit { messageId, content }
    const messageId: string | undefined = payload?.messageId || payload?._id;
    const content: string | undefined = payload?.content;

    if (!messageId || typeof content !== "string") return;

    setEditedCache((prev) => ({ ...prev, [messageId]: content }));

    if (editingId === messageId) {
      setEditingId(null);
    }
  };

  socket.on("messageEdited", handler);
  return () => socket.off("messageEdited", handler);
}, [socket, editingId]);

  useEffect(() => {
    setEditedCache({});
    setEditingId(null);
    setEditText("");
  }, [roomId]);

  //  CLOSE ACTION MENU
useEffect(() => {
  if (!openActionFor) return;

  const handleClickOutside = (e: MouseEvent) => {
    if (
      actionMenuRef.current &&
      !actionMenuRef.current.contains(e.target as Node)
    ) {
      setOpenActionFor(null);
    }
  };

  document.addEventListener("mousedown", handleClickOutside);

  return () => {
    document.removeEventListener("mousedown", handleClickOutside);
  };
}, [openActionFor]);

//  AUTO SCROLL KHI ĐỔI ROOM
useEffect(() => {
  lastMsgIdRef.current = null;
  setHasUnreadNewMsg(false);

  requestAnimationFrame(() => {
    bottomRef.current?.scrollIntoView({ behavior: "auto" });
  });
}, [roomId]);



  //  REALTIME TYPING
  useEffect(() => {
    const handleTyping = ({
      roomId: r,
      userId: typingUser,
    }: {
      roomId: string;
      userId: string;
    }) => {
      if (r !== roomId) return;
      if (typingUser !== otherUserId) return;

      setIsTyping(true);

      if (typingTimeout.current) clearTimeout(typingTimeout.current);
      typingTimeout.current = setTimeout(() => setIsTyping(false), 1800);
    };

    const handleStopTyping = ({
      roomId: r,
      userId: typingUser,
    }: {
      roomId: string;
      userId: string;
    }) => {
      if (r !== roomId) return;
      if (typingUser !== otherUserId) return;

      setIsTyping(false);
    };

    socket.on("typing", handleTyping);
    socket.on("stopTyping", handleStopTyping);

    return () => {
      socket.off("typing", handleTyping);
      socket.off("stopTyping", handleStopTyping);
    };
  }, [roomId, otherUserId]);

  return (
    <div className="flex h-full flex-col">
      {/* HEADER */}
<div className="flex items-center justify-between border-b border-gray-200 bg-white px-4 py-3 relative">
  {/*  AVATAR  */}
  <div className="flex items-center gap-3">
<div className="relative h-12 w-12 rounded-full bg-primary flex items-center justify-center text-black font-bold">
      {otherUserName?.[0]?.toUpperCase()}
      {isOtherOnline && (
        <span className="absolute -right-0.5 -bottom-0.5 h-3 w-3 rounded-full bg-green-500 border-2 border-[#242526]" />
      )}
    </div>

    <div className="flex flex-col">
<h3 className="text-lg font-bold text-black">
  {otherUserName}
</h3>



      {isTyping ? (
        <span className="text-xs text-blue-400">Entering...</span>
      ) : (
        <div className="flex items-center gap-1">
          {isOtherOnline ? (
            <>
              <span className="inline-block h-2 w-2 rounded-full bg-green-500" />
              <span className="text-xs text-green-400">Online</span>
            </>
          ) : (
            <>
              <span className="inline-block h-2 w-2 rounded-full bg-gray-400" />
              <span className="text-xs text-gray-400">Offline</span>
            </>
          )}
        </div>
      )}
    </div>
  </div>

{/* ACTION ICONS */}
<div className="flex items-center gap-2">
  {/* 📹 VIDEO CALL */}
  <button
  type="button"
  className="
    flex h-10 w-10 items-center justify-center
    rounded-full
    text-primary
    hover:bg-gray-200
    transition
  "
  title="Video call"
  onClick={() => {
    socket.emit("startVideoCall", {
      roomId,
      from: userId,
      to: otherUserId,
    });
  }}
>
  <Video size={20} strokeWidth={2} />
</button>

  {/* SEARCH */}
  <button
  type="button"
  className="
    flex h-10 w-10 items-center justify-center
    rounded-full
    text-primary
    hover:bg-gray-200
    transition
  "
  title="Search in chat"
  onClick={() => setOpenSearch((prev) => !prev)}
>
  <Search size={20} strokeWidth={2} />
</button>

</div>
</div>



      {/*  PINNED MESSAGE BAR */}
{pinnedMessage && (
<div className="
  flex items-center justify-between
  bg-gray-100
  px-4 py-2
  text-sm
  text-black
  border-b border-gray-200
">
    <div className="flex items-center gap-2 truncate font-semibold ">
      📌
      <span className="truncate">
        {getPinnedPreview(pinnedMessage)}
      </span>

    <span className="text-xs text-gray-500">  
  – {pinnedByName} pinned
</span>
    </div>

    <button
      className="text-xs text-gray-600 hover:text-black hover:font-semibold"
      onClick={() => {
        if (!pinnedMessage._id) return;

        const el = messageRefs.current[pinnedMessage._id];
        el?.scrollIntoView({ behavior: "smooth", block: "center" });
        setHighlightMessageId(pinnedMessage._id);
        setTimeout(() => setHighlightMessageId(null), 1500);
      }}
    >
      View
    </button>
  </div>
)}

{openSearch && (
  <div ref={searchPanelRef}>
    <MessageSearchPanel
      roomId={roomId}
      hiddenMessageIds={hiddenMessages} 
      onSelect={(messageId) => {
        setPendingScrollId(messageId);
        setOpenSearch(false);
      }}
    />
  </div>
)}


      {/* MESSAGE LIST */}
      <div
  ref={messageListRef}
  className="flex-1 space-y-4 overflow-y-auto bg-white p-4 text-black"
>

        {roomMessages
          .filter((msg) => !hiddenMessages.includes(msg._id!))
          .map((msg, idx, arr) => {
            const isMe = msg.userId === userId;
            const nextMsg = arr[idx + 1];

            //  RELOAD REVOKE
            const isRevoked = !!msg.isRevoked || revokedMessages.includes(msg._id!);

            const showAvatar =
              !isMe && (!nextMsg || nextMsg.userId !== msg.userId);

            const avatarSrc = `/avatars/${msg.userId}.png`;
            const reactions = msg.reactions ?? [];

            // content hiển thị 
            const displayContent =
              (msg._id && editedCache[msg._id]) ? editedCache[msg._id] : msg.content;

            // edited
            const showEditedTag = !!(msg.isEdited || (msg._id && editedCache[msg._id]));

            return (
              <div
  key={msg._id ?? idx}
  ref={(el) => {
    if (msg._id) {
      messageRefs.current[msg._id] = el;
    }
  }}
  className={`flex gap-2 ${isMe ? "justify-end" : "justify-start"}`}

>

                {!isMe ? (
                  showAvatar ? (
                    <div className="h-6 w-6 rounded-full bg-primary flex items-center justify-center text-black text-xs font-bold self-end mb-1">
  {otherUserName?.[0]?.toUpperCase()}
</div>

                  ) : (
                    <div className="h-6 w-6" />
                  )
                ) : (
                  <div className="h-6 w-6" />
                )}

                <div className="relative flex max-w-[70%] flex-col group">
  {/* ⋯ ACTION MENU BUTTON */}
<button
  className={`
    absolute top-1/2 -translate-y-1/2
    ${isMe ? "-left-10" : "-right-10"}
    text-gray-400
    opacity-0
    group-hover:opacity-100
    transition
    hover:text-white
  `}
  onClick={(e) => {
    e.stopPropagation();
    setOpenActionFor(openActionFor === msg._id ? null : msg._id!);
  }}
>
  ⋯
</button>

{/* ACTION MENU */}
{openActionFor === msg._id && (
  <div
    ref={actionMenuRef}
    className={`
      absolute z-50
      ${isMe ? "-left-36" : "left-full ml-2"}
      top-1/2 -translate-y-1/2
      w-36
      rounded-lg
      bg-gray-200
      shadow-lg
      border border-gray-300
      text-sm
      rounded-lg
      overflow-hidden
    `}
  >
  {/*  REVOKED  */}
    {!isRevoked && (
      <>
        {/* ↩️ REPLY */}
        <button
          className="w-full px-3 py-2 text-left hover:bg-gray-300"
          onClick={() => {
            setReplyingMessage({
              messageId: msg._id!,
              userId: msg.userId,
              content: msg.content,
              images: msg.images,
              fileUrl: msg.fileUrl,
            });
            setOpenActionFor(null);
          }}
        >
          ↩️ Reply
        </button>

        {/*  PIN / UNPIN */}
        <button
          className="w-full px-3 py-2 text-left hover:bg-gray-300"
          onClick={() => {
            if (!msg._id) return;
            if (msg.isPinned) {
              socket.emit("unpinMessage", { messageId: msg._id });
            } else {
              socket.emit("pinMessage", { messageId: msg._id });
            }
            setOpenActionFor(null);
          }}
        >
          {msg.isPinned ? "📌 Unpin" : "📌 Pin"}
        </button>

        {/*  EDIT  */}
        {isMe && msg.content && (
          <button
            className="w-full px-3 py-2 text-left hover:bg-gray-300"
            onClick={() => {
              setEditingId(msg._id!);
              setEditText(displayContent || "");
              setOpenActionFor(null);
            }}
          >
            ✏️ Edit
          </button>
        )}

        {/*  REPORT  */}
        {!isMe && (
          <button
            className="w-full px-3 py-2 text-left text-red-600 hover:bg-gray-300"
            onClick={() => {
              socket.emit("reportMessage", {
                messageId: msg._id,
                reportedUserId: msg.userId,
                roomId,
              });
              setOpenActionFor(null);
            }}
          >
            🚨 Report
          </button>
        )}
      </>
    )}

    {/* RECALL */}
    <button
      className="w-full px-3 py-2 text-left text-black hover:bg-gray-300"
      onClick={() => {
        setOpenDeleteFor({
          messageId: msg._id!,
          isMine: isMe,
        });
        setOpenActionFor(null);
      }}
    >
      🗑️ Recall
    </button>
  </div>
)}

                  {/* MESSAGE CONTENT OR REVOKED */}
                 {isRevoked ? (
  <div
    className={`rounded-2xl px-4 py-2 text-sm italic ${
      isMe
        ? "rounded-br-none bg-gray-600/40 text-gray-500"
        : "rounded-bl-none bg-gray-600/40 text-gray-500"
    }`}
  >
    Message has been recalled
  </div>
) : (
  msg.content && (
    <>
      {/*  REPLY PREVIEW  */}
     {msg.replyTo && (() => {
  const targetId = msg.replyTo.messageId;
  const isTargetRevoked = revokedMessages.includes(targetId);

  return (
    <div
      className={`
        mb-1 rounded-lg px-3 py-2 text-xs
        ${isTargetRevoked
          ? "bg-gray-300 text-gray-500 cursor-not-allowed"
          : isMe
          ? "bg-gray-600/40 cursor-pointer hover:opacity-80"
          : "bg-gray-600/40 cursor-pointer hover:opacity-80"}
        border-l-4 ${isTargetRevoked ? "border-gray-400" : "border-blue-400"}
      `}
      onClick={() => {
        if (isTargetRevoked) return;

        const el = messageRefs.current[targetId];
        if (!el) return;

        el.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });

        setHighlightMessageId(targetId);
        setTimeout(() => setHighlightMessageId(null), 1500);
      }}
    >
     <div className="font-semibold mb-0.5">
  ↩️{" "}
  {msg.replyTo.userId === userId ? (
  <span className="text-blue-600">You</span>
) : msg.replyTo.userId === otherUserId ? (
  <span className="text-blue-600">{otherUserName}</span>
) : null}
</div>


      {isTargetRevoked ? (
        <div className="italic text-gray-500">
          Message has been recalled
        </div>
      ) : (
        <>
          {msg.replyTo.content && (
            <div className="line-clamp-2 text-gray-200">
              {msg.replyTo.content}
            </div>
          )}

          {msg.replyTo.images?.length ? (
            <div className="italic text-gray-300">📷 Image</div>
          ) : msg.replyTo.fileUrl ? (
            <div className="italic text-gray-300">📎 File</div>
          ) : null}
        </>
      )}
    </div>
  );
})()}


   {/* 💬 MESSAGE BUBBLE — CHỈ HIGHLIGHT KHI LÀ TEXT */}
<div
  className={`
    rounded-2xl px-4 py-2 shadow transition-all duration-300
    ${
      isMe
  ? "rounded-br-none bg-primary text-black"
  : "rounded-bl-none bg-gray-100 text-black border border-gray-200"

    }
    ${
      msg._id === highlightMessageId &&
      (!msg.images || msg.images.length === 0) &&
      !msg.fileUrl
        ? "ring-2 ring-blue-400 animate-pulse"
        : ""
    }
  `}
  onContextMenu={(e) => {
    e.preventDefault();
    if (!msg._id) return;
    setOpenReactionFor(msg._id);
  }}
>

        {editingId === msg._id ? (
          <input
            value={editText}
             ref={editInputRef} 
            autoFocus
            onChange={(e) => setEditText(e.target.value)}
            onKeyDown={(e) => {
              if (!msg._id) return;

              if (e.key === "Enter") {
                const trimmed = editText.trim();
                if (!trimmed) {
                  setEditingId(null);
                  return;
                }

                socket.emit("editMessage", {
                  messageId: msg._id,
                  content: trimmed,
                });

                setEditingId(null);
              }

              if (e.key === "Escape") {
                setEditingId(null);
              }
            }}
            className="rounded-lg px-3 py-2 text-black w-full"
          />
        ) : (
          <>
  {msg.isPinned && (
    <span className="mr-1 inline-flex items-center text-yellow-400">
      📌
    </span>
  )}

  <span>{displayContent}</span>

  {showEditedTag && (
    <span className="ml-1 text-[10px] italic text-gray-300">
      (edited)
    </span>
  )}
</>

        )}
      </div>
    </>
  )
)}

                  {!revokedMessages.includes(msg._id!) &&
  msg.images &&
  msg.images.length > 0 && (
    <div className="mt-2 space-y-2">
      {msg.images.map((img, k) => (
        <div
          key={k}
          className={`
            relative inline-block rounded-xl
            transition-all duration-300
            ${
              msg._id === highlightMessageId
                ? "ring-2 ring-blue-400 animate-pulse"
                : ""
            }
          `}
        >
          {/* 📌 PIN ICON OVER IMAGE */}
          {msg.isPinned && (
            <span className="absolute top-2 right-2 z-10 text-yellow-400 text-lg drop-shadow">
              📌
            </span>
          )}

          <img
            src={resolveImageUrl(img)}
            className="max-h-[300px] max-w-[260px] cursor-pointer rounded-xl shadow"
            onClick={() => window.open(resolveImageUrl(img), "_blank")}
            onContextMenu={(e) => handleRightClick(e, msg._id!)}
          />
        </div>
      ))}
    </div>
  )}


                  {!revokedMessages.includes(msg._id!) &&
  msg.fileUrl &&
  (!msg.images || msg.images.length === 0) && (
    <div
      className={`
        relative inline-block mt-2 rounded-lg
        transition-all duration-300
        ${
          msg._id === highlightMessageId
            ? "ring-2 ring-blue-400 animate-pulse"
            : ""
        }
      `}
    >
      {/* 📌 PIN ICON OVER FILE */}
      {msg.isPinned && (
        <span className="absolute -top-2 -right-2 z-10 text-yellow-400 text-lg drop-shadow">
          📌
        </span>
      )}

      <a
        href={msg.fileUrl}
        target="_blank"
        className={`
          block rounded-lg px-3 py-2 text-sm shadow
          ${isMe ? "bg-primary text-black" : "bg-gray-200 text-black"}
        `}
        onContextMenu={(e) => {
          e.preventDefault();
          if (!msg._id) return;
          setOpenReactionFor(msg._id);
        }}
      >
        📎 {msg.fileUrl.split("/").pop()}
      </a>
    </div>
  )}



                  {openReactionFor === msg._id && (
                    <div
                      className={`absolute -top-8 ${
                        isMe ? "right-0" : "left-0"
                      } flex gap-2 rounded-full bg-[#3A3B3C] px-3 py-1 shadow-lg`}
                      onClick={(e) => e.stopPropagation()}
                    >
                      {REACTIONS.map((r) => (
                        <span
                          key={r}
                          className="cursor-pointer text-xl hover:scale-125 transition"
                          onClick={() => {
                            if (!msg._id) return;
                            onSendReaction(msg._id, r);
                            setOpenReactionFor(null);
                          }}
                        >
                          {r}
                        </span>
                      ))}
                    </div>
                  )}

                  {!revokedMessages.includes(msg._id!) && reactions.length > 0 && (
                    <div
                      className={`mt-1 flex gap-1 ${
                        isMe ? "justify-end" : "justify-start"
                      }`}
                    >
                      {reactions.map((r, i) => (
                        <span
                          key={r.userId + "_" + r.type + "_" + i}
                          className="inline-flex h-6 min-w-[24px] items-center justify-center rounded-full bg-[#3A3B3C] text-sm"
                        >
                          {r.type}
                        </span>
                      ))}
                    </div>
                  )}

                  <p className="mt-1 text-[10px] text-gray-500">
                    {msg.createdAt ? new Date(msg.createdAt).toLocaleTimeString() : ""}
                  </p>
                </div>
              </div>
            );
          })}

        {/* SEEN STATUS */}
        {isLastMine && (
          <div className="pr-2 text-right text-xs text-gray-400 flex items-center justify-end gap-1">
            {isSeen ? (
              <>
                <div className="h-4 w-4 rounded-full bg-primary flex items-center justify-center text-black text-[10px] font-bold">
  {otherUserName?.[0]?.toUpperCase()}
</div>

                <span>Seen</span>
              </>
            ) : (
              <span>Sent</span>
            )}
          </div>
        )}

        {/* TYPING BUBBLE */}
        {isTyping && (
          <div className="flex items-end gap-2 mb-2">
           <div className="h-6 w-6 rounded-full bg-primary flex items-center justify-center text-black text-xs font-bold mb-1">
  {otherUserName?.[0]?.toUpperCase()}
</div>

            <div className="bg-[#3A3B3C] px-4 py-2 rounded-2xl rounded-bl-none flex gap-1">
              <span className="w-2 h-2 bg-gray-300 rounded-full animate-bounce" />
              <span className="w-2 h-2 bg-gray-300 rounded-full animate-bounce delay-150" />
              <span className="w-2 h-2 bg-gray-300 rounded-full animate-bounce delay-300" />
            </div>
          </div>
        )}

        {hasUnreadNewMsg && (
  <div className="sticky bottom-4 flex justify-center z-40">
    <button
      className="flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm text-white shadow-lg"
      onClick={() => {
        bottomRef.current?.scrollIntoView({ behavior: "smooth" });
        setHasUnreadNewMsg(false);
      }}
    >
      ⬇️ New messages
    </button>
  </div>
)}



        <div ref={bottomRef} />
      </div>

      {/* DELETE MENU (UI ONLY) */}
      {openDeleteFor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="w-80 rounded-xl bg-[#242526] p-4 shadow-xl">
            <h3 className="mb-3 text-center text-sm font-semibold text-white">
              Recall message?
            </h3>

            <button
              className="w-full rounded-lg px-4 py-2 text-left text-sm text-white hover:bg-[#3A3B3C]"
              onClick={() => {
                const key = `hiddenMessages_${userId}_${roomId}`;

                setHiddenMessages((prev) => {
                  const updated = [...prev, openDeleteFor.messageId];
                  localStorage.setItem(key, JSON.stringify(updated));
                  return updated;
                });
                setOpenDeleteFor(null);
              }}
            >
              Remove for you
            </button>

            {openDeleteFor.isMine && (
              <button
                className="mt-2 w-full rounded-lg px-4 py-2 text-left text-sm text-red-400 hover:bg-[#3A3B3C]"
                onClick={() => {
                  socket.emit("revokeMessage", {
                    messageId: openDeleteFor.messageId,
                  });
                  setOpenDeleteFor(null);
                }}
              >
                Recall for everyone
              </button>
            )}

            <button
              className="mt-3 w-full rounded-lg px-4 py-2 text-sm text-gray-400 hover:bg-[#3A3B3C]"
              onClick={() => setOpenDeleteFor(null)}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      <ChatInput
  sendMessage={onSendMessage}
  uploadFile={uploadFile}
  roomId={roomId}
  replyingMessage={replyingMessage}
  clearReply={() => setReplyingMessage(null)}
  otherUserId={otherUserId}          
  otherUserName={otherUserName}      
  currentUserId={userId}  
/>
    </div>
  );
}
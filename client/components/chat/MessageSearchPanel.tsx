"use client";

import { useEffect, useState } from "react";

interface MessageSearchPanelProps {
  roomId: string;
  onSelect: (messageId: string) => void;
}

export default function MessageSearchPanel({
  roomId,
  onSelect,
}: MessageSearchPanelProps) {
  const [keyword, setKeyword] = useState("");
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!keyword.trim()) {
      setResults([]);
      return;
    }

    const fetchData = async () => {
      setLoading(true);
      try {
const API_URL = process.env.NEXT_PUBLIC_ACTIONS_URL;

if (!API_URL) {
  console.error("NEXT_PUBLIC_API_URL is undefined");
  setResults([]);
  setLoading(false);
  return;
}

const res = await fetch(
  `${API_URL}/messages/search?roomId=${roomId}&keyword=${encodeURIComponent(
    keyword.trim()
  )}`
);

if (!res.ok) {
  const text = await res.text();
  console.error("Search API error:", res.status, text);
  setResults([]);
  setLoading(false);
  return;
}

const data = await res.json();
setResults(Array.isArray(data) ? data : []);

      } catch (e) {
        console.error("Search error:", e);
        setResults([]);
      } finally {
        setLoading(false);
      }
    };

    const t = setTimeout(fetchData, 400); 
    return () => clearTimeout(t);
  }, [keyword, roomId]);

  return (
    <div className="absolute right-4 top-16 z-50 w-80 rounded-xl bg-[#242526] shadow-xl border border-gray-700">
      <div className="p-3 border-b border-gray-700">
        <input
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          placeholder="Search in chat..."
          className="w-full rounded-lg bg-[#3A3B3C] px-3 py-2 text-sm text-white outline-none"
        />
      </div>

      <div className="max-h-80 overflow-y-auto">
        {loading && (
          <div className="px-3 py-2 text-sm text-gray-400">
            Searching...
          </div>
        )}

        {!loading && results.length === 0 && keyword && (
          <div className="px-3 py-2 text-sm text-gray-500">
            No results found
          </div>
        )}

        {results.map((msg) => (
          <div
            key={msg._id}
            className="cursor-pointer px-3 py-2 hover:bg-[#3A3B3C] text-sm text-white"
            onClick={() => onSelect(msg._id)}
          >
            <div className="line-clamp-2">{msg.content || "📎 File / Image"}</div>
            <div className="text-xs text-gray-400">
              {new Date(msg.createdAt).toLocaleTimeString()}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

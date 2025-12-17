"use client";
import { useState } from "react";
import { useVideoSocket } from "@/hooks/useVideoSocket"; 

export default function CallPage() {
  const [idToCall, setIdToCall] = useState("");
  
  const { 
    myId, 
    callUser, 
    answerCall, 
    incomingCall, 
    callAccepted,
    busyNotification // <--- LẤY BIẾN NÀY RA
  } = useVideoSocket();

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50 p-4 relative">
      
      {/* --- PHẦN HIỂN THỊ THÔNG BÁO BẬN (TOAST) --- */}
      {busyNotification && (
        <div className="fixed top-10 right-5 z-50 animate-bounce">
           <div className="bg-red-500 text-white px-6 py-4 rounded-xl shadow-2xl flex items-center gap-3 border-l-4 border-red-800">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <div>
                <h4 className="font-bold text-lg">Không thể kết nối!</h4>
                <p className="text-sm opacity-90">{busyNotification}</p>
              </div>
           </div>
        </div>
      )}

      {/* TIÊU ĐỀ */}
      <h1 className="text-3xl font-bold text-blue-600 mb-8">GỌI ĐIỆN</h1>

      {/* ID CỦA TÔI */}
      <div className="bg-white p-6 rounded-xl shadow-md mb-6 text-center">
        <p className="text-gray-500 mb-2">ID Của Bạn:</p>
        <code className="bg-gray-200 px-4 py-2 rounded text-lg font-bold select-all">
             {myId}
        </code>
      </div>

      {/* FORM GỌI */}
      <div className="flex gap-2 mb-8">
          <input 
            type="text" 
            placeholder="Nhập ID người cần gọi..." 
            value={idToCall}
            onChange={(e) => setIdToCall(e.target.value)}
            className="px-4 py-3 border rounded-lg w-64 outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button 
            onClick={() => callUser(idToCall)}
            className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-6 rounded-lg transition shadow-lg"
          >
            GỌI VIDEO
          </button>
      </div>

      {/* POPUP CUỘC GỌI ĐẾN */}
      {incomingCall && !callAccepted && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white p-8 rounded-2xl shadow-2xl text-center">
            <h2 className="text-2xl font-bold text-gray-800 mb-2">📞 Cuộc gọi đến!</h2>
            <p className="text-gray-500 mb-6">Từ ID: {incomingCall.from}</p>
            <button onClick={answerCall} className="bg-green-500 text-white font-bold py-3 px-8 rounded-full shadow-lg hover:scale-105 transition">
              NGHE MÁY
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
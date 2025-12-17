import { useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { useRouter } from 'next/navigation';

const SOCKET_SERVER_URL = "http://167.172.67.111:8888";

export const useVideoSocket = () => {
  const router = useRouter();

  const [myId, setMyId] = useState("");
  const [incomingCall, setIncomingCall] = useState<any>(null);
  const [callAccepted, setCallAccepted] = useState(false);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [busyNotification, setBusyNotification] = useState<string | null>(null);

  const socketRef = useRef<Socket | null>(null);
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const peerConnectionRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);

  const isInitiated = useRef(false);
  const iceCandidatesQueue = useRef<RTCIceCandidateInit[]>([]);

  useEffect(() => {
    if (!socketRef.current) {
      socketRef.current = io(SOCKET_SERVER_URL);
    }
    const socket = socketRef.current;

    socket.on("connect", () => setMyId(socket.id || ""));
    socket.on("incoming-call", (data) => setIncomingCall(data));
    socket.on("call-accepted", (data) => {
       setCallAccepted(true);
       router.push(`/room/room-${socket.id}`);
    });

    socket.on("call-busy", () => {
        setBusyNotification("⚠️ Người dùng này đang bận!");
        setTimeout(() => setBusyNotification(null), 4000);
    });

    return () => {
      socket.off("connect");
      socket.off("incoming-call");
      socket.off("call-accepted");
      socket.off("call-busy"); 
    };
  }, [router]);

  useEffect(() => {
    if (remoteVideoRef.current && remoteStream) {
        remoteVideoRef.current.srcObject = remoteStream;
    }
  }, [remoteStream]);

  const joinRoomAndInitWebRTC = async (roomId: string) => {
      if (isInitiated.current) return;
      isInitiated.current = true;
      const socket = socketRef.current;
      if (!socket) return;
      try {
          const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
          localStreamRef.current = stream;
          if (localVideoRef.current) localVideoRef.current.srcObject = stream;
          
          const DOMAIN = "167.172.67.111"; 
          const pc = new RTCPeerConnection({
              iceServers: [
                  { urls: "stun:stun.l.google.com:19302" },
                  { urls: [`turn:${DOMAIN}:3478?transport=udp`, `turn:${DOMAIN}:3478?transport=tcp`], username: 'admin', credential: 'admin123' }
              ]
          });
          peerConnectionRef.current = pc;
          stream.getTracks().forEach(track => pc.addTrack(track, stream));
          pc.ontrack = (event) => setRemoteStream(event.streams[0]);
          pc.onicecandidate = (event) => { if (event.candidate) socket.emit("ice-candidate", { candidate: event.candidate, roomId }); };
          
          socket.off("user-connected"); socket.off("offer"); socket.off("answer"); socket.off("ice-candidate");
          
          socket.on("ice-candidate", async (data) => {
              const candidate = new RTCIceCandidate(data.candidate);
              if (pc.remoteDescription) { try { await pc.addIceCandidate(candidate); } catch(e) {} } 
              else { iceCandidatesQueue.current.push(data.candidate); }
          });
          socket.on("user-connected", async () => {
              const offer = await pc.createOffer();
              await pc.setLocalDescription(offer);
              socket.emit("offer", { offer, roomId });
          });
          socket.on("offer", async (data) => {
              if (pc.signalingState !== "stable") return;
              await pc.setRemoteDescription(new RTCSessionDescription(data.offer));
              while (iceCandidatesQueue.current.length > 0) {
                  const c = iceCandidatesQueue.current.shift();
                  if(c) await pc.addIceCandidate(new RTCIceCandidate(c));
              }
              const answer = await pc.createAnswer();
              await pc.setLocalDescription(answer);
              socket.emit("answer", { answer, roomId });
          });
          socket.on("answer", async (data) => {
              const desc = new RTCSessionDescription(data.answer);
              if (pc.signalingState === "have-local-offer") {
                  await pc.setRemoteDescription(desc);
                  while (iceCandidatesQueue.current.length > 0) {
                      const c = iceCandidatesQueue.current.shift();
                      if(c) await pc.addIceCandidate(new RTCIceCandidate(c));
                  }
              }
          });
          socket.emit("join-room", roomId);
      } catch (e) { socket.emit("join-room", roomId); }
  };

  // --- LOGIC SHARE SCREEN (ĐÃ KHÔI PHỤC) ---
  const shareScreen = async () => {
    try {
      // Nếu đang share thì tắt đi
      if (isScreenSharing) {
        stopSharingScreen();
        return;
      }

      // 1. Lấy luồng màn hình
      // @ts-ignore
      const screenStream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
      const screenTrack = screenStream.getVideoTracks()[0];

      // 2. Thay thế track camera bằng track màn hình trong PeerConnection
      if (peerConnectionRef.current) {
        const sender = peerConnectionRef.current.getSenders().find((s) => s.track?.kind === 'video');
        if (sender) {
            sender.replaceTrack(screenTrack);
        }
      }

      // 3. Hiển thị màn hình lên video local
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = screenStream;
      }
      setIsScreenSharing(true);

      // 4. Xử lý khi người dùng bấm nút "Stop sharing" của trình duyệt
      screenTrack.onended = () => {
        stopSharingScreen();
      };

    } catch (error) {
      console.error("Lỗi hoặc hủy share:", error);
    }
  };

  // --- LOGIC TẮT SHARE SCREEN ---
  const stopSharingScreen = () => {
    setIsScreenSharing(false);
    
    // Lấy lại track camera từ stream gốc đã lưu
    if (localStreamRef.current) {
      const videoTrack = localStreamRef.current.getVideoTracks()[0];
      
      // Thay thế track màn hình bằng track camera
      if (peerConnectionRef.current) {
        const sender = peerConnectionRef.current.getSenders().find((s) => s.track?.kind === 'video');
        if (sender) sender.replaceTrack(videoTrack);
      }

      // Hiển thị lại camera lên video local
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = localStreamRef.current;
      }
    }
  };

  const leaveRoom = () => {
    if (localStreamRef.current) localStreamRef.current.getTracks().forEach((track) => track.stop());
    if (peerConnectionRef.current) peerConnectionRef.current.close();
    if (socketRef.current) socketRef.current.disconnect();
    
    localStreamRef.current = null;
    peerConnectionRef.current = null;
    setIncomingCall(null);
    setCallAccepted(false);
    setIsScreenSharing(false);
    setRemoteStream(null);
    isInitiated.current = false;
    router.push('/');
  };

  const callUser = (id: string) => socketRef.current?.emit("call-user", { userToCall: id, fromId: myId });
  const answerCall = () => {
    setCallAccepted(true);
    socketRef.current?.emit("answer-call", { to: incomingCall.from });
    const roomId = incomingCall.roomIdToJoin;
    setIncomingCall(null);
    router.push(`/room/${roomId}`);
  };

  const toggleMic = () => {
    if (localStreamRef.current) {
      const t = localStreamRef.current.getAudioTracks()[0];
      if(t) t.enabled = !t.enabled;
    }
  };
  const toggleCam = () => {
    if (localStreamRef.current) {
        const t = localStreamRef.current.getVideoTracks()[0];
        if(t) t.enabled = !t.enabled;
    }
  };

  return {
    myId,
    localVideoRef,
    remoteVideoRef,
    remoteStream,
    callUser,
    answerCall,
    incomingCall,
    callAccepted,
    joinRoomAndInitWebRTC,
    leaveRoom,
    toggleMic,
    toggleCam,
    shareScreen, // <--- Đã có logic đầy đủ
    isScreenSharing,
    busyNotification
  };
};
import React, { useState, useEffect, useRef, useContext } from "react";
import { useSocket } from "../../context/SocketContext";
import { AuthContext } from "../../context/AuthContext";
import { getProjectMessages, sendChatMessage } from "../../services/dashboardService";
import { 
  Send, 
  UserCircle2, 
  Camera, 
  CheckCheck, 
  Circle, 
  Users, 
  X,
  Clock,
  Sparkles,
  Info
} from "lucide-react";
import Input from "../../components/ui/Input.jsx";

const ROLE_STYLES = {
  admin: "bg-rose-500/10 text-rose-500 border border-rose-500/20",
  engineer: "bg-sky-500/10 text-sky-500 border border-sky-500/20",
  contractor: "bg-emerald-500/10 text-emerald-500 border border-emerald-500/20",
  supplier: "bg-purple-500/10 text-purple-500 border border-purple-500/20",
  client: "bg-indigo-500/10 text-indigo-500 border border-indigo-500/20",
};

const getRoleBadge = (role = "") => {
  const r = role.toLowerCase();
  return ROLE_STYLES[r] ?? "bg-foreground/5 text-foreground-muted border border-border";
};

const ProjectChat = ({ projectId }) => {
  const { user } = useContext(AuthContext);
  const socket = useSocket();
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const scrollRef = useRef();

  // Camera capture states
  const [showCamera, setShowCamera] = useState(false);
  const [cameraStream, setCameraStream] = useState(null);
  const [capturedImage, setCapturedImage] = useState(null);
  const videoRef = useRef(null);

  useEffect(() => {
    const fetchMessages = async () => {
      try {
        const token = localStorage.getItem("token");
        const res = await getProjectMessages(token, projectId);
        if (res.success) setMessages(res.data);
      } catch (err) {
        console.error("Failed to load chat:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchMessages();
  }, [projectId]);

  useEffect(() => {
    if (!socket) return;

    socket.emit("join_project", projectId);

    const handleNewMessage = (msg) => {
      if (msg.projectId === projectId) {
        setMessages((prev) => {
          // Strict deduplication render check to prevent duplicate items from socket vs HTTP
          if (prev.some((m) => m._id === msg._id)) {
            return prev;
          }
          return [...prev, msg];
        });
      }
    };

    socket.on("new_message", handleNewMessage);

    return () => {
      socket.off("new_message", handleNewMessage);
    };
  }, [socket, projectId]);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Stop camera helper
  const stopCamera = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach((track) => track.stop());
      setCameraStream(null);
    }
    setShowCamera(false);
  };

  // Clean up camera stream on unmount
  useEffect(() => {
    return () => {
      if (cameraStream) {
        cameraStream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [cameraStream]);

  // Start media stream
  const startCamera = async () => {
    try {
      if (cameraStream) {
        stopCamera();
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
        audio: false,
      });
      setCameraStream(stream);
      setShowCamera(true);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      console.warn("Environment camera failed, falling back to any video input...", err);
      try {
        const streamFallback = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: false,
        });
        setCameraStream(streamFallback);
        setShowCamera(true);
        if (videoRef.current) {
          videoRef.current.srcObject = streamFallback;
        }
      } catch (e) {
        alert("Camera permission is required to capture photos directly.");
      }
    }
  };

  // Capture snapshot from stream
  const capturePhoto = () => {
    if (!videoRef.current) return;
    const canvas = document.createElement("canvas");
    canvas.width = videoRef.current.videoWidth || 640;
    canvas.height = videoRef.current.videoHeight || 480;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL("image/jpeg", 0.75); // Compressed JPEG representation
      setCapturedImage(dataUrl);
      stopCamera();
    }
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (isSending) return; // Strict lock to prevent double socket emits or double API calls
    if (!newMessage.trim() && !capturedImage) return;

    setIsSending(true);

    // Create optimistic temporary message
    const tempId = `temp-${Date.now()}`;
    const optimisticMessage = {
      _id: tempId,
      projectId,
      text: newMessage.trim() || "📷 Photo Attachment",
      attachments: capturedImage ? [capturedImage] : [],
      sender: { _id: user?._id, name: user?.name, role: user?.role },
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimisticMessage]);

    try {
      const token = localStorage.getItem("token");
      const payload = {
        text: newMessage.trim() || "📷 Photo Attachment",
        attachments: capturedImage ? [capturedImage] : [],
      };

      const res = await sendChatMessage(token, projectId, payload);
      if (res.success && res.data) {
        // Replace temporary message with server response
        setMessages((prev) =>
          prev.map((msg) => (msg._id === tempId ? res.data : msg))
        );
        setNewMessage("");
        setCapturedImage(null);
      } else {
        // Remove temp if failed
        setMessages((prev) => prev.filter((msg) => msg._id !== tempId));
      }
    } catch (err) {
      console.error("Failed to send message:", err);
      // Remove optimistic message on error
      setMessages((prev) => prev.filter((msg) => msg._id !== tempId));
    } finally {
      setIsSending(false);
    }
  };

  if (loading) return (
    <div className="h-[500px] flex flex-col items-center justify-center text-foreground-muted gap-3 animate-pulse">
      <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      <span className="text-xs font-black uppercase tracking-widest">Loading Coordination Stream...</span>
    </div>
  );

  return (
    <div className="flex flex-col h-[550px] bg-card border border-border rounded-2xl overflow-hidden shadow-2xs relative">
      
      {/* Messenger Header */}
      <div className="px-5 py-4 border-b border-border bg-foreground/[0.01] flex items-center justify-between shrink-0 select-none">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center border border-primary/15">
              <Users size={16} />
            </div>
            <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-500 rounded-full border-2 border-card animate-pulse" />
          </div>
          <div>
            <h3 className="text-xs font-bold text-foreground">Project Coordination Room</h3>
            <p className="text-[10px] text-foreground-muted font-semibold flex items-center gap-1 mt-0.5">
              <Circle size={6} className="text-emerald-500 fill-emerald-500 shrink-0" />
              <span>Stakeholders Active · {messages.length} updates logged</span>
            </p>
          </div>
        </div>
      </div>

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-foreground/[0.005]">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-8 select-none">
            <div className="w-12 h-12 rounded-xl bg-foreground/5 flex items-center justify-center text-xl mb-3 shadow-2xs border border-border text-foreground-muted">
              💬
            </div>
            <p className="text-xs font-bold text-foreground uppercase tracking-wider">No coordination yet</p>
            <p className="text-[10px] text-foreground-muted mt-1 max-w-[200px] font-semibold">Coordinate structure milestones with project stakeholders.</p>
          </div>
        ) : (
          messages.map((msg, i) => {
            const isMe = msg.sender?._id === user?._id || msg.sender === user?._id;
            const senderRole = msg.sender?.role || "Member";
            const senderName = msg.sender?.name || "System Account";
            
            return (
              <div
                key={msg._id || i}
                className={`flex items-end gap-2.5 animate-in fade-in duration-300 ${
                  isMe ? "flex-row-reverse" : "flex-row"
                }`}
              >
                {/* Avatar */}
                <div className="w-7 h-7 rounded-lg bg-foreground/5 text-foreground-muted flex items-center justify-center shrink-0 border border-border shadow-2xs select-none">
                  <UserCircle2 size={14} />
                </div>

                {/* Bubble Container */}
                <div className={`flex flex-col max-w-[75%] ${isMe ? "items-end" : "items-start"}`}>
                  
                  {/* Sender Name & Role */}
                  <div className="flex items-center gap-1.5 mb-1 px-1 select-none">
                    <span className="text-[9px] font-bold text-foreground/80 uppercase">{senderName}</span>
                    <span className={`text-[8px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-full ${getRoleBadge(senderRole)}`}>
                      {senderRole}
                    </span>
                  </div>

                  {/* Speech Bubble */}
                  <div
                    className={`px-4 py-2.5 rounded-2xl text-xs font-semibold leading-relaxed overflow-hidden shadow-2xs ${
                      isMe
                        ? "bg-primary text-white rounded-br-none"
                        : "bg-card text-foreground rounded-bl-none border border-border"
                    }`}
                  >
                    {/* Render Image Attachment */}
                    {msg.attachments && msg.attachments.length > 0 && (
                      <div className="mb-2 rounded-lg overflow-hidden border border-border/40 bg-black max-w-[200px] select-none">
                        <img
                          src={msg.attachments[0]}
                          alt="Captured site asset"
                          className="w-full h-auto object-cover max-h-[160px]"
                        />
                      </div>
                    )}
                    {msg.text !== "📷 Photo Attachment" && <span>{msg.text}</span>}
                  </div>

                  {/* Status Indicator Row */}
                  <div className="flex items-center gap-1 mt-1 px-1 opacity-70 select-none font-mono">
                    <span className="text-[8px] font-semibold text-foreground-muted">
                      {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                    {isMe && (
                      <CheckCheck size={10} className="text-primary" />
                    )}
                  </div>

                </div>
              </div>
            );
          })
        )}
        <div ref={scrollRef} />
      </div>

      {/* Camera Stream Overlay */}
      {showCamera && (
        <div className="absolute inset-0 bg-black/95 z-20 flex flex-col justify-between p-4 animate-in fade-in duration-300">
          <div className="flex justify-between items-center text-white shrink-0 select-none">
            <span className="text-[10px] font-bold uppercase tracking-wider">Live Viewport Stream</span>
            <button onClick={stopCamera} className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/20 transition-all">
              <X size={13} />
            </button>
          </div>
          <div className="flex-1 min-h-0 my-3 flex items-center justify-center rounded-xl overflow-hidden bg-black/50 border border-white/10 relative">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              className="w-full h-full object-cover"
            />
          </div>
          <div className="flex justify-center py-2 shrink-0 select-none">
            <button
              type="button"
              onClick={capturePhoto}
              className="w-14 h-14 rounded-full border-4 border-white bg-red-500 hover:scale-103 active:scale-97 transition-all shadow-lg flex items-center justify-center"
              title="Snap photo"
            >
              <div className="w-10 h-10 rounded-full border border-black/10 bg-white" />
            </button>
          </div>
        </div>
      )}

      {/* Captured Image Preview Bar */}
      {capturedImage && (
        <div className="px-4 py-2 border-t border-border bg-emerald-500/5 flex items-center justify-between animate-in slide-in-from-bottom-2 duration-300 shrink-0 select-none">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg overflow-hidden border border-emerald-500/20 bg-black relative group shrink-0 shadow-2xs">
              <img src={capturedImage} alt="Preview snapshot" className="w-full h-full object-cover" />
            </div>
            <div>
              <span className="text-[9px] font-bold uppercase tracking-wider text-emerald-600 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Image attachment ready
              </span>
              <p className="text-[8px] text-foreground-muted font-semibold mt-0.5">Asset will upload upon message release</p>
            </div>
          </div>
          <button
            onClick={() => setCapturedImage(null)}
            className="w-7 h-7 rounded-lg border border-border bg-card hover:bg-foreground/5 text-foreground-muted hover:text-rose-500 flex items-center justify-center transition-all active:scale-95 shadow-2xs"
            title="Discard image"
          >
            <X size={10} />
          </button>
        </div>
      )}

      {/* Messenger Input Area */}
      <form onSubmit={handleSend} className="p-4 border-t border-border bg-foreground/[0.01] shrink-0">
        <div className="flex items-center gap-2.5">
          {/* Camera Capture Action */}
          <button
            type="button"
            onClick={startCamera}
            disabled={isSending}
            className={`w-10 h-10 rounded-xl border flex items-center justify-center transition-all active:scale-95 shrink-0 shadow-2xs ${
              showCamera 
                ? "bg-red-500/10 border-red-500/20 text-red-500" 
                : "border-border bg-card text-foreground-muted hover:text-primary"
            }`}
            title="Snap site photostream"
          >
            <Camera size={14} />
          </button>

          {/* Chat text field */}
          <div className="relative flex-1">
            <input
              type="text"
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              placeholder={isSending ? "Publishing coordination updates..." : "Broadcast coordinates to stakeholders..."}
              disabled={isSending}
              className="w-full bg-card border border-border rounded-xl px-4 py-2.5 pr-10 text-xs font-semibold text-foreground focus:outline-none focus:border-primary placeholder-foreground-muted/40 transition-colors shadow-2xs disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={isSending || (!newMessage.trim() && !capturedImage)}
              className="absolute right-2 top-1.5 w-7 h-7 bg-primary text-white rounded-lg flex items-center justify-center shadow-md shadow-primary/10 hover:opacity-95 transition-all disabled:opacity-30 disabled:shadow-none"
            >
              {isSending ? (
                <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <Send size={11} />
              )}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};

export default ProjectChat;

import React, { useState, useEffect, useRef, useContext } from "react";
import { useSocket } from "../../context/SocketContext";
import { AuthContext } from "../../context/AuthContext";
import { getProjectMessages, sendChatMessage } from "../../services/dashboardService";
import { FaPaperPlane, FaUserCircle, FaClock } from "react-icons/fa";

const ProjectChat = ({ projectId }) => {
  const { user } = useContext(AuthContext);
  const socket = useSocket();
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const scrollRef = useRef();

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
        setMessages((prev) => [...prev, msg]);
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

  const handleSend = async (e) => {
    e.preventDefault();
    if (!newMessage.trim()) return;

    try {
      const token = localStorage.getItem("token");
      const res = await sendChatMessage(token, projectId, { text: newMessage });
      if (res.success) {
        setNewMessage("");
      }
    } catch (err) {
      console.error("Failed to send message:", err);
    }
  };

  if (loading) return <div className="h-64 flex items-center justify-center text-foreground-muted">Loading collaboration portal...</div>;

  return (
    <div className="flex flex-col h-[600px] bg-card border border-border rounded-2xl overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-border bg-foreground/[0.02] flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
            <FaClock size={14} />
          </div>
          <div>
            <h3 className="text-sm font-black uppercase tracking-widest text-foreground">Project Collaboration</h3>
            <p className="text-[10px] text-foreground-muted font-bold">Real-time stakeholder communication</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span className="text-[10px] text-emerald-500 font-black uppercase tracking-tighter">Live</span>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-center p-8">
            <div className="w-16 h-16 rounded-full bg-foreground/[0.03] flex items-center justify-center text-foreground-muted/30 mb-4 text-3xl">
              💬
            </div>
            <p className="text-sm font-bold text-foreground">No coordination yet</p>
            <p className="text-xs text-foreground-muted">Start the conversation with your stakeholders below.</p>
          </div>
        )}
        {messages.map((msg, i) => {
          const isMe = msg.sender?._id === user?._id || msg.sender === user?._id;
          return (
            <div
              key={msg._id || i}
              className={`flex items-start gap-3 animate-in fade-in slide-in-from-bottom-2 duration-300 fill-mode-both ${isMe ? "flex-row-reverse" : ""}`}
            >
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                isMe ? "bg-primary text-foreground" : "bg-foreground/10 text-foreground-muted"
              }`}>
                <FaUserCircle size={18} />
              </div>
              <div className={`max-w-[80%] ${isMe ? "items-end" : "items-start"} flex flex-col`}>
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-[10px] font-black tracking-tight text-foreground uppercase">{msg.sender?.name || "Unknown"}</span>
                  <span className="text-[9px] font-bold text-foreground-muted px-1.5 py-0.5 bg-foreground/[0.03] rounded lowercase">{msg.sender?.role}</span>
                </div>
                <div className={`px-4 py-2 rounded-2xl text-sm font-medium ${
                  isMe ? "bg-primary text-foreground rounded-tr-none" : "bg-foreground/[0.05] text-foreground rounded-tl-none border border-border/50"
                }`}>
                  {msg.text}
                </div>
                <span className="text-[9px] text-foreground-muted font-bold mt-1 opacity-60">
                  {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            </div>
          );
        })}
        <div ref={scrollRef} />
      </div>

      {/* Input */}
      <form onSubmit={handleSend} className="p-4 border-t border-border bg-foreground/[0.02]">
        <div className="relative">
          <input
            type="text"
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder="Type your coordination message..."
            className="w-full bg-background border border-border rounded-xl px-4 py-3 pr-12 text-sm font-medium focus:outline-none focus:border-primary transition-all"
          />
          <button
            type="submit"
            disabled={!newMessage.trim()}
            className="absolute right-2 top-2 w-8 h-8 bg-primary text-foreground rounded-lg flex items-center justify-center shadow-lg shadow-primary/20 hover:opacity-90 transition-all disabled:opacity-30 disabled:shadow-none"
          >
            <FaPaperPlane size={12} />
          </button>
        </div>
      </form>
    </div>
  );
};

export default ProjectChat;

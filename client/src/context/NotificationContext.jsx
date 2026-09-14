import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from "react";
import { AuthContext } from "./AuthContext";
import { useSocket } from "./SocketContext";
import { useToast } from "./ToastContext";
import {
  getNotifications,
  markNotificationsRead,
  markNotificationRead,
  clearAllNotifications,
  getUserInvitations,
  getPurchaseRequests,
} from "../services/dashboardService";

const NotificationContext = createContext();

export const useNotifications = () => useContext(NotificationContext);

let chimeCtx = null;

const playChime = () => {
  try {
    if (!navigator.onLine) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!chimeCtx) chimeCtx = new AudioCtx();
    const audioCtx = chimeCtx;
    
    // Glassy Double Ping Sound
    const now = audioCtx.currentTime;
    
    // Ping 1 (Warm frequency transition)
    const osc1 = audioCtx.createOscillator();
    const gain1 = audioCtx.createGain();
    osc1.type = "sine";
    osc1.frequency.setValueAtTime(880, now); // A5
    osc1.frequency.exponentialRampToValueAtTime(1100, now + 0.08);
    gain1.gain.setValueAtTime(0.08, now);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    osc1.connect(gain1);
    gain1.connect(audioCtx.destination);
    
    // Ping 2 (Higher crystal note)
    const osc2 = audioCtx.createOscillator();
    const gain2 = audioCtx.createGain();
    osc2.type = "sine";
    osc2.frequency.setValueAtTime(1320, now + 0.08); // E6
    osc2.frequency.exponentialRampToValueAtTime(1650, now + 0.16);
    gain2.gain.setValueAtTime(0.12, now + 0.08);
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    osc2.connect(gain2);
    gain2.connect(audioCtx.destination);
    
    osc1.start(now);
    osc1.stop(now + 0.3);
    
    osc2.start(now + 0.08);
    osc2.stop(now + 0.4);
  } catch (e) {
    console.warn("Audio Context chime played but blocked or unsupported:", e.message);
  }
};

export const NotificationProvider = ({ children }) => {
  const { user } = useContext(AuthContext);
  const socket = useSocket();
  const { addToast } = useToast();

  const mountedRef = useRef(true);

  const [loading, setLoading] = useState(false);
  const [generalNotifications, setGeneralNotifications] = useState([]);
  const [invitations, setInvitations] = useState([]);
  const [purchaseRequests, setPurchaseRequests] = useState([]);
  
  const [unreadGenCount, setUnreadGenCount] = useState(0);
  const [unreadInvCount, setUnreadInvCount] = useState(0);
  const [unreadPurchCount, setUnreadPurchCount] = useState(0);
  const [totalUnread, setTotalUnread] = useState(0);

  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);

  // Fetch all categories of notifications in parallel
  const fetchAllNotifications = useCallback(async (silent = false) => {

    if (!silent) setLoading(true);

    try {
      const token = localStorage.getItem("token");
      if (!token) return;
      const [genRes, invitesRes, purchaseRes] = await Promise.allSettled([
        getNotifications(token),
        getUserInvitations(token),
        ["supplier", "admin", "engineer", "contractor", "client"].includes(user?.activeMode || user?.role)
          ? getPurchaseRequests(token)
          : Promise.resolve({ success: true, data: [] })
      ]);

      const safe = (fn) => { if (mountedRef.current) fn(); };

      // General notifications list
      let genList = [];
      if (genRes.status === "fulfilled" && genRes.value?.success) {
        genList = genRes.value.data || [];
      } else if (genRes.status === "fulfilled" && Array.isArray(genRes.value)) {
        genList = genRes.value;
      }

      // Invitations list
      let inviteList = [];
      if (invitesRes.status === "fulfilled" && invitesRes.value?.success) {
        inviteList = invitesRes.value.data || invitesRes.value.invitations || [];
      } else if (invitesRes.status === "fulfilled" && Array.isArray(invitesRes.value)) {
        inviteList = invitesRes.value;
      }

      // Determine accepted project IDs from invitations (if not admin)
      const acceptedProjectIds = new Set(
        (inviteList || []).filter(inv => inv.status === 'Accepted')
          .map(inv => {
            if (inv.projectId) {
              return (inv.projectId._id || inv.projectId).toString();
            }
            return null;
          })
          .filter(id => id)
      );

      // Filter general notifications based on accepted projects unless admin
      let filteredGenList = genList;
      if (user?.role !== 'admin') {
        filteredGenList = genList.filter(n => {
          const pid = n.projectId ? (n.projectId._id || n.projectId) : null;
          if (!pid) return true; // keep notifications without project association
          return acceptedProjectIds.has(pid.toString());
        });
      }
      const dedupedGen = [...new Map(filteredGenList.map(n => [n._id, n])).values()]
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      safe(() => setGeneralNotifications(dedupedGen));

      // Purchase requests (receipts) filtering similar to notifications
      let purchaseList = [];
      if (purchaseRes.status === "fulfilled" && purchaseRes.value?.success) {
        purchaseList = purchaseRes.value.data || [];
        if (user?.role !== 'admin') {
          purchaseList = purchaseList.filter(p => {
            const pid = p.projectId ? (p.projectId._id || p.projectId) : null;
            if (!pid) return true;
            return acceptedProjectIds.has(pid.toString());
          });
        }
      } else if (purchaseRes.status === "fulfilled" && Array.isArray(purchaseRes.value)) {
        purchaseList = purchaseRes.value;
      }
      const dedupedPurchases = [...new Map(purchaseList.map(r => [r._id, r])).values()]
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      safe(() => setPurchaseRequests(dedupedPurchases));

      // Set invitations (already deduped & sorted)
      const dedupedInvites = [...new Map(inviteList.map(i => [i._id, i])).values()]
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      safe(() => setInvitations(dedupedInvites));

    } catch (err) {
      console.error("❌ Failed to sync notifications:", err);
    } finally {
      if (!silent) setLoading(false);
    }
  }, [user]);

  // Recalculate unread counts whenever collections change
  useEffect(() => {
    const unreadGen = generalNotifications.filter(n => !n.read).length;
    const unreadInv = invitations.filter(i => i.status === "Pending" && !i.isRead).length;
    const unreadPurch = purchaseRequests.filter(r => r.status === "Pending" && !r.isRead).length;

    setUnreadGenCount(unreadGen);
    setUnreadInvCount(unreadInv);
    setUnreadPurchCount(unreadPurch);
    setTotalUnread(unreadGen + unreadInv + unreadPurch);
  }, [generalNotifications, invitations, purchaseRequests]);

  // Handle Mark All as Read (Optimistic Update)
  const markAllRead = useCallback(async () => {
    // Optimistic Update
    setGeneralNotifications(prev => prev.map(n => ({ ...n, read: true })));
    setInvitations(prev => prev.map(i => ({ ...i, isRead: true })));
    setPurchaseRequests(prev => prev.map(r => ({ ...r, isRead: true })));

    try {
      const token = localStorage.getItem("token");
      await markNotificationsRead(token);
      
      // Dispatch events for any legacy components listening
      window.dispatchEvent(new Event("notificationUpdated"));
      window.dispatchEvent(new Event("invitationStatusChanged"));
    } catch (err) {
      console.error("❌ Failed to mark all notifications read:", err);
      // Rollback on failure
      fetchAllNotifications(true);
    }
  }, [fetchAllNotifications]);

  // Mark Single general notification read (Optimistic Update)
  const markSingleAsRead = useCallback(async (notifId) => {
    setGeneralNotifications(prev => 
      prev.map(n => n._id === notifId ? { ...n, read: true } : n)
    );

    try {
      const token = localStorage.getItem("token");
      await markNotificationRead(token, notifId, true);
      window.dispatchEvent(new Event("notificationUpdated"));
    } catch (err) {
      console.error("❌ Failed to mark notification read:", err);
      fetchAllNotifications(true);
    }
  }, [fetchAllNotifications]);

  // Clear all notifications completely
  const clearAll = useCallback(async () => {
    setGeneralNotifications([]);
    
    try {
      const token = localStorage.getItem("token");
      await clearAllNotifications(token);
      window.dispatchEvent(new Event("notificationUpdated"));
    } catch (err) {
      console.error("❌ Failed to clear notifications:", err);
      fetchAllNotifications(true);
    }
  }, [fetchAllNotifications]);

  // Effect: Fetch data initially when user logs in
  useEffect(() => {
    if (user) {
      fetchAllNotifications();
    } else {
      setGeneralNotifications([]);
      setInvitations([]);
      setPurchaseRequests([]);
    }
  }, [user, fetchAllNotifications]);

  // Effect: Real-time Socket Event Listener with Actionable Toasts & Sound Ping
  useEffect(() => {
    if (!socket || !user) return;

    // Join room on connection/reconnection
    socket.emit("join", { userId: user._id, role: user.role });

    const handleRealtimeNotification = (data) => {
      // 1. Duplicate prevention
      setGeneralNotifications(prev => {
        if (prev.some(n => n._id === data._id)) return prev;
        return [data, ...prev].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      });

      // 2. Play beautiful micro-chime
      playChime();

      // 3. Display premium interactive Toast Alert
      addToast(
        data.body, 
        data.type === "error" ? "error" : data.type === "success" ? "success" : "info",
        5000,
        {
          title: data.title,
          actionLabel: data.projectId ? "View Project" : null,
          actionUrl: data.projectId ? `/dashboard/projects/${data.projectId._id || data.projectId}` : null
        }
      );

      // Dispatch dynamic page-level state refresh events
      window.dispatchEvent(new Event("notificationUpdated"));
    };

    socket.on("notification", handleRealtimeNotification);

    // Sync on reconnect
    const handleReconnect = () => {
      console.log("⚡ Socket reconnected! Syncing offline activities...");
      socket.emit("join", { userId: user._id, role: user.role });
      fetchAllNotifications(true);
    };
    socket.on("connect", handleReconnect);

    return () => {
      socket.off("notification", handleRealtimeNotification);
      socket.off("connect", handleReconnect);
    };
  }, [socket, user, addToast, fetchAllNotifications]);

  // Effect: Offline / Online Browser Sync Handler
  useEffect(() => {
    const handleOnlineSync = () => {
      console.log("🌐 Connection restored! Syncing notification feed...");
      fetchAllNotifications(true);
    };
    window.addEventListener("online", handleOnlineSync);
    return () => window.removeEventListener("online", handleOnlineSync);
  }, [fetchAllNotifications]);

  return (
    <NotificationContext.Provider
      value={{
        loading,
        generalNotifications,
        invitations,
        purchaseRequests,
        unreadGenCount,
        unreadInvCount,
        unreadPurchCount,
        totalUnread,
        fetchAllNotifications,
        markAllRead,
        markSingleAsRead,
        clearAll
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
};

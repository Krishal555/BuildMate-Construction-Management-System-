// src/hooks/useProjectCollaborators.js

import { useState, useEffect, useRef } from "react";
import {
  fetchProjectCollaborators,
  inviteCollaborator,
  removeCollaborator,
  searchUsers,
} from "../services/collaborationService.js";
import { useSocket } from "../context/SocketContext.jsx";

/**
 * Custom hook to manage project collaborators.
 * Provides fetching, searching (hybrid role+text), inviting and removing.
 * Includes console logs for debugging and uses Socket.io for real‑time updates.
 */
export const useProjectCollaborators = (projectId) => {
  const [collaborators, setCollaborators] = useState([]);
  const [pendingInvites, setPendingInvites] = useState([]);
  const [searchResults, setSearchResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchLoading, setSearchLoading] = useState(false);

  const socket = useSocket();

  // ---------------------------------------------------------------
  // Fetch collaborators (including pending invitations)
  // ---------------------------------------------------------------
  useEffect(() => {
    if (!projectId) return;
    const fetch = async () => {
      console.log(`[CollabHook] Fetch start for project ${projectId}`);
      setLoading(true);
      try {
        const data = await fetchProjectCollaborators(projectId);
        const collab = data?.collaborators || [];
        const pending = data?.pendingInvitations || [];
        setCollaborators(collab);
        setPendingInvites(pending);
        console.log(`[CollabHook] Fetched ${collab.length} collaborators, ${pending.length} pending`);
      } catch (e) {
        console.error(`[CollabHook] Fetch error`, e);
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, [projectId]);

  // ---------------------------------------------------------------
  // Real‑time socket updates
  // ---------------------------------------------------------------
  useEffect(() => {
    if (!socket) return;
    const handler = (payload) => {
      console.log(`[CollabHook] Socket update received`, payload);
      // Simple strategy: re‑fetch lists on any update
      fetchProjectCollaborators(projectId)
        .then((data) => {
          setCollaborators(data?.collaborators || []);
          setPendingInvites(data?.pendingInvitations || []);
        })
        .catch((e) => console.error(`[CollabHook] Socket refresh error`, e));
    };
    socket.on("collaboration:update", handler);
    return () => {
      socket.off("collaboration:update", handler);
    };
  }, [socket, projectId]);

  // ---------------------------------------------------------------
  // Invite collaborator (role can be engineer, contractor, client)
  // ---------------------------------------------------------------
  const invite = async (userId, role) => {
    console.log(`[CollabHook] Invite start: user=${userId}, role=${role}`);
    try {
      const res = await inviteCollaborator(projectId, userId, role);
      console.log(`[CollabHook] Invite success`, res);
      // Optimistically add to pending list
      setPendingInvites((prev) => [...prev, { _id: userId, role }]);
    } catch (e) {
      console.error(`[CollabHook] Invite error`, e);
    }
  };

  // ---------------------------------------------------------------
  // Remove collaborator
  // ---------------------------------------------------------------
  const remove = async (userId) => {
    console.log(`[CollabHook] Remove start: user=${userId}`);
    try {
      const res = await removeCollaborator(projectId, userId);
      console.log(`[CollabHook] Remove success`, res);
      setCollaborators((prev) => prev.filter((c) => c._id !== userId));
    } catch (e) {
      console.error(`[CollabHook] Remove error`, e);
    }
  };

  // ---------------------------------------------------------------
  // Hybrid search (role filter + free‑text) with 300 ms debounce
  // ---------------------------------------------------------------
  const searchTimeout = useRef(null);

  useEffect(() => {
    return () => {
      if (searchTimeout.current) clearTimeout(searchTimeout.current);
    };
  }, []);

  const search = (query, role) => {
    if (searchTimeout.current) clearTimeout(searchTimeout.current);
    setSearchLoading(true);
    searchTimeout.current = setTimeout(async () => {
      console.log(`[CollabHook] Search start: query="${query}", role=${role || "any"}`);
      try {
        const results = await searchUsers(query, role);
        setSearchResults(results || []);
        console.log(`[CollabHook] Search returned ${results?.length || 0} users`);
      } catch (e) {
        console.error(`[CollabHook] Search error`, e);
        setSearchResults([]);
      } finally {
        setSearchLoading(false);
      }
    }, 300);
  };

  return {
    collaborators,
    pendingInvites,
    searchResults,
    loading,
    searchLoading,
    invite,
    remove,
    search,
  };
};

// src/components/projects/CollaboratorSearch.jsx

import { useState, useRef, useEffect } from "react";
import { FaSearch, FaUserPlus } from "react-icons/fa";
import { useProjectCollaborators } from "../../hooks/useProjectCollaborators";

/**
 * Search component to find users and invite them as collaborators.
 * Supports role‑based filtering and free‑text search with 300 ms debounce.
 */
export default function CollaboratorSearch({ projectId }) {
  const { search, searchResults, searchLoading, invite } = useProjectCollaborators(projectId);

  const [query, setQuery] = useState("");
  const [role, setRole] = useState(""); // empty means any role
  const timerRef = useRef(null);

  const handleChange = (e) => {
    const val = e.target.value;
    setQuery(val);
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => search(val, role), 300);
  };

  const handleRoleChange = (e) => {
    const r = e.target.value;
    setRole(r);
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => search(query, r), 300);
  };

  useEffect(() => {
    return () => clearTimeout(timerRef.current);
  }, []);

  const handleInvite = (userId) => {
    // Default role fallback if not selected – assume "engineer"
    const selectedRole = role || "engineer";
    invite(userId, selectedRole);
  };

  return (
    <div className="space-y-4 pt-4">
      <div className="flex gap-2 items-center">
        <input
          type="text"
          placeholder="Search users…"
          value={query}
          onChange={handleChange}
          className="flex-1 px-4 py-2 bg-card border border-border/60 rounded-xl focus:outline-none focus:border-primary transition-colors"
        />
        <select
          value={role}
          onChange={handleRoleChange}
          className="px-3 py-2 bg-card border border-border/60 rounded-xl focus:outline-none focus:border-primary transition-colors"
        >
          <option value="">All Roles</option>
          <option value="engineer">Engineer</option>
          <option value="contractor">Contractor</option>
          <option value="client">Client</option>
        </select>
        <FaSearch className="text-foreground-muted" />
      </div>

      {searchLoading && (
        <p className="text-sm text-foreground-muted">Searching…</p>
      )}

      <div className="grid grid-cols-1 gap-2 max-h-64 overflow-y-auto">
        {searchResults.map((u) => (
          <div
            key={u._id}
            className="flex items-center justify-between p-2 bg-card border border-border/30 rounded-xl hover:bg-foreground/5 transition-colors"
          >
            <div className="flex-1 min-w-0">
              <p className="font-medium truncate">{u.name}</p>
              <p className="text-xs text-foreground-muted">{u.email}</p>
              <p className="text-xs text-foreground-muted capitalize">{u.type || "User"}</p>
            </div>
            <button
              onClick={() => handleInvite(u._id)}
              className="ml-2 flex items-center gap-1 px-3 py-1.5 bg-emerald-500/10 text-emerald-600 border border-emerald-500/30 rounded-md hover:bg-emerald-500/20 transition-colors"
            >
              <FaUserPlus size={12} /> Invite
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

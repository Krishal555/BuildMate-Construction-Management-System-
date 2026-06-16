// src/components/projects/CollaboratorCard.jsx

import { FaUserTimes, FaUserCheck } from "react-icons/fa";

/**
 * Card component representing a collaborator.
 * Supports pending invitation indication and removal action.
 */
export default function CollaboratorCard({ collaborator, onRemove }) {
  const { _id, name, email, role, status = "accepted" } = collaborator;

  const handleRemove = () => {
    console.log(`[CollabCard] Remove clicked for ${_id}`);
    if (onRemove) onRemove(_id);
  };

  return (
    <div className="flex items-center justify-between p-2 bg-card border border-border/30 rounded-xl hover:bg-foreground/5 transition-colors">
      <div className="flex-1 min-w-0">
        <p className="font-medium truncate">{name || "Unnamed"}</p>
        {email && <p className="text-xs text-foreground-muted">{email}</p>}
        <p className="text-xs text-foreground-muted capitalize">{role || "Collaborator"}</p>
      </div>
      <div className="flex items-center space-x-2">
        {status === "pending" ? (
          <span className="text-xs text-amber-600 bg-amber-500/10 px-2 py-0.5 rounded">Pending</span>
        ) : (
          <FaUserCheck className="text-emerald-500" />
        )}
        <button
          onClick={handleRemove}
          className="text-red-500 hover:text-red-600 transition-colors"
        >
          <FaUserTimes />
        </button>
      </div>
    </div>
  );
}

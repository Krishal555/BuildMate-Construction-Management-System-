// src/components/projects/ProjectCollaboratorsPanel.jsx

import { useEffect } from "react";
import { FaSpinner } from "react-icons/fa";
import CollaboratorCard from "./CollaboratorCard.jsx";
import CollaboratorSearch from "./CollaboratorSearch.jsx";
import { useProjectCollaborators } from "../../hooks/useProjectCollaborators";

/**
 * Panel that displays current collaborators, pending invitations, and a search
 * UI to invite new collaborators. Designed to be placed after the Stakeholders
 * section in ProjectForm.
 *
 * Conforms to existing design system – uses Tailwind utility classes, subtle
 * transitions and respects dark/light mode. All actions are logged to the console
 * for debugging.
 */
export default function ProjectCollaboratorsPanel({ projectId }) {
  const {
    collaborators,
    pendingInvites,
    loading,
    searchLoading,
    invite,
    remove,
    search,
    searchResults,
  } = useProjectCollaborators(projectId);

  // Log when panel mounts for troubleshooting
  useEffect(() => {
    console.log(`[CollabPanel] Mounted for project ${projectId}`);
  }, [projectId]);

  const handleRemove = (userId) => {
    console.log(`[CollabPanel] Remove request for ${userId}`);
    remove(userId);
  };

  const handleInvite = (userId, role) => {
    console.log(`[CollabPanel] Invite request for ${userId} as ${role}`);
    invite(userId, role);
  };

  // Render loading state
  if (loading) {
    return (
      <div className="flex items-center gap-2 text-foreground-muted">
        <FaSpinner className="animate-spin" /> Loading collaborators…
      </div>
    );
  }

  return (
    <section className="mt-8">
      <h2 className="text-sm font-semibold uppercase tracking-wider text-foreground-muted mb-4">
        Collaborators &amp; Invitations
      </h2>

      {/* Search / Invite UI */}
      <CollaboratorSearch projectId={projectId} />

      {/* Current collaborators */}
      <div className="mt-6 space-y-2">
        {collaborators.length > 0 ? (
          collaborators.map((c) => (
            <CollaboratorCard
              key={c._id}
              collaborator={c}
              onRemove={handleRemove}
            />
          ))
        ) : (
          <p className="text-xs text-foreground-muted italic">No collaborators added yet.</p>
        )}
      </div>

      {/* Pending invitations */}
      {pendingInvites.length > 0 && (
        <div className="mt-6">
          <h3 className="text-xs font-medium text-foreground-muted mb-2">
            Pending Invitations ({pendingInvites.length})
          </h3>
          <div className="space-y-2">
            {pendingInvites.map((p) => (
              <CollaboratorCard
                key={p._id}
                collaborator={{ ...p, status: "pending" }}
                onRemove={handleRemove}
              />
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

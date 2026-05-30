import React from "react";
import { AlertTriangle } from "lucide-react";
import Modal from "./Modal.jsx";
import Button from "./Button.jsx";

export default function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title = "Confirm",
  message = "Are you sure?",
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  variant = "danger",
  loading = false,
}) {
  return (
    <Modal
      title={
        <span className="flex items-center gap-2.5">
          <AlertTriangle
            size={16}
            className={
              variant === "danger"
                ? "text-rose-400"
                : variant === "warning"
                ? "text-amber-400"
                : "text-primary"
            }
          />
          <span>{title}</span>
        </span>
      }
      open={open}
      onClose={onClose}
      footer={
        <div className="flex gap-2.5 justify-end w-full">
          <Button variant="secondary" size="sm" onClick={onClose} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button
            variant={variant === "danger" ? "danger" : "primary"}
            size="sm"
            onClick={onConfirm}
            loading={loading}
          >
            {confirmLabel}
          </Button>
        </div>
      }
    >
      <p className="text-xs text-foreground-muted leading-relaxed">{message}</p>
    </Modal>
  );
}

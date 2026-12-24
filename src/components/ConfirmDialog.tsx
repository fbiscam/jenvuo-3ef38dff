import { useEffect, useId, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Trash2, X } from "lucide-react";
import { useInterfaceTheme } from "@/hooks/useInterfaceTheme";

/**
 * Small centred confirm box shared by every delete question.
 * It does not lock page scroll, so the page behind never jumps or shakes.
 */
export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Delete",
  busyLabel = "Deleting…",
  busy = false,
  icon,
  variant = "default",
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: ReactNode;
  description?: ReactNode;
  confirmLabel?: string;
  busyLabel?: string;
  busy?: boolean;
  /** Icon in the red circle; defaults to a bin. */
  icon?: ReactNode;
  variant?: "default" | "chat";
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const theme = useInterfaceTheme();
  const titleId = useId();
  const descriptionId = useId();
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) onCancel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, busy, onCancel]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div
      className={`jenvu-confirm-backdrop ${theme === "dark" ? "dark" : ""} fixed inset-0 z-[100] flex items-center justify-center p-4 animate-in fade-in-0 duration-150`}
      onClick={() => !busy && onCancel()}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        className={`jenvu-confirm-panel w-full animate-in zoom-in-95 fade-in-0 duration-150 ${variant === "chat" ? "jenvu-confirm-chat" : "text-center"}`}
        onClick={(e) => e.stopPropagation()}
      >
        {variant === "chat" ? <button type="button" className="jenvu-confirm-close" aria-label="Close confirmation" disabled={busy} onClick={onCancel}><X size={20}/></button> : <div className="jenvu-confirm-icon mx-auto flex h-11 w-11 items-center justify-center rounded-full">
          {icon ?? <Trash2 className="h-[18px] w-[18px]" />}
        </div>}
        <div id={titleId} className="jenvu-confirm-title">{title}</div>
        {description ? (
          <div id={descriptionId} className="jenvu-confirm-description">{description}</div>
        ) : null}
        <div className={variant === "chat" ? "jenvu-confirm-chat-actions" : "mt-5 grid grid-cols-2 gap-2"}>
          <button
            type="button"
            autoFocus
            onClick={onCancel}
            disabled={busy}
            className="jenvu-confirm-cancel disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className="jenvu-confirm-action disabled:opacity-60"
          >
            {busy ? busyLabel : confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

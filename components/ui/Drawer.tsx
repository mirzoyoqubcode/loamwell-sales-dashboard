"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * Side drawer built on the native <dialog> element: focus is trapped, Escape closes it,
 * the page behind is inert, and focus returns to the trigger on close.
 */
export function Drawer({
  open,
  onClose,
  labelledBy,
  side = "right",
  children,
}: {
  open: boolean;
  onClose: () => void;
  labelledBy: string;
  side?: "left" | "right";
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const handleClose = () => onClose();
    dialog.addEventListener("close", handleClose);
    return () => dialog.removeEventListener("close", handleClose);
  }, [onClose]);

  return (
    <dialog
      ref={ref}
      className="drawer"
      data-side={side}
      aria-labelledby={labelledBy}
      onClick={(e) => {
        // A click on the dialog element itself (not its content) is a click on the backdrop.
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex h-full flex-col">{children}</div>
    </dialog>
  );
}

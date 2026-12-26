"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { X } from "lucide-react";

type DialogProps = {
  title: string;
  onClose: () => void;
  /** "sheet" slides over from the right, for longer forms. */
  variant?: "center" | "sheet";
  children: ReactNode;
};

const layouts = {
  // Sits at the bottom of the screen on phones.
  center:
    "mb-0 mt-auto max-h-[90dvh] w-full rounded-t-dialog sm:my-auto sm:max-w-md sm:rounded-dialog",
  sheet:
    "my-0 ml-auto mr-0 h-dvh max-h-none w-full sm:max-w-md sm:rounded-l-dialog",
};

/**
 * A modal built on <dialog>, so the browser handles the focus trap and keeps
 * the page behind it inert. Render it to open it. Give the field that should
 * have focus first `data-autofocus`.
 */
const Dialog = ({
  title,
  onClose,
  variant = "center",
  children,
}: DialogProps) => {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    dialog.showModal();
    dialog.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(e) => {
        // Escape: let the parent unmount it.
        e.preventDefault();
        onClose();
      }}
      className={`max-w-none overflow-hidden border border-line bg-surface p-0 text-ink shadow-2xl backdrop:bg-[#0a140f73] ${layouts[variant]}`}
    >
      <div className="flex h-full max-h-[inherit] flex-col">
        <div className="flex items-center justify-between gap-4 px-5 pb-3 pt-4">
          <h2
            id={titleId}
            className="font-display text-[22px] font-semibold leading-tight"
          >
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="-mr-2 flex h-10 w-10 items-center justify-center rounded-control text-muted hover:bg-sunken hover:text-ink"
          >
            <X className="h-[18px] w-[18px]" aria-hidden />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
};

/** The scrolling part of a dialog. */
export const DialogBody = ({ children }: { children: ReactNode }) => (
  <div className="flex-1 space-y-4 overflow-y-auto px-5 pb-5 pt-1">
    {children}
  </div>
);

/** Buttons pinned under the body. */
export const DialogFooter = ({ children }: { children: ReactNode }) => (
  <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line px-5 py-3.5">
    {children}
  </div>
);

export default Dialog;

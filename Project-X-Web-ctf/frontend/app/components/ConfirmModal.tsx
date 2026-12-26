"use client";

import { createPortal } from "react-dom";
import { AlertTriangle, CheckCircle, X } from "lucide-react";

export type ConfirmVariant = "danger" | "success" | "warning";

export interface ConfirmModalProps {
  isOpen: boolean;
  title?: string;
  message?: string;
  confirmText?: string;
  cancelText?: string;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
  variant?: ConfirmVariant;
}

export default function ConfirmModal({
  isOpen,
  title = "Confirm Action",
  message = "Are you sure you want to continue?",
  confirmText = "Confirm",
  cancelText = "Cancel",
  onConfirm,
  onCancel,
  variant = "warning",
}: ConfirmModalProps) {

  if (!isOpen || typeof document === "undefined") return null;

  const styles = {
    danger: {
      icon: <AlertTriangle className="w-12 h-12 text-alert" strokeWidth={1.5} />,
      confirm: "btn-alert-fill",
    },
    success: {
      icon: <CheckCircle className="w-12 h-12 text-ok" strokeWidth={1.5} />,
      confirm: "btn-primary",
    },
    warning: {
      icon: <AlertTriangle className="w-12 h-12 text-gold" strokeWidth={1.5} />,
      confirm: "btn-primary",
    },
  }[variant];

  return createPortal(
    <div
      className="scrim fixed inset-0 z-[999999] flex items-center justify-center p-4"
      onClick={onCancel}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className="dialog relative max-w-md w-full p-8"
      >
        <button
          onClick={onCancel}
          aria-label="Close"
          className="absolute top-4 right-4 z-10 p-2 rounded-[10px] text-muted hover:text-ink hover:bg-raised"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="text-center">
          <div className="flex justify-center mb-6">{styles.icon}</div>

          <h3 className="display text-2xl mb-4">{title}</h3>

          <p className="text-muted text-base leading-relaxed mb-8">{message}</p>

          <div className="flex gap-3 justify-center">
            <button onClick={onConfirm} className={`btn ${styles.confirm} px-6 py-3`}>
              {confirmText}
            </button>

            <button onClick={onCancel} className="btn btn-quiet px-6 py-3">
              {cancelText}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}

"use client";

import React, {
  useState,
  useEffect,
  useRef,
  useMemo,
  useCallback,
} from "react";
import { createPortal } from "react-dom";
import { X, Send } from "lucide-react";

/* ---------------------------------------
   PROPS
---------------------------------------- */
interface InputModalProps {
  isOpen: boolean;
  title?: string;
  message?: string;
  label?: string;
  inputType?: string;
  placeholder?: string;
  confirmText?: string;
  cancelText?: string;
  onConfirm: (value: string) => void | Promise<void>;
  onCancel: () => void;
}

export default function InputModal({
  isOpen,
  title = "Enter Value",
  message = "Provide the required input.",
  label = "Value",
  inputType = "text",
  placeholder = "",
  confirmText = "Submit",
  cancelText = "Cancel",
  onConfirm,
  onCancel,
}: InputModalProps) {
  const [value, setValue] = useState("");
  const [mounted, setMounted] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (isOpen) {
      setIsVisible(true);
    } else {
      setValue("");
      const timer = setTimeout(() => setIsVisible(false), 300);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  /* Keyboard shortcuts */
  const handleKey = useCallback(
    (e: KeyboardEvent) => {
      if (!isOpen) return;
      if (e.key === "Escape") onCancel();
      if (e.key === "Enter" && value.trim()) onConfirm(value);
    },
    [isOpen, value, onCancel, onConfirm]
  );

  useEffect(() => {
    if (!isOpen) return;
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [isOpen, handleKey]);

  /* Autofocus */
  useEffect(() => {
    if (isOpen) setTimeout(() => inputRef.current?.focus(), 100);
  }, [isOpen]);

  const portalRoot = useMemo(
    () => (typeof document !== "undefined" ? document.body : null),
    []
  );

  if (!mounted || !portalRoot || !isVisible) return null;

  return createPortal(
    <div
      className={`fixed inset-0 z-[999999] flex items-center justify-center p-4 transition-opacity duration-300 ${
        isOpen ? "opacity-100" : "opacity-0 pointer-events-none"
      }`}
    >
      {/* Overlay */}
      <div className="scrim absolute inset-0" onClick={onCancel} />

      {/* Modal */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="dialog relative z-[1000000] max-w-lg w-full"
      >
        {/* Close Button */}
        <button
          onClick={onCancel}
          aria-label="Close"
          className="absolute top-4 right-4 z-10 p-2 rounded-[10px] text-muted hover:text-ink hover:bg-raised"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Content */}
        <div className="p-8">
          <h3 className="display text-3xl mb-6 pr-8">{title}</h3>

          {/* Message */}
          {message && <p className="mb-6 text-muted leading-relaxed">{message}</p>}

          {/* Input Field */}
          <div className="space-y-3 mb-6">
            <label htmlFor="input-modal-value" className="block text-sm font-semibold text-muted">
              {label}
            </label>
            <input
              id="input-modal-value"
              ref={inputRef}
              type={inputType}
              placeholder={placeholder}
              value={value}
              onChange={(e) => setValue(e.target.value)}
              className="field w-full p-4"
            />
          </div>

          {/* Keyboard Hint */}
          <p className="mb-6 text-xs text-faint">
            Press <kbd className="px-1.5 py-0.5 rounded bg-raised text-ink font-mono">Enter</kbd> to
            submit or <kbd className="px-1.5 py-0.5 rounded bg-raised text-ink font-mono">Esc</kbd> to
            cancel
          </p>

          {/* Buttons */}
          <div className="flex gap-3 justify-end">
            <button onClick={onCancel} className="btn btn-quiet px-6 py-3">
              {cancelText}
            </button>

            <button
              disabled={!value.trim()}
              onClick={() => onConfirm(value)}
              className="btn btn-primary px-6 py-3"
            >
              <Send className="w-4 h-4" />
              {confirmText}
            </button>
          </div>
        </div>
      </div>
    </div>,
    portalRoot
  );
}

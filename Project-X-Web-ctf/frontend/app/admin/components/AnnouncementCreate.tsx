"use client";

import React, { useState, useCallback, useMemo } from "react";
import { BACKEND_URL } from "../../utils/constants";

type Props = {
  onSuccess?: (announcement?: { id: number; title: string; message: string }) => void;
  onError?: (err: string) => void;
};

export default function AnnouncementCreate({ onSuccess, onError }: Props) {
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [charCount, setCharCount] = useState(0);

  const maxChars = 1000;

  const disabled = useMemo(() => {
    return (
      sending ||
      title.trim().length < 3 ||
      message.trim().length < 5 ||
      message.length > maxChars
    );
  }, [sending, title, message]);

  const reset = useCallback(() => {
    setTitle("");
    setMessage("");
    setCharCount(0);
  }, []);

  const handleSubmit = useCallback(
    async (e?: React.FormEvent) => {
      if (e) e.preventDefault();
      if (disabled) return;

      setSending(true);

      try {
        const payload = { title: title.trim(), message: message.trim() };

        const res = await fetch(`${BACKEND_URL}/announcement`, {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        });

        if (!res.ok) {
          const err = await res.json().catch(() => ({ error: "Unknown error" }));
          const msg = err?.error || "Failed to create announcement";
          onError?.(msg);
          setSending(false);
          return;
        }

        const data = await res.json();
        reset();
        onSuccess?.(data);
      } catch (err: any) {
        console.error("Announcement create error:", err);
        onError?.(err?.message || "Network error");
      } finally {
        setSending(false);
      }
    },
    [title, message, reset, onSuccess, onError, disabled]
  );

  return (
    <div className="panel p-5">
      <h3 className="display text-lg mb-3">Create announcement</h3>

      <form onSubmit={handleSubmit} className="space-y-3">
        <div>
          <label htmlFor="ann-title" className="text-sm font-semibold text-muted block mb-1">Title</label>
          <input
            id="ann-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Challenge released, Team banned, Maintenance"
            className="w-full px-3 py-2 field"
            maxLength={120}
            required
          />
        </div>

        <div>
          <label htmlFor="ann-message" className="text-sm font-semibold text-muted block mb-1">Message</label>
          <textarea
            id="ann-message"
            value={message}
            onChange={(e) => {
              setMessage(e.target.value);
              setCharCount(e.target.value.length);
            }}
            placeholder="Write the announcement message. Keep it concise and helpful."
            className="w-full min-h-[100px] px-3 py-2 field resize-vertical"
            maxLength={maxChars}
            required
          />
          <div className="flex justify-between num text-xs text-faint mt-1">
            <div>Visible to all currently logged-in users.</div>
            <div>{charCount}/{maxChars}</div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="submit"
            disabled={disabled}
            className="btn btn-primary px-4 py-2"
          >
            {sending ? "Publishing…" : "Publish announcement"}
          </button>

          <button
            type="button"
            onClick={reset}
            className="btn btn-quiet px-3 py-2"
          >
            Clear
          </button>
        </div>
      </form>
    </div>
  );
}

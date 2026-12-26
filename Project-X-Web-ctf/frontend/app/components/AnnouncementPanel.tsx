"use client";

import { useEffect, useState, useRef } from "react";
import { AlertTriangle, Ban, Bell, Flag, Megaphone } from "lucide-react";
import { BACKEND_URL } from "../utils/constants";

/* ----------------------------------------------------------
 * TYPES
 * ---------------------------------------------------------- */
interface Announcement {
  id: number;
  title: string;
  message: string;
  createdAt: string;
}

/* ----------------------------------------------------------
 * TIME FORMATTER — “5 minutes ago”
 * ---------------------------------------------------------- */
function timeAgo(dateString: string) {
  const date = new Date(dateString);
  const diff = (Date.now() - date.getTime()) / 1000;

  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)} minutes ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} hours ago`;

  return date.toLocaleString();
}

/* ----------------------------------------------------------
 * CATEGORY DETECTOR
 * ---------------------------------------------------------- */
function classify(title: string) {
  const t = title.toLowerCase();

  if (t.includes("ban")) return { Icon: Ban, color: "text-alert" };
  if (t.includes("release")) return { Icon: Flag, color: "text-ok" };
  if (t.includes("challenge")) return { Icon: Flag, color: "text-gold" };
  if (t.includes("penalty")) return { Icon: AlertTriangle, color: "text-alert" };

  return { Icon: Megaphone, color: "text-sea" };
}

/* ----------------------------------------------------------
 * TOAST POPUP
 * ---------------------------------------------------------- */
function NotificationToast({ text }: { text: string }) {
  return (
    <div role="status" className="dialog fixed bottom-6 right-6 z-[70] px-4 py-3 flex items-center gap-3 text-ink">
      <Bell className="w-4 h-4 text-sea" />
      {text}
    </div>
  );
}

/* ----------------------------------------------------------
 * READ COOKIE
 * ---------------------------------------------------------- */
function getCookie(name: string) {
  return document.cookie
    .split("; ")
    .find((r) => r.startsWith(name + "="))
    ?.split("=")[1];
}

/* ----------------------------------------------------------
 * MAIN PANEL
 * ---------------------------------------------------------- */
export default function AnnouncementPanel({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [anns, setAnns] = useState<Announcement[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const ref = useRef<HTMLDivElement | null>(null);

  /* ----------------------------------------------------------
   * LOAD announcements when panel opens
   * ---------------------------------------------------------- */
  useEffect(() => {
    if (!open) return;

    (async () => {
      const res = await fetch(`${BACKEND_URL}/announcement`, {
        credentials: "include",
      });

      const data = await res.json();
      setAnns(data);

      // mark as read
      for (const a of data) {
        fetch(`${BACKEND_URL}/announcement/${a.id}/read`, {
          method: "POST",
          credentials: "include",
        });
      }
    })();
  }, [open]);

  /* ----------------------------------------------------------
   * WEBSOCKET LIVE LISTENER
   * ---------------------------------------------------------- */
  useEffect(() => {
    const token = getCookie("token");

    if (!token) {
      console.warn("❗ WS token missing — WebSocket not connecting.");
      return;
    }

    // Convert http -> ws and remove /api
    const wsURL = BACKEND_URL.replace(/^http/, "ws").replace("/api", "");
    const ws = new WebSocket(`${wsURL}/ws?token=${token}`);

    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        if (msg?.title) {
          setToast(msg.title);
          setTimeout(() => setToast(null), 3500);
        }
      } catch {}
    };

    return () => ws.close();
  }, []);

  /* ----------------------------------------------------------
   * Outside click closes panel
   * ---------------------------------------------------------- */
  useEffect(() => {
    if (!open) return;

    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };

    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open, onClose]);

  /* ----------------------------------------------------------
   * RENDER
   * ---------------------------------------------------------- */
  if (!open) return toast ? <NotificationToast text={toast} /> : null;

  return (
    <>
      {/* Overlay */}
      <div className="scrim fixed inset-0 z-[59]" onClick={onClose} />

      {/* Panel */}
      <div
        ref={ref}
        role="dialog"
        aria-label="Announcements"
        className="dialog fixed right-4 top-16 w-80 h-[82vh] p-4 z-[60] overflow-y-auto"
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <h2 className="display text-lg">Announcements</h2>
          <button onClick={onClose} className="text-sea hover:text-ink text-sm font-semibold">
            Close
          </button>
        </div>

        {/* Empty */}
        {anns.length === 0 && (
          <p className="text-muted text-sm">No announcements yet</p>
        )}

        {/* LIST */}
        {anns.map((a) => {
          const { Icon, color } = classify(a.title);

          return (
            <div key={a.id} className="mb-4 p-4 rounded-xl bg-page border border-line">
              <div className="flex items-center gap-3">
                <Icon className={`w-5 h-5 flex-shrink-0 ${color}`} />
                <h4 className="font-bold break-words min-w-0">{a.title}</h4>
              </div>

              <p className="text-muted text-sm mt-2 leading-relaxed whitespace-pre-line break-words">
                {a.message}
              </p>

              <div className="text-right text-xs text-faint mt-3">
                {timeAgo(a.createdAt)}
              </div>
            </div>
          );
        })}
      </div>

      {/* Toast */}
      {toast && <NotificationToast text={toast} />}
    </>
  );
}

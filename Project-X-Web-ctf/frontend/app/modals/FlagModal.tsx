"use client";

import { CategoryMark, Loader } from "../components/Mark";
import { formatTime } from "../utils/formatTime";
import { getDifficultyColor } from "../utils/difficultyColor";
import React, { useEffect, useState, useCallback, useRef } from "react";
import { FileDown, Loader2, AlertTriangle, CheckCircle2, X, Lock } from "lucide-react";

interface FlagModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: (payload: any) => void;

  username: string;
  challengeId: number | null;
  backendUrl: string;
}

interface Challenge {
  id: number;
  name: string;
  description: string;
  points: number;
  category: string;
  difficulty: string;
  filePath?: string | null;
}

type MessageType = "success" | "error" | "info";

interface Message {
  text: string;
  type: MessageType;
}

export default function FlagModal({
  open,
  onClose,
  onSuccess,
  username,
  challengeId,
  backendUrl,
}: FlagModalProps) {
  const [flag, setFlag] = useState("");
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [message, setMessage] = useState<Message | null>(null);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(false);
  // Seconds left to wait after too many wrong flags
  const [wait, setWait] = useState(0);

  useEffect(() => {
    if (wait <= 0) return;
    const id = setTimeout(() => {
      if (wait === 1) setMessage(null);
      setWait(wait - 1);
    }, 1000);
    return () => clearTimeout(id);
  }, [wait]);

  const mounted = useRef(true);

  // Prevent async updates after unmount
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  /** --------------------------------------
   * Load Challenge Details
   * -------------------------------------- */
  const loadChallenge = useCallback(async () => {
    if (!challengeId) return;

    setFetching(true);
    setMessage(null);

    try {
      const res = await fetch(`${backendUrl}/challenges/${challengeId}`, {
        credentials: "include",
      });

      const data = await res.json();
      if (mounted.current && res.ok) setChallenge(data);
    } catch (err) {
      console.error("Error fetching challenge:", err);
    } finally {
      if (mounted.current) setFetching(false);
    }
  }, [challengeId, backendUrl]);

  /** Trigger fetch when modal opens */
  useEffect(() => {
    if (open) {
      loadChallenge();
    } else {
      setFlag("");
      setMessage(null);
      setChallenge(null);
      setWait(0);
    }
  }, [open, loadChallenge]);

  /** --------------------------------------
   * Submit Flag
   * -------------------------------------- */
  const submitFlag = useCallback(async () => {
    if (!flag.trim() || !challengeId || loading || wait > 0) return;

    setLoading(true);
    setMessage({ text: "Checking flag...", type: "info" });

    try {
      const res = await fetch(`${backendUrl}/flag/submit`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, challengeId, flag }),
      });

      const data = await res.json();
      if (!mounted.current) return;
      setWait(data.retryAfter ?? 0);

      if (res.ok) {
        onSuccess(data);
        setFlag("");
        // A wrong flag also comes back as 200, with status "incorrect"
        setMessage(
          data.status === "incorrect"
            ? { text: data.message || "Incorrect flag.", type: "error" }
            : { text: data.message || "Flag accepted!", type: "success" }
        );
      } else {
        setMessage({
          text: data.error || data.message || "Incorrect flag.",
          type: "error",
        });
      }
    } catch {
      if (mounted.current) {
        setMessage({
          text: "Network error. Try again later.",
          type: "error",
        });
      }
    } finally {
      if (mounted.current) setLoading(false);
    }
  }, [flag, challengeId, backendUrl, username, onSuccess, loading, wait]);

  /** --------------------------------------
   * Banned Screen
   * -------------------------------------- */
  if (
    message?.type === "error" &&
    message.text.toLowerCase().includes("banned")
  ) {
    return (
      <div
        className="scrim fixed inset-0 z-50 flex items-center justify-center"
        onClick={(e) => e.target === e.currentTarget && onClose()}
      >
        <div role="dialog" aria-modal="true" className="dialog relative w-full max-w-md p-8">
          <button
            onClick={onClose}
            aria-label="Close"
            className="absolute top-4 right-4 p-2 rounded-[10px] text-muted hover:text-ink hover:bg-raised"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="text-center flex flex-col items-center">
            <Lock className="w-12 h-12 text-alert mb-4" strokeWidth={1.5} />
            <h2 className="display text-2xl mb-3">Access restricted</h2>
            <p className="text-muted text-sm leading-relaxed">{message.text}</p>
          </div>
        </div>
      </div>
    );
  }

  if (!open) return null;

  /** --------------------------------------
   * Main Modal
   * -------------------------------------- */
  return (
    <div
      className="scrim fixed inset-0 z-50 flex items-center justify-center p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Submit flag"
        className="dialog relative w-full max-w-2xl max-h-full overflow-y-auto"
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          aria-label="Close"
          className="absolute top-4 right-4 z-10 p-2 rounded-[10px] text-muted hover:text-ink hover:bg-raised"
        >
          <X className="w-5 h-5" />
        </button>

        {fetching ? (
          <div className="py-20">
            <Loader label="Loading challenge" />
          </div>
        ) : !challenge ? (
          <div className="text-center py-20">
            <AlertTriangle className="w-16 h-16 text-faint mx-auto mb-4" strokeWidth={1.5} />
            <p className="text-muted text-lg">Challenge not found.</p>
          </div>
        ) : (
          <>
            {/* Header Section */}
            <div className="p-8 pb-6 border-b border-line">
              <div className="flex items-start gap-4 mb-4">
                <CategoryMark name={challenge.category} className="w-14 h-14" />
                <div className="flex-1 min-w-0">
                  <h3 className="display text-3xl mb-3 pr-8">{challenge.name}</h3>

                  {/* Meta Info */}
                  <div className="flex flex-wrap gap-3 text-sm">
                    <span className="tag px-3 py-1.5">{challenge.category}</span>
                    <span className={`tag px-3 py-1.5 ${getDifficultyColor(challenge.difficulty)}`}>
                      {challenge.difficulty}
                    </span>
                    <span className="tag num px-3 py-1.5">{challenge.points} pts</span>
                  </div>
                </div>
              </div>

              {/* Description */}
              <div className="mt-6 p-4 rounded-xl bg-page border border-line">
                <p className="text-muted text-base leading-relaxed whitespace-pre-line">
                  {challenge.description}
                </p>
              </div>

              {/* File Download */}
              {challenge.filePath && (
                <a
                  href={`${backendUrl}/download/${challenge.filePath.split("/").pop()}`}
                  className="btn btn-quiet mt-4 px-4 py-2.5"
                >
                  <FileDown className="w-5 h-5" />
                  Download challenge file
                </a>
              )}
            </div>

            {/* Submit Flag Section */}
            <div className="p-8">
              <label htmlFor="flag-input" className="block text-xl font-bold mb-4">
                Submit your flag
              </label>

              <input
                id="flag-input"
                value={flag}
                onChange={(e) => setFlag(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && submitFlag()}
                placeholder="FLAG{your_flag_here}"
                autoComplete="off"
                spellCheck={false}
                className="field w-full px-5 py-4 font-mono text-base"
              />

              {/* Message */}
              {message && (
                <div
                  role="status"
                  className={`mt-4 p-4 flex items-center gap-3 ${
                    message.type === "success"
                      ? "note-ok"
                      : message.type === "error"
                      ? "note-alert"
                      : "note-info"
                  }`}
                >
                  {message.type === "success" && <CheckCircle2 className="w-5 h-5 flex-shrink-0" />}
                  {message.type === "error" && <AlertTriangle className="w-5 h-5 flex-shrink-0" />}
                  {message.type === "info" && <Loader2 className="w-5 h-5 animate-spin flex-shrink-0" />}
                  <span className="text-sm font-medium num">
                    {wait > 0
                      ? `${message.text.replace(/\.$/, "")}. You can try again in ${formatTime(wait)}.`
                      : message.text}
                  </span>
                </div>
              )}

              {/* Buttons */}
              <div className="flex justify-end gap-3 mt-6">
                <button onClick={onClose} className="btn btn-quiet px-6 py-3">
                  Cancel
                </button>

                <button
                  disabled={loading || wait > 0 || !flag.trim()}
                  onClick={submitFlag}
                  className="btn btn-primary px-8 py-3"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Checking…
                    </>
                  ) : (
                    "Submit flag"
                  )}
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

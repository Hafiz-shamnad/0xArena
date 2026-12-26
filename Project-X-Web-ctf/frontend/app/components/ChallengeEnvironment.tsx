"use client";

import { Play, Square, CheckCircle2, Clock, Loader2 } from "lucide-react";
import toast from "react-hot-toast";
import type { Challenge } from "../types/Challenge";
import { useInstance } from "../hooks/useInstance";

interface ChallengeEnvironmentProps {
  challenge: Challenge;
}

export default function ChallengeEnvironment({
  challenge,
}: ChallengeEnvironmentProps) {
  const {
    instance,
    spawnLoading,
    timeDisplay,
    spawn,
    stop,
    extend,
    remainingSeconds,
  } = useInstance(challenge);

  if (!challenge.hasContainer) return null;

  const disabledExtend = remainingSeconds !== null && remainingSeconds >= 3600;

  // ------------------------------
  // Handlers (Avoid inline rerenders)
  // ------------------------------

  const handleSpawn = () => {
    if (!spawnLoading && !instance) spawn(challenge.id);
  };

  const handleExtend = async () => {
    const ok = await extend(challenge.id);
    toast[ok ? "success" : "error"](
      ok ? "Extended (max 60 min reached)" : "Cannot extend further"
    );
  };

  const handleStop = () => {
    // ⚡ Instantly remove environment from UI
    stop(challenge.id, { immediate: true });

    // 🔥 Backend request executes silently without blocking UI
    requestAnimationFrame(() => {
      stop(challenge.id);
    });
  };

  // ------------------------------
  // Button States
  // ------------------------------

  const StartButtonContent = () => {
    if (spawnLoading)
      return (
        <>
          <Loader2 className="w-5 h-5 animate-spin" />
          Starting environment…
        </>
      );

    if (instance)
      return (
        <>
          <CheckCircle2 className="w-6 h-6" />
          Environment active
        </>
      );

    return (
      <>
        <Play className="w-6 h-6" />
        Start environment
      </>
    );
  };

  return (
    <div className="mb-6">
      {/* Start Button */}
      <button
        onClick={handleSpawn}
        disabled={spawnLoading || !!instance}
        className="btn btn-primary w-full px-8 py-5 text-lg gap-3"
      >
        <StartButtonContent />
      </button>

      {/* Instance Active Panel */}
      {instance && (
        <div className="mt-6 p-6 bg-page border border-line rounded-xl space-y-4">
          {/* Header */}
          <div className="flex items-center gap-3 mb-4">
            <div className="w-3 h-3 bg-ok rounded-full" />
            <h3 className="text-xl font-bold text-ok">Instance running</h3>
          </div>

          {/* Info Panel */}
          <div className="space-y-3 p-4 bg-panel rounded-xl border border-line">
            {/* URL */}
            <div>
              <span className="text-sm text-muted block mb-1">Access URL</span>
              <a
                href={instance.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sea hover:text-ink text-lg font-mono underline underline-offset-4 break-all"
              >
                {instance.url}
              </a>
            </div>

            {/* Remaining Time */}
            <div className="flex items-center justify-between pt-3 border-t border-line">
              <span className="text-sm text-muted">Time remaining</span>
              <span className="text-ink font-semibold text-xl font-mono num">
                {timeDisplay}
              </span>
            </div>
          </div>

          {/* EXTEND BUTTON */}
          <button
            disabled={disabledExtend}
            onClick={handleExtend}
            className="btn btn-quiet w-full px-6 py-4 text-lg"
          >
            <Clock className="w-5 h-5" />
            {disabledExtend ? "60 minute limit reached" : "Extend instance"}
          </button>

          {/* STOP BUTTON */}
          <button onClick={handleStop} className="btn btn-alert w-full px-6 py-4 text-lg">
            <Square className="w-5 h-5" />
            Stop environment
          </button>
        </div>
      )}
    </div>
  );
}

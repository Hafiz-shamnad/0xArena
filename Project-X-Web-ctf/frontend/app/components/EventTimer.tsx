"use client";

import { useEffect, useState } from "react";
import { Snowflake, Timer } from "lucide-react";
import { Emblem } from "./Brand";
import type { EventState } from "../hooks/useEvent";

const pad = (n: number) => String(n).padStart(2, "0");

/** Time left, such as 2d 04:12:09 */
export function Countdown({ to, offset }: { to: string; offset: number }) {
  const [now, setNow] = useState(() => Date.now() + offset);

  useEffect(() => {
    const tick = () => setNow(Date.now() + offset);
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [offset]);

  const left = Math.max(0, Math.ceil((new Date(to).getTime() - now) / 1000));
  const days = Math.floor(left / 86400);

  return (
    <span className="num font-mono font-semibold whitespace-nowrap">
      {days > 0 && `${days}d `}
      {pad(Math.floor(left / 3600) % 24)}:{pad(Math.floor(left / 60) % 60)}:{pad(left % 60)}
    </span>
  );
}

export function formatMoment(iso: string) {
  return new Date(iso).toLocaleString([], { dateStyle: "medium", timeStyle: "short" });
}

/** One line: what the event is doing now and how long that lasts */
export function EventTimer({ state, className = "" }: { state: EventState; className?: string }) {
  const { event, status, frozen, offset } = state;
  if (!event) return null;

  return (
    <div className={`flex flex-wrap items-center gap-2 text-sm ${className}`}>
      <span className="tag px-3 py-1.5">
        <Timer className="w-4 h-4 text-sea" />
        {status === "ended" ? (
          "Event ended"
        ) : (
          <>
            {status === "upcoming" ? "Starts in" : "Ends in"}
            <Countdown to={status === "upcoming" ? event.startAt : event.endAt} offset={offset} />
          </>
        )}
      </span>
      {frozen && (
        <span className="tag px-3 py-1.5">
          <Snowflake className="w-4 h-4 text-sea" />
          Scores frozen
        </span>
      )}
    </div>
  );
}

/** Explains why the leaderboard isn't moving */
export function FreezeNote({ state, className = "" }: { state: EventState; className?: string }) {
  if (!state.frozen || !state.event?.freezeAt) return null;
  const since = formatMoment(state.event.freezeAt);

  return (
    <div className={`note-info flex items-start gap-3 px-5 py-4 text-left ${className}`}>
      <Snowflake className="w-5 h-5 flex-shrink-0 mt-0.5 text-sea" />
      <p>
        {state.seesLiveScores
          ? `Players see the scores from ${since}. You see live scores.`
          : `Scores are frozen since ${since}. New solves still count, and the final result shows when the event ends.`}
      </p>
    </div>
  );
}

/** Shown to players in place of the challenges until the event starts */
export function EventStart({ state }: { state: EventState }) {
  if (!state.event) return null;

  return (
    <div className="flex items-center justify-center min-h-[calc(100vh-70px)] p-6">
      <div className="text-center">
        <Emblem className="h-28 mx-auto mb-8" />
        <h1 className="display text-3xl md:text-5xl mb-4">{state.event.name}</h1>
        <p className="text-muted text-lg mb-6">Challenges open in</p>
        <p className="text-4xl md:text-6xl mb-6">
          <Countdown to={state.event.startAt} offset={state.offset} />
        </p>
        <p className="num text-muted">{formatMoment(state.event.startAt)}</p>
      </div>
    </div>
  );
}

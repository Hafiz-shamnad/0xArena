"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "../lib/api";

export interface EventInfo {
  name: string;
  startAt: string;
  endAt: string;
  freezeAt: string | null;
}

export type EventStatus = "none" | "upcoming" | "running" | "ended";

export interface EventState {
  loaded: boolean;
  event: EventInfo | null;
  status: EventStatus;
  frozen: boolean;
  /** Admins see live scores during a freeze */
  seesLiveScores: boolean;
  /** Server clock minus this computer's clock, in ms */
  offset: number;
}

/** Fired after an admin changes the event, here or in another browser */
export const EVENT_CHANGED = "event-changed";

const time = (iso: string) => new Date(iso).getTime();
const MAX_TIMEOUT = 2 ** 31 - 1;

/** The event timer. Updates by itself when the event starts, freezes or ends. */
export function useEvent(): EventState {
  const [data, setData] = useState({
    loaded: false,
    event: null as EventInfo | null,
    seesLiveScores: false,
    offset: 0,
  });
  const [now, setNow] = useState(0);

  const load = useCallback(async () => {
    try {
      const res = await apiFetch("/event");
      const offset = time(res.now) - Date.now();
      setNow(Date.now() + offset);
      setData({ loaded: true, event: res.event, seesLiveScores: res.seesLiveScores, offset });
    } catch (err) {
      console.error("Could not load the event:", err);
      setData((d) => ({ ...d, loaded: true }));
    }
  }, []);

  useEffect(() => {
    load();
    window.addEventListener(EVENT_CHANGED, load);
    return () => window.removeEventListener(EVENT_CHANGED, load);
  }, [load]);

  const { event, offset } = data;

  // Wake up at the next start, freeze or end
  useEffect(() => {
    if (!event) return;
    const next = [event.startAt, event.freezeAt, event.endAt]
      .filter((t): t is string => t !== null)
      .map(time)
      .filter((t) => t > now)
      .sort((a, b) => a - b)[0];
    if (!next) return;

    // Slightly late, so the server has certainly switched too
    const delay = next - (Date.now() + offset) + 250;
    const id = setTimeout(
      () => setNow(Date.now() + offset),
      Math.min(Math.max(delay, 0), MAX_TIMEOUT)
    );
    return () => clearTimeout(id);
  }, [event, offset, now]);

  const status: EventStatus = !event
    ? "none"
    : now < time(event.startAt)
    ? "upcoming"
    : now < time(event.endAt)
    ? "running"
    : "ended";

  return {
    ...data,
    status,
    frozen: status === "running" && !!event?.freezeAt && now >= time(event.freezeAt),
  };
}

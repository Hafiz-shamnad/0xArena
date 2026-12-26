"use client";

import { useState, useEffect, useRef } from "react";
import { Toaster } from "react-hot-toast";

import { Emblem } from "../components/Brand";
import LoadingScreen from "../components/LoadingScreen";
import BanScreen from "../components/BanScreen";
import ChallengeList from "../components/ChallengeList";
import ChallengeDetails from "../components/ChallengeDetails";

import { EventStart } from "../components/EventTimer";
import { useEvent } from "../hooks/useEvent";
import { useUser } from "../hooks/useUser";
import { useBanTimer } from "../hooks/useBanTimer";
import { useChallenges } from "../hooks/useChallenges";

import type { Challenge } from "../types/Challenge";

export default function DashboardPage() {
  const [selected, setSelected] = useState<Challenge | null>(null);

  const { user, loading, bannedDate, isTempBanned, isPermanentBanned } =
    useUser();
  const { timerDisplay, isActive: tempTimerActive } = useBanTimer(bannedDate);

  const {
    challenges,
    solvedIds,
    loading: challengesLoading,
    refresh,
  } = useChallenges({
    teamId: user?.teamId ?? null,
  });

  // Challenges appear when the event starts, so load them again then
  const eventState = useEvent();
  const { loaded: eventLoaded, status: eventStatus } = eventState;
  const lastStatus = useRef<string | null>(null);

  useEffect(() => {
    if (!eventLoaded) return;
    if (lastStatus.current !== null && lastStatus.current !== eventStatus) refresh();
    lastStatus.current = eventStatus;
  }, [eventLoaded, eventStatus, refresh]);

  // Auto-select first challenge once loaded
  useEffect(() => {
    if (!loading && !challengesLoading && !selected && challenges[0]) {
      setSelected(challenges[0]);
    }
  }, [loading, challengesLoading, challenges, selected]);

  /* -------------------- STATE HANDLING -------------------- */
  if (loading || challengesLoading || !eventLoaded) return <LoadingScreen />;
  if (isTempBanned && tempTimerActive)
    return <BanScreen type="temp" timer={timerDisplay} />;
  if (isPermanentBanned) return <BanScreen type="perm" />;
  if (eventStatus === "upcoming" && user?.role !== "admin")
    return <EventStart state={eventState} />;

  return (
    <div className="min-h-screen text-ink overflow-hidden">
      {/* Toasts */}
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: "var(--color-raised)",
            color: "var(--color-ink)",
            border: "1px solid var(--color-line)",
            borderRadius: "13px",
          },
        }}
      />

      <main className="flex flex-col md:flex-row h-[calc(100vh-70px)]">
        {/* LEFT PANEL — FIXED WIDTH */}
        <div className="w-full md:w-1/3 h-full overflow-y-auto border-r border-line">
          <ChallengeList
            challenges={challenges}
            selected={selected}
            solvedIds={solvedIds}
            onSelect={setSelected}
            eventState={eventState}
          />
        </div>

        {/* RIGHT PANEL — FIXED WIDTH */}
        <div className="w-full md:w-2/3 h-full overflow-y-auto">
          {selected ? (
            <ChallengeDetails
              selected={selected}
              solvedIds={solvedIds}
              username={user?.username ?? ""}
              refreshChallenges={refresh}
              closed={
                eventStatus === "ended"
                  ? "The event has ended, so flags are closed."
                  : eventStatus === "upcoming"
                  ? "Flags open when the event starts."
                  : null
              }
            />
          ) : (
            <div className="flex items-center justify-center h-full">
              <div className="text-center space-y-4 p-8">
                <Emblem className="h-20 mx-auto mb-4" />
                <p className="text-muted text-lg">Select a challenge to begin</p>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

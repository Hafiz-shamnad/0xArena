"use client";

import { NameMark, Loader } from "../components/Mark";
import { EventTimer, FreezeNote } from "../components/EventTimer";
import { useEvent } from "../hooks/useEvent";
import { useEffect, useState } from "react";
import { Trophy, Flag } from "lucide-react";

export const BACKEND_URL =
  process.env.NEXT_PUBLIC_API_URL;

interface TeamData {
  id: number;
  teamName: string;
  score: number;
  solved: number;
}

export default function LeaderboardPage() {
  const [leaderboard, setLeaderboard] = useState<TeamData[]>([]);
  const [loading, setLoading] = useState(true);
  const eventState = useEvent();
  const { loaded, status, frozen } = eventState;

  useEffect(() => {
    if (!loaded) return;

    const load = async () => {
      try {
        const res = await fetch(`${BACKEND_URL}/leaderboard/teams`, {
          credentials: "include",
        });

        const raw = await res.json();
        const list = Array.isArray(raw) ? raw : raw.teams;

        const normalized = list.map((t: any) => ({
          id: t.id,
          teamName: t.teamName || t.username,
          score: t.score ?? t.points ?? 0,
          solved: t.solved ?? t.solves?.length ?? 0,
        }));

        setLeaderboard(normalized);
      } catch (err) {
        console.error("Leaderboard error", err);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [loaded, status, frozen]); // the scores change when a freeze starts or ends

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader label="Loading leaderboard" />
      </div>
    );
  }

  const top3 = leaderboard.slice(0, 3);
  const rest = leaderboard.slice(3);

  return (
    <div className="min-h-screen text-ink">
      <div className="max-w-6xl mx-auto px-6 py-12">
        {/* HEADER */}
        <div className="text-center mb-16">
          <Trophy className="w-14 h-14 text-gold mx-auto mb-4" strokeWidth={1.5} />
          <h1 className="display text-4xl sm:text-6xl mb-3">Leaderboard</h1>
          <p className="text-muted text-lg">Top teams competing for glory</p>
          <EventTimer state={eventState} className="justify-center mt-6" />
          <FreezeNote state={eventState} className="max-w-2xl mx-auto mt-6" />
        </div>

        {/* TOP 3 PODIUM */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-end mb-20">
          <PodiumCard rank={2} data={top3[1]} size="small" />
          <PodiumCard rank={1} data={top3[0]} size="large" />
          <PodiumCard rank={3} data={top3[2]} size="small" />
        </div>

        {/* REST OF TEAMS */}
        {rest.length > 0 && (
          <div className="panel overflow-hidden">
            {/* Header */}
            <div className="px-8 py-6 border-b border-line flex items-center gap-3">
              <h2 className="display text-2xl">All teams</h2>
              <span className="ml-auto num text-muted text-sm">
                {rest.length} {rest.length === 1 ? "team" : "teams"}
              </span>
            </div>

            {/* Rows */}
            <div className="divide-y divide-line/60">
              {rest.map((t, idx) => (
                <div
                  key={t.id}
                  className="px-8 py-5 flex justify-between items-center gap-4 hover:bg-raised transition-colors"
                >
                  {/* Left */}
                  <div className="flex items-center gap-6 min-w-0">
                    <span className="num text-muted font-bold text-lg w-8">{idx + 4}</span>
                    <NameMark name={t.teamName} className="w-10 h-10" />
                    <div className="min-w-0">
                      <span className="font-bold text-lg block break-words">{t.teamName}</span>
                      <span className="num text-muted text-sm flex items-center gap-2 mt-1">
                        <Flag className="w-3 h-3" />
                        {t.solved} challenges solved
                      </span>
                    </div>
                  </div>

                  {/* Right */}
                  <div className="text-right num whitespace-nowrap">
                    <span className="font-bold text-xl">{t.score}</span>
                    <span className="text-muted text-sm ml-1">pts</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Empty State */}
        {leaderboard.length === 0 && (
          <div className="text-center py-20">
            <p className="text-muted text-xl">No teams yet. Be the first!</p>
          </div>
        )}
      </div>
    </div>
  );
}

/* ======================================================
 *                PODIUM CARD COMPONENT
 * ====================================================== */
const PODIUM: Record<number, string> = {
  1: "lit-gold lit-lead",
  2: "lit-silver",
  3: "lit-bronze",
};

function PodiumCard({
  rank,
  data,
  size,
}: {
  rank: number;
  data?: TeamData;
  size: "small" | "large";
}) {
  const large = size === "large";
  const height = large ? "h-80" : "h-64";

  if (!data) {
    return (
      <div className={`${height} rounded-[22px] border border-dashed border-line flex items-center justify-center`}>
        <p className="text-faint">No team yet</p>
      </div>
    );
  }

  return (
    <div
      className={`flex flex-col items-center justify-center text-center ${rank === 1 ? "order-first md:order-none" : ""} ${height} lit ${PODIUM[rank]} p-6`}
    >
      <NameMark
        name={data.teamName}
        className={`${large ? "w-20 h-20" : "w-14 h-14"} mb-4`}
      />

      <span className="display num tone text-3xl">#{rank}</span>

      <div className={`display ${large ? "text-2xl" : "text-xl"} mt-1 mb-3 px-4 line-clamp-2`}>
        {data.teamName}
      </div>

      <div className="num">
        <span className={`${large ? "text-2xl" : "text-xl"} font-bold`}>{data.score}</span>{" "}
        <span className="text-sm text-muted">points</span>
      </div>
      <div className="num text-sm text-muted mt-1">{data.solved} solved</div>
    </div>
  );
}

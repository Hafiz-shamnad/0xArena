"use client";

import React, { useEffect, useState, useMemo, useCallback } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
  Legend,
} from "recharts";

import { FreezeNote } from "../../components/EventTimer";
import { useEvent } from "../../hooks/useEvent";
import { NameMark, Loader } from "../../components/Mark";

export const BACKEND_URL =
  process.env.NEXT_PUBLIC_API_URL;

interface Solve {
  challengeId: number;
  points: number;
  createdAt: string;
}


interface TeamData {
  id: number;
  teamName: string;
  score: number;
  solved: number;
  solves: Solve[];
}

interface TimelinePoint {
  time: number;
  score: number;
  label: string;
}

export default function AdminLeaderboard() {
  const [leaderboard, setLeaderboard] = useState<TeamData[]>([]);
  const [loading, setLoading] = useState(true);
  const eventState = useEvent();

  /* ---------------- FETCH LEADERBOARD ---------------- */
  const fetchLeaderboard = useCallback(async () => {
    setLoading(true);

    try {
      const res = await fetch(`${BACKEND_URL}/leaderboard/teams`, {
        credentials: "include",
      });

      const raw = await res.json();
      const entries = Array.isArray(raw) ? raw : raw.teams;

      const mapped = entries.map((e: any) => ({
        id: e.id,
        teamName: e.teamName || e.username,
        score: e.score ?? e.points ?? 0,
        solved: e.solved ?? e.solves?.length ?? 0,
        solves: e.solves ?? [],
      }));

      setLeaderboard(mapped);
    } catch (err) {
      console.error("Admin Leaderboard Error:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLeaderboard();
  }, [fetchLeaderboard]);

  /* ---------------- TIMELINE PREP (fixed) ---------------- */
const timelineData = useMemo(() => {
  if (!leaderboard.length) return {};

  const result: Record<string, TimelinePoint[]> = {};

  const top = leaderboard.slice(0, 10);

  for (const team of top) {
    const label = team.teamName ?? "Unknown";
    const solves = team.solves ?? [];

    if (solves.length === 0) {
      result[label] = [
        {
          time: Date.now(),
          score: team.score,
          label,
        },
      ];
      continue;
    }

    // Sort once
    const sorted = solves
      .map((s) => ({
        time: new Date(s.createdAt).getTime(),
        points: s.points ?? 0,
      }))
      .sort((a, b) => a.time - b.time);

    let cumulative = 0;

    const points: TimelinePoint[] = sorted.map((s) => {
      cumulative += s.points;
      return {
        time: s.time,
        score: cumulative,
        label,
      };
    });

    // Start with a zero point for smooth graph start
    points.unshift({
      time: points[0].time - 60000,
      score: 0,
      label,
    });

    result[label] = points;
  }

  return result;
}, [leaderboard]);


  /* ---------------- COLORS ---------------- */
  const teamColors = [
    "#ffb52e",
    "#b266ff",
    "#ff7f91",
    "#63e2a6",
    "#6cb8ff",
    "#f6f3fb",
    "#ff9d42",
    "#4fb8c9",
    "#f58ac2",
    "#b3a078",
  ];

  if (loading)
    return (
      <div className="py-10">
        <Loader label="Loading leaderboard" />
      </div>
    );

  const top3 = leaderboard.slice(0, 3);
  const rest = leaderboard.slice(3);

  return (
    <div className="max-w-6xl mx-auto px-6 py-10">
      {/* ================= HEADER ================= */}
      <h1 className="display text-4xl mb-10">
        Leaderboard analytics
      </h1>

      <FreezeNote state={eventState} className="mb-10" />

      {/* ================= TOP 3 ================= */}
      <div className="grid grid-cols-3 gap-2 sm:gap-6 mb-14 items-end">
        <PodiumCard rank={2} data={top3[1]} />
        <PodiumCard rank={1} data={top3[0]} large />
        <PodiumCard rank={3} data={top3[2]} />
      </div>

      {/* ================= TIMELINE GRAPH ================= */}
      <div className="panel p-8 mb-10">
        <h3 className="display text-2xl mb-6">
          Score timeline
        </h3>

        <ResponsiveContainer width="100%" height={380}>
          <LineChart margin={{ top: 10, right: 30, left: -10, bottom: 10 }}>
            <CartesianGrid
              stroke="#2c243c"
              strokeDasharray="3 3"
              opacity={0.6}
            />
            <XAxis
              dataKey="time"
              type="number"
              domain={["auto", "auto"]}
              stroke="#9086a3"
              tickFormatter={(t) =>
                new Date(t).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })
              }
            />
            <YAxis stroke="#9086a3" />
            <Tooltip
              labelFormatter={(v) =>
                new Date(v).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })
              }
              formatter={(v) => [`${v} pts`, "Score"]}
              contentStyle={{
                background: "#1d172a",
                border: "1px solid #2c243c",
                borderRadius: "12px",
                color: "#f6f3fb",
              }}
            />
            <Legend />

            {Object.entries(timelineData).map(([label, data], idx) => (
              <Line
                key={label}
                data={data}
                type="monotone"
                dataKey="score"
                name={label}
                stroke={teamColors[idx % teamColors.length]}
                strokeWidth={2}
                isAnimationActive={false}
                dot={false}
                activeDot={{ r: 5 }}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* ================= FULL LEADERBOARD ================= */}
      <div className="panel overflow-hidden">
        <div className="px-8 py-5 border-b border-line">
          <h3 className="display text-2xl">
            Full leaderboard
          </h3>
        </div>

        {rest.map((t, idx) => (
          <div
            key={t.id}
            className="px-8 py-6 flex justify-between items-center border-b border-line/60 last:border-b-0 hover:bg-raised transition-colors"
          >
            <div className="flex items-center gap-4">
              <span className="num text-muted font-bold text-xl">
                #{idx + 4}
              </span>
              <div>
                <div className="text-ink font-semibold">{t.teamName}</div>
                <div className="num text-muted text-sm">{t.solved} solved</div>
              </div>
            </div>

            <div className="text-right">
              <div className="num text-ink font-bold">{t.score} pts</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------------- PODIUM CARD ---------------- */
const PODIUM: Record<number, string> = {
  1: "lit-gold lit-lead",
  2: "lit-silver",
  3: "lit-bronze",
};

function PodiumCard({
  rank,
  data,
  large = false,
}: {
  rank: number;
  data?: TeamData;
  large?: boolean;
}) {
  if (!data) return <div />;

  return (
    <div
      className={`num flex flex-col items-center justify-end text-center ${
        large ? "h-64" : "h-48"
      } lit ${PODIUM[rank]} px-1.5 py-3 sm:p-4 text-sm sm:text-base`}
    >
      <NameMark name={data.teamName} className="w-8 h-8 sm:w-10 sm:h-10 shrink-0 mb-2 sm:mb-3" />
      <div className={`display tone mb-1 ${large ? "text-3xl" : "text-2xl"}`}>#{rank}</div>
      <div className="shrink-0 max-w-full text-[11px] sm:text-base font-semibold leading-tight line-clamp-2 break-words">{data.teamName}</div>
      <div className="font-bold whitespace-nowrap">{data.score} pts</div>
      <div className="text-xs sm:text-sm text-muted whitespace-nowrap">{data.solved} solved</div>
    </div>
  );
}

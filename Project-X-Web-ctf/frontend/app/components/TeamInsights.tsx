"use client";

import { CategoryMark, NameMark } from "./Mark";
import { useEffect, useState, useMemo } from "react";
import { Users, Flag, TrendingUp } from "lucide-react";

interface Solve {
  challengeId: number;
  challengeName?: string;
  category?: string;
  difficulty?: string;
  points?: number;
  solvedAt: string;
}

export interface Member {
  id: number;
  username: string;
  points: number;
  solveCount: number;
  solves: {
    challengeId: number;
    challengeName: string;
    points: number;
    solvedAt: string;
    category: string;
    difficulty: string;
  }[];
}

export default function TeamInsights({ members }: { members: Member[] }) {
  /* ------------------------------------------------------------------
   * SANITIZED MEMBERS (prevents undefined errors)
   * ------------------------------------------------------------------ */
  const safeMembers = useMemo(
    () =>
      (members || []).map((m) => ({
        ...m,
        points: m.points ?? 0,
        solves: Array.isArray(m.solves) ? m.solves : [],
        solveCount: m.solveCount ?? (Array.isArray(m.solves) ? m.solves.length : 0),
      })),
    [members]
  );

  /* ------------------------------------------------------------------
   * TOP SCORER
   * ------------------------------------------------------------------ */
  const topScorer = useMemo(() => {
    return [...safeMembers].sort((a, b) => b.points - a.points)[0];
  }, [safeMembers]);

  /* ------------------------------------------------------------------
   * AGGREGATE ALL SOLVES — sorted newest first
   * ------------------------------------------------------------------ */
  const allSolves = useMemo(() => {
    return safeMembers
      .flatMap((m) =>
        m.solves.map((s) => ({
          ...s,
          username: m.username,
          points: s.points ?? 0,
          challengeName: s.challengeName || "Unknown Challenge",
          category: s.category || "Unknown",
        }))
      )
      .sort(
        (a, b) =>
          new Date(b.solvedAt).getTime() -
          new Date(a.solvedAt).getTime()
      );
  }, [safeMembers]);

  /* ------------------------------------------------------------------
   * CHALLENGE CATEGORY BREAKDOWN
   * ------------------------------------------------------------------ */
  const categoryStats = useMemo(() => {
    const stats: Record<string, number> = {};
    safeMembers.forEach((m) =>
      m.solves.forEach((s) => {
        const cat = s.category || "Unknown";
        stats[cat] = (stats[cat] || 0) + 1;
      })
    );
    return Object.entries(stats);
  }, [safeMembers]);

  /* ------------------------------------------------------------------
   * TOTAL TEAM STATS
   * ------------------------------------------------------------------ */
  const totalPoints = useMemo(() => safeMembers.reduce((sum, m) => sum + m.points, 0), [safeMembers]);
  const totalSolves = useMemo(() => safeMembers.reduce((sum, m) => sum + m.solveCount, 0), [safeMembers]);

  /* =====================================
   *               RENDER
   * ===================================== */
  return (
    <div className="space-y-8 p-6">
      {/* TEAM OVERVIEW STATS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          { label: "Team members", value: safeMembers.length, Icon: Users },
          { label: "Total points", value: totalPoints, Icon: TrendingUp },
          { label: "Total solves", value: totalSolves, Icon: Flag },
        ].map(({ label, value, Icon }) => (
          <div key={label} className="panel p-6">
            <Icon className="w-6 h-6 text-sea mb-4" strokeWidth={1.5} />
            <p className="text-sm text-muted">{label}</p>
            <p className="display num text-4xl mt-1">{value}</p>
          </div>
        ))}
      </div>

      {/* TOP SCORER CARD */}
      {topScorer && (
        <div className="lit lit-gold p-8">
          <h2 className="tone font-semibold mb-6">Top scorer</h2>

          <div className="flex items-center justify-between gap-6">
            <div className="space-y-2 min-w-0">
              <p className="display text-3xl">{topScorer.username}</p>
              <p className="num text-lg">
                <strong>{topScorer.points} points</strong> from {topScorer.solveCount}{" "}
                {topScorer.solveCount === 1 ? "solve" : "solves"}
              </p>
            </div>

            <NameMark
              name={topScorer.username}
              className="hidden sm:block w-24 h-24"
            />
          </div>
        </div>
      )}

      {/* MEMBER CARDS */}
      <div>
        <h2 className="display text-3xl mb-6">Team members</h2>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {safeMembers.map((m, idx) => (
            <div key={m.id} className="panel p-6">
              <div className="flex items-center justify-between mb-4">
                <NameMark name={m.username} className="w-10 h-10" />
                <span className="num text-sm text-muted">#{idx + 1}</span>
              </div>

              <h3 className="text-xl font-bold mb-3 break-words">{m.username}</h3>

              <dl className="space-y-2">
                <div className="flex items-center justify-between">
                  <dt className="text-sm text-muted">Points</dt>
                  <dd className="num text-lg font-bold">{m.points}</dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-sm text-muted">Solves</dt>
                  <dd className="num text-lg font-bold">{m.solveCount}</dd>
                </div>
              </dl>
            </div>
          ))}
        </div>
      </div>

      {/* RECENT SOLVES */}
      <div>
        <h2 className="display text-3xl mb-6">Recent solves</h2>

        {allSolves.length === 0 ? (
          <div className="panel text-center py-12">
            <Flag className="w-16 h-16 text-faint mx-auto mb-4" strokeWidth={1.25} />
            <p className="text-muted text-lg">No solves yet. Time to start hacking!</p>
          </div>
        ) : (
          <div className="space-y-3">
            {allSolves.slice(0, 10).map((s, i) => (
              <div key={i} className="panel p-5">
                <div className="flex justify-between items-start gap-4">
                  <div className="flex items-center gap-4 flex-1 min-w-0">
                    <CategoryMark name={s.category} className="w-10 h-10" />
                    <div className="min-w-0">
                      <p className="font-bold text-lg break-words">{s.challengeName}</p>
                      <p className="text-sm text-muted">Solved by {s.username}</p>
                    </div>
                  </div>

                  <span className="num font-bold text-lg text-ok">+{s.points}</span>
                </div>

                <div className="flex items-center gap-4 text-xs text-muted mt-4 pt-3 border-t border-line/60">
                  <span>{s.category}</span>
                  <span className="num">{new Date(s.solvedAt).toLocaleString()}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* CATEGORY SUMMARY */}
      <div>
        <h2 className="display text-3xl mb-6">Category breakdown</h2>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {categoryStats.map(([cat, count]) => (
            <div key={cat} className="panel p-5 flex justify-between items-center gap-4">
              <div className="flex items-center gap-4 min-w-0">
                <CategoryMark name={cat} className="w-10 h-10" />
                <div className="min-w-0">
                  <p className="font-bold text-lg break-words">{cat}</p>
                  <p className="text-muted text-sm">{count === 1 ? "challenge" : "challenges"}</p>
                </div>
              </div>
              <span className="display num text-4xl">{count}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

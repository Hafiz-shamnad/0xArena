"use client";

import { useState, useMemo, useCallback } from "react";
import { CheckCircle2, ChevronDown, ChevronRight, Trophy } from "lucide-react";
import { EventTimer } from "./EventTimer";
import type { EventState } from "../hooks/useEvent";
import { CategoryMark } from "./Mark";
import type { Challenge } from "../types/Challenge";
import { getDifficultyColor } from "../utils/difficultyColor";

interface ChallengeListProps {
  challenges: Challenge[];
  solvedIds: number[];
  selected: Challenge | null;
  onSelect: (c: Challenge) => void;
  eventState: EventState;
}

export default function ChallengeList({
  challenges,
  solvedIds,
  selected,
  onSelect,
  eventState,
}: ChallengeListProps) {
  // ----------------------------------------
  // MEMO: Grouped & Sorted Challenges
  // ----------------------------------------
  const grouped = useMemo(() => {
    const diffOrder = ["EASY", "MEDIUM", "HARD", "INSANE"];

    const groups: Record<string, Challenge[]> = {};

    for (const ch of challenges) {
      (groups[ch.category] ||= []).push(ch);
    }

    for (const cat of Object.keys(groups)) {
      groups[cat].sort((a, b) => {
        const aDiff = diffOrder.indexOf(a.difficulty.toUpperCase());
        const bDiff = diffOrder.indexOf(b.difficulty.toUpperCase());
        return aDiff !== bDiff ? aDiff - bDiff : b.points - a.points;
      });
    }

    return groups;
  }, [challenges]);

  // Calculate stats per category
  const categoryStats = useMemo(() => {
    const stats: Record<string, { total: number; solved: number }> = {};
    Object.entries(grouped).forEach(([cat, list]) => {
      stats[cat] = {
        total: list.length,
        solved: list.filter(c => solvedIds.includes(c.id)).length,
      };
    });
    return stats;
  }, [grouped, solvedIds]);

  // ----------------------------------------
  // Open / Close Category Groups
  // ----------------------------------------
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});

  const toggleGroup = useCallback((cat: string) => {
    setOpenGroups((prev) => ({ ...prev, [cat]: !prev[cat] }));
  }, []);

  const handleSelect = useCallback(onSelect, []);

  // ----------------------------------------
  // Challenge Row Component (Memoized)
  // ----------------------------------------
  const ChallengeRow = useCallback(
    ({ c }: { c: Challenge }) => {
      const isSelected = selected?.id === c.id;
      const isSolved = solvedIds?.includes(c.id);

      return (
        <button
          key={c.id}
          onClick={() => handleSelect(c)}
          aria-current={isSelected ? "true" : undefined}
          className={`group w-full text-left px-4 py-3.5 rounded-xl transition-colors ${
            isSelected
              ? "row-active"
              : "hover:bg-raised/60"
          }`}
        >
          {/* Top Row */}
          <div className="flex justify-between items-start mb-2 gap-3">
            <div className="flex items-center gap-2 flex-1 min-w-0">
              {isSolved && <CheckCircle2 className="flex-shrink-0 w-5 h-5 text-ok" />}
              <h3
                className={`font-semibold text-base truncate ${
                  isSolved && !isSelected ? "text-muted" : "text-ink"
                }`}
              >
                {c.name}
              </h3>
            </div>

            <span
              className={`flex-shrink-0 text-sm font-semibold ${getDifficultyColor(
                c.difficulty
              )}`}
            >
              {c.difficulty}
            </span>
          </div>

          {/* Bottom Row */}
          <div className="flex items-center justify-between gap-3">
            <span className="num text-sm text-muted">{c.points} pts</span>

            {isSolved && <span className="text-xs font-semibold text-ok">Solved</span>}
          </div>
        </button>
      );
    },
    [selected, solvedIds, handleSelect]
  );

  // ----------------------------------------
  // Render
  // ----------------------------------------
  return (
    <aside className="w-full h-full overflow-y-auto">
      {/* Header */}
      <div className="topbar p-6 border-b border-line sticky top-0 z-10">
        <h2 className="display text-2xl mb-3">Challenges</h2>

        {/* Stats Summary */}
        <div className="flex items-center gap-4 text-sm num">
          <span className="font-semibold text-muted">{challenges.length} total</span>
          <div className="w-px h-4 bg-line"></div>
          <span className="flex items-center gap-2 font-semibold text-ok">
            <CheckCircle2 className="w-4 h-4" />
            {solvedIds.length} solved
          </span>
        </div>

        <EventTimer state={eventState} className="mt-4" />
      </div>

      {/* Grouped Challenges */}
      <div className="p-3 space-y-2">
        {Object.keys(grouped).map((cat) => {
          const isOpen = openGroups[cat] ?? true;
          const list = grouped[cat];
          const stats = categoryStats[cat];
          const completionPercent = stats ? Math.round((stats.solved / stats.total) * 100) : 0;

          return (
            <div key={cat}>
              {/* Category Header */}
              <button
                className="w-full flex items-center justify-between px-3 py-3 rounded-xl hover:bg-raised/60 transition-colors"
                onClick={() => toggleGroup(cat)}
                aria-expanded={isOpen}
              >
                <div className="flex items-center gap-3 flex-1">
                  <CategoryMark name={cat} className="w-8 h-8" />
                  <div className="flex-1 text-left">
                    <div className="flex items-center gap-3">
                      <span className="text-base font-bold text-ink">{cat}</span>
                      <span className="num text-sm text-muted">
                        {stats.solved} of {stats.total}
                      </span>
                    </div>

                    {/* Progress Bar */}
                    <div className="mt-2 h-1 bg-raised rounded-full overflow-hidden">
                      <div
                        className="h-full bg-ok rounded-full transition-[width] duration-500"
                        style={{ width: `${completionPercent}%` }}
                      ></div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 pl-4">
                  {completionPercent === 100 && <Trophy className="w-5 h-5 text-gold" />}
                  {isOpen ? (
                    <ChevronDown className="w-5 h-5 text-muted" />
                  ) : (
                    <ChevronRight className="w-5 h-5 text-muted" />
                  )}
                </div>
              </button>

              {/* Challenge Items */}
              {isOpen && (
                <div className="space-y-1 pt-1 pb-3">
                  {list.map((c) => (
                    <ChallengeRow key={c.id} c={c} />
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </aside>
  );
}

"use client";

import { Emblem } from "./Brand";
import { CategoryMark } from "./Mark";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { useState, useCallback } from "react";

import type { Challenge } from "../types/Challenge";
import { getDifficultyColor } from "../utils/difficultyColor";
import ChallengeEnvironment from "./ChallengeEnvironment";
import FlagButton from "./FlagButton";
import FlagModal from "../modals/FlagModal";
import toast from "react-hot-toast";
import { BACKEND_URL } from "../utils/constants";

interface ChallengeDetailsProps {
  selected: Challenge | null;
  solvedIds: number[];
  username: string;
  refreshChallenges: () => Promise<void>;
  /** Why flags are closed, or null while they are open */
  closed: string | null;
}

export default function ChallengeDetails({
  selected,
  solvedIds,
  username,
  refreshChallenges,
  closed,
}: ChallengeDetailsProps) {
  const [flagModalOpen, setFlagModalOpen] = useState(false);

  /* -------------------------------------------
     FLAG SUBMIT HANDLER (Correct / Incorrect)
  -------------------------------------------- */
  const handleFlagSuccess = useCallback(
    async (data: any) => {
      if (data.status === "correct") {
        toast.success("Correct flag submitted!");
        await refreshChallenges();
      } else {
        toast.error("Incorrect flag");
      }
    },
    [refreshChallenges]
  );

  /* -------------------------------------------
     EMPTY STATE (NO CHALLENGE SELECTED)
  -------------------------------------------- */
  if (!selected) {
    return (
      <section className="flex-1 flex flex-col items-center justify-center">
        <div className="text-center space-y-6 max-w-md">
          <Emblem className="h-28 mx-auto" />

          <div>
            <h3 className="display text-3xl mb-3">Select a challenge</h3>
            <p className="text-muted text-lg">
              Choose a challenge from the list to begin your hacking journey
            </p>
          </div>

          <div className="pt-4">
            <div className="tag px-4 py-2 text-sm">
              <ArrowLeft className="w-4 h-4" />
              <span>Browse challenges on the left</span>
            </div>
          </div>
        </div>
      </section>
    );
  }

  /* -------------------------------------------
     SELECTED CHALLENGE DATA
  -------------------------------------------- */
  const { id, name, description, difficulty, category, points, hasContainer } =
    selected;

  const isSolved = solvedIds.includes(id);

  return (
    <section className="flex-1 overflow-y-auto">
      {/* HEADER */}
      <header className="border-b border-line">
        <div className="max-w-6xl mx-auto px-5 md:px-8 py-8 md:py-10">
          <div className="flex flex-col md:flex-row items-start justify-between gap-5 md:gap-8 mb-8">
            {/* Challenge Flag & Title */}
            <div className="flex-1 min-w-0 w-full space-y-4">
              <div className="flex items-center gap-4">
                <CategoryMark name={category} className="w-12 h-12 md:w-16 md:h-16" />

                <div className="flex-1 min-w-0">
                  <h1 className="display text-3xl md:text-5xl">{name}</h1>
                </div>
              </div>

              <p className="text-muted text-lg leading-relaxed md:pl-20 max-w-[75ch] whitespace-pre-line">
                {description}
              </p>
            </div>

            {/* Solved Badge */}
            {isSolved && (
              <div className="flex-shrink-0 flex items-center gap-3 note-ok font-semibold px-5 py-3">
                <CheckCircle2 className="w-6 h-6" />
                <span className="text-lg">Completed</span>
              </div>
            )}
          </div>

          {/* Metadata Cards */}
          <dl className="panel grid grid-cols-2 md:grid-cols-4 gap-px overflow-hidden bg-line">
            <Fact label="Difficulty" value={difficulty} tone={getDifficultyColor(difficulty)} />
            <Fact label="Points" value={points} />
            <Fact label="Category" value={category} />
            <Fact
              label="Status"
              value={isSolved ? "Solved" : "Unsolved"}
              tone={isSolved ? "text-ok" : "text-ink"}
            />
          </dl>
        </div>
      </header>

      {/* MAIN CONTENT */}
      <div className="max-w-6xl mx-auto px-5 md:px-8 py-8 md:py-10 space-y-10">
        {/* Challenge Environment */}
        {hasContainer && (
          <div className="space-y-6">
            <h2 className="display text-2xl">Challenge environment</h2>

            <div className="panel p-5 md:p-8">
              <ChallengeEnvironment challenge={selected} />
            </div>
          </div>
        )}

        {/* Flag Submit */}
        <div className="space-y-6">
          <h2 className="display text-2xl">Submit your flag</h2>

          <div className="panel p-5 md:p-8 space-y-6">
            {isSolved && (
              <div className="note-ok flex items-center gap-3 px-6 py-4">
                <CheckCircle2 className="w-6 h-6 flex-shrink-0" />
                <div>
                  <p className="font-bold text-lg">Challenge completed</p>
                  <p className="text-sm text-ink">You've already solved this challenge</p>
                </div>
              </div>
            )}

            <div className="flex flex-col items-center gap-4">
              <FlagButton
                disabled={isSolved || closed !== null}
                label={isSolved ? "Flag submitted" : closed ? "Flags are closed" : "Submit flag"}
                onClick={() => setFlagModalOpen(true)}
              />

              {!isSolved && closed && <p className="text-muted text-sm">{closed}</p>}

              {!isSolved && !closed && (
                <p className="text-muted text-sm">
                  Found the flag? Submit it to earn{" "}
                  <span className="text-ink font-bold num">{points} points</span>
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Flag Modal */}
      <FlagModal
        open={flagModalOpen}
        onClose={() => setFlagModalOpen(false)}
        onSuccess={handleFlagSuccess}
        username={username}
        challengeId={id}
        backendUrl={BACKEND_URL}
      />
    </section>
  );
}

function Fact({
  label,
  value,
  tone = "text-ink",
}: {
  label: string;
  value: string | number;
  tone?: string;
}) {
  return (
    <div className="bg-panel p-5">
      <dt className="text-sm text-muted mb-1">{label}</dt>
      <dd className={`num text-xl font-bold break-words ${tone}`}>{value}</dd>
    </div>
  );
}

"use client";

import { useMemo, useState } from "react";
import { ChevronDown, ChevronUp, Search } from "lucide-react";
import { NameMark } from "../../components/Mark";
import type { Team } from "../types/Team";

interface Props {
  teams: Team[];
  loading: boolean;
  openConfirm: (
    title: string,
    message: string,
    onConfirm: () => Promise<void>,
    variant?: "danger" | "warning" | "success"
  ) => void;

  openInput: (
    title: string,
    message: string,
    label: string,
    onConfirm: (value: string) => Promise<void>
  ) => void;

  onTemporaryBan: (id: number, minutes: number) => Promise<void>;
  onPermanentBan: (id: number) => Promise<void>;
  onUnban: (id: number) => Promise<void>;
  onPenalty: (id: number, points: number) => Promise<void>;
}


export default function TeamManager({
  teams,
  loading,
  openConfirm,
  openInput,
  onTemporaryBan,
  onPermanentBan,
  onUnban,
  onPenalty,
}: Props) {
  const [expandedTeamId, setExpandedTeamId] = useState<number | null>(null);
  const [search, setSearch] = useState("");

  const toggleTeamExpand = (teamId: number) => {
    setExpandedTeamId((prev) => (prev === teamId ? null : teamId));
  };

  const filteredTeams = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return teams;
    return teams.filter((t) => t.name.toLowerCase().includes(term));
  }, [teams, search]);

  return (
    <section className="space-y-8">
      {/* Title */}
      <h2 className="display text-3xl">
        Team management
      </h2>

      {/* Search Bar */}
      <div
        className="field flex items-center px-3 py-2 w-full md:w-96"
      >
        <Search className="w-4 h-4 text-faint mr-2" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search teams"
          placeholder="Search teams"
          className="bg-transparent outline-none text-ink w-full placeholder:text-faint"
        />
      </div>

      {/* Loading / Empty */}
      {loading && teams.length === 0 && (
        <p className="text-muted">Loading teams…</p>
      )}

      {!loading && filteredTeams.length === 0 && (
        <p className="text-muted">No teams matched your search.</p>
      )}

      {/* Team Cards */}
      <div className="grid gap-6">
        {filteredTeams.map((team) => (
          <div
            key={team.id}
            className="panel p-5"
          >
            {/* Header */}
            <div
              className="flex justify-between items-center cursor-pointer pb-2"
              onClick={() => toggleTeamExpand(team.id)}
            >
              <div>
                <h3 className="font-bold text-lg flex items-center gap-3">
                  <NameMark name={team.name} className="w-7 h-7" />
                  {team.name}
                </h3>

                <p className="num text-sm text-muted mt-1">
                  <span className="text-ink font-semibold">
                    {team.totalScore ?? 0}
                  </span>{" "}
                  points,{" "}
                  <span className="text-ink font-semibold">
                    {team.solvedCount ?? 0}
                  </span>{" "}
                  solves
                </p>
              </div>

              {expandedTeamId === team.id ? (
                <ChevronUp className="w-6 h-6 text-ink" />
              ) : (
                <ChevronDown className="w-6 h-6 text-faint" />
              )}
            </div>

            {/* Expanded Section */}
            {expandedTeamId === team.id && (
              <div className="mt-4 pt-4 border-t border-line space-y-4">
                {/* Members */}
                <div>
                  <p className="text-sm text-muted mb-2">Members</p>
                  <div className="flex flex-wrap gap-2">
                    {team.members?.length ? (
                      team.members.map((m) => (
                        <span
                          key={m.id}
                          className="tag px-3 py-1 text-sm"
                        >
                          {m.username}
                        </span>
                      ))
                    ) : (
                      <span className="text-faint text-sm">
                        No members assigned
                      </span>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex flex-wrap gap-3 mt-3">
                  {/* TEMP BAN (danger) */}
                  <button
                    onClick={() =>
                      openInput(
                        "Temporary Ban",
                        "Enter ban duration in minutes:",
                        "Minutes",
                        (value) => onTemporaryBan(team.id, Number(value) || 0)
                      )
                    }
                    className="btn btn-alert px-4 py-2"
                  >
                    Temporary ban
                  </button>

                  {/* PERMANENT BAN (danger strong) */}
                  <button
                    onClick={() =>
                      openConfirm(
                        "Permanent Ban",
                        "Permanently ban this team?",
                        () => onPermanentBan(team.id),
                        "danger"
                      )
                    }
                    className="btn btn-alert-fill px-4 py-2"
                  >
                    Permanent ban
                  </button>

                  {/* UNBAN (success) */}
                  <button
                    onClick={() =>
                      openConfirm(
                        "Unban Team",
                        "Remove the ban for this team?",
                        () => onUnban(team.id)
                      )
                    }
                    className="btn btn-quiet px-4 py-2"
                  >
                    Unban
                  </button>

                  {/* PENALTY (warning) */}
                  <button
                    onClick={() =>
                      openInput(
                        "Apply Penalty",
                        "Enter penalty points:",
                        "Points",
                        (value) => onPenalty(team.id, Number(value) || 0)
                      )
                    }
                    className="btn btn-quiet px-4 py-2"
                  >
                    Penalty
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

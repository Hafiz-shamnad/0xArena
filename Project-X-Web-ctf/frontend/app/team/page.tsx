"use client";

import { NameMark, Loader } from "../components/Mark";
import { useEffect, useState, useCallback } from "react";
import { RefreshCw, Trophy, Plus, LogIn, Check } from "lucide-react";
import { apiFetch } from "@/app/lib/api";
import TeamInsights from "../components/TeamInsights";
import type { Member } from "../components/TeamInsights";

interface Team {
  id: number;
  name: string;
  joinCode?: string;
  totalPoints?: number;
  members?: Member[];
}

export default function TeamPage() {
  const [team, setTeam] = useState<Team | null>(null);
  const [teamName, setTeamName] = useState("");
  const [joinCode, setJoinCode] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  /* ---------------------------------------------
   * SHOW SUCCESS (auto hide)
   * --------------------------------------------- */
  const showSuccess = useCallback((msg: string) => {
    setSuccess(msg);
    setTimeout(() => setSuccess(null), 2500);
  }, []);

  /* ---------------------------------------------
   * FETCH MY TEAM
   * --------------------------------------------- */
  const fetchMyTeam = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const res = await apiFetch("/team/me");

      if (!res.team || res.error) {
        setTeam(null);
      } else {
        const t = res.team;
        setTeam({
          id: t.id,
          name: t.name,
          joinCode: t.joinCode,
          totalPoints: t.totalPoints ?? 0,
          members: t.members || [],
        });
      }
    } catch {
      setError("Failed to load team.");
      setTeam(null);
    } finally {
      setLoading(false);
    }
  }, []);

  /* ---------------------------------------------
   * CREATE TEAM
   * --------------------------------------------- */
  const createTeam = useCallback(async () => {
    if (!teamName.trim()) return setError("Team name required.");

    setSaving(true);
    setError(null);

    try {
      const res = await apiFetch("/team/create", {
        method: "POST",
        json: { name: teamName },
      });

      if (res.error) setError(res.error);
      else {
        setTeamName("");
        showSuccess("Team created.");
        fetchMyTeam();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Server error.");
    } finally {
      setSaving(false);
    }
  }, [teamName, fetchMyTeam, showSuccess]);

  /* ---------------------------------------------
   * JOIN TEAM
   * --------------------------------------------- */
  const joinTeam = useCallback(async () => {
    if (!joinCode.trim()) return setError("Join code required.");

    setSaving(true);
    setError(null);

    try {
      const res = await apiFetch("/team/join", {
        method: "POST",
        json: { joinCode },
      });

      if (res.error) setError(res.error);
      else {
        setJoinCode("");
        showSuccess("Joined team.");
        fetchMyTeam();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Server error.");
    } finally {
      setSaving(false);
    }
  }, [joinCode, fetchMyTeam, showSuccess]);

  /* ---------------------------------------------
   * COPY JOIN CODE
   * --------------------------------------------- */
  const copyJoin = useCallback(() => {
    if (!team?.joinCode) return;
    navigator.clipboard.writeText(team.joinCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 1000);
  }, [team]);

  /* ---------------------------------------------
   * LOAD TEAM ON MOUNT
   * --------------------------------------------- */
  useEffect(() => {
    fetchMyTeam();
  }, [fetchMyTeam]);

  /* ---------------------------------------------
   * LOADING
   * --------------------------------------------- */
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader label="Loading team" />
      </div>
    );
  }

  /* ---------------------------------------------
   * MAIN RENDER
   * --------------------------------------------- */
  return (
    <div className="min-h-screen text-ink p-6">
      <div className="max-w-5xl mx-auto">
        {/* SUCCESS */}
        {success && (
          <div role="status" className="note-ok mb-5 p-3 flex items-center gap-2">
            <Check className="w-5 h-5" />
            {success}
          </div>
        )}

        {/* ERROR */}
        {error && (
          <div role="alert" className="note-alert mb-5 p-3">
            {error}
          </div>
        )}

        {/* TEAM EXISTS */}
        {team ? (
          <>
            {/* TEAM CARD */}
            <div className="panel p-6 mb-10">
              {/* Header */}
              <div className="flex justify-between items-center gap-4 mb-4">
                <h1 className="display text-3xl flex items-center gap-4 min-w-0">
                  <NameMark name={team.name} className="w-12 h-12" />
                  {team.name}
                </h1>

                <button onClick={fetchMyTeam} aria-label="Refresh team" className="btn btn-quiet p-2">
                  <RefreshCw className="w-5 h-5" />
                </button>
              </div>

              {/* Points */}
              <div className="flex items-center gap-2 mb-4">
                <Trophy className="w-6 h-6 text-gold" />
                <p className="num text-lg font-semibold">{team.totalPoints} pts</p>
              </div>

              {/* Join Code */}
              {team.joinCode && (
                <div className="flex items-center gap-3 mt-2">
                  <span className="text-muted text-sm">Join code</span>
                  <code className="px-3 py-1 rounded-lg bg-page border border-line font-mono font-semibold">
                    {team.joinCode}
                  </code>
                  <button onClick={copyJoin} className="btn btn-quiet px-3 py-1">
                    {copied ? "Copied" : "Copy"}
                  </button>
                </div>
              )}
            </div>

            {/* Members & Leaderboard */}
            <TeamInsights members={team.members || []} />
          </>
        ) : (
          /* ---------------------------------------------
           * NO TEAM — JOIN OR CREATE
           * --------------------------------------------- */
          <div className="text-center mt-20 space-y-10">
            <h2 className="display text-3xl">Join or create a team</h2>

            <div className="grid sm:grid-cols-2 gap-8">
              {/* Create Team */}
              <div className="panel p-6">
                <h3 className="font-bold text-xl mb-3 flex items-center gap-2">
                  <Plus className="w-5 h-5 text-faint" /> Create team
                </h3>

                <input
                  aria-label="Team name"
                  placeholder="Team name"
                  value={teamName}
                  onChange={(e) => setTeamName(e.target.value)}
                  className="field w-full p-3 mb-3"
                />

                <button
                  disabled={!teamName.trim() || saving}
                  onClick={createTeam}
                  className="btn btn-primary w-full py-3"
                >
                  {saving ? "Creating…" : "Create team"}
                </button>
              </div>

              {/* Join Team */}
              <div className="panel p-6">
                <h3 className="font-bold text-xl mb-3 flex items-center gap-2">
                  <LogIn className="w-5 h-5 text-faint" /> Join team
                </h3>

                <input
                  aria-label="Join code"
                  placeholder="Join code"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value)}
                  className="field w-full p-3 mb-3 font-mono"
                />

                <button
                  disabled={!joinCode.trim() || saving}
                  onClick={joinTeam}
                  className="btn btn-primary w-full py-3"
                >
                  {saving ? "Joining…" : "Join team"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

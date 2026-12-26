"use client";

import { Emblem } from "../../components/Brand";
import { memo } from "react";


interface AdminHeaderProps {
  challengeCount: number;
  teamCount: number;
}

function AdminHeaderComponent({ challengeCount, teamCount }: AdminHeaderProps) {
  const stats = [
    { label: "Challenges", count: challengeCount },
    { label: "Teams", count: teamCount },
  ];

  return (
    <header className="max-w-7xl mx-auto px-6 py-6 flex justify-between items-center select-none">
      {/* LEFT — FLAG + TITLE */}
      <div className="flex items-center gap-4">
        <Emblem className="h-14" />

        <div>
          <h1 className="display text-2xl">Admin panel</h1>
          <p className="text-sm text-muted">Challenges, teams and announcements</p>
        </div>
      </div>

      {/* RIGHT — STATS */}
      <div className="hidden md:flex items-center gap-4">
        {stats.map((s) => (
          <div key={s.label} className="tag px-4 py-2 text-sm">
            <span className="text-muted">{s.label}</span>
            <span className="num font-bold">{s.count}</span>
          </div>
        ))}
      </div>
    </header>
  );
}

export default memo(AdminHeaderComponent);

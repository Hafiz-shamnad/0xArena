"use client";

import { Clock, Lock } from "lucide-react";

interface BanScreenProps {
  type: "temp" | "perm";
  timer?: string;
}

export default function BanScreen({ type, timer }: BanScreenProps) {
  const isTemp = type === "temp";

  const title = isTemp ? "Temporary ban" : "Permanent ban";
  const Icon = isTemp ? Clock : Lock;
  const message = isTemp
    ? "Your team violated rules. You may try again after the timer."
    : "Your team is permanently banned. Contact an administrator.";

  const handleButtonClick = () => {
    if (isTemp) {
      window.location.reload();
    } else {
      window.location.href = "/contact-admin";
    }
  };

  const ButtonText = isTemp ? "Refresh" : "Contact admin";

  return (
    <div className="min-h-screen flex items-center justify-center text-ink">
      {/* Card */}
      <div className="panel border-alert-fill p-10 max-w-lg flex flex-col items-center">
        <Icon className="w-20 h-20 text-alert mb-4" strokeWidth={1.5} />

        <h1 className="display text-4xl mb-3 text-center">{title}</h1>

        <p className="text-base text-muted text-center leading-relaxed px-4">{message}</p>

        {/* Timer */}
        {isTemp && timer && (
          <div className="mt-8 px-8 py-4 bg-page border border-line rounded-xl">
            <div className="text-6xl font-mono font-semibold num text-alert">{timer}</div>
          </div>
        )}

        <button onClick={handleButtonClick} className="btn btn-alert mt-8 w-full px-6 py-3 text-base">
          {ButtonText}
        </button>
      </div>
    </div>
  );
}

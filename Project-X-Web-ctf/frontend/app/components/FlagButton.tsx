"use client";

interface FlagButtonProps {
  disabled: boolean;
  label: string;
  onClick: () => void;
}

export default function FlagButton({ disabled, label, onClick }: FlagButtonProps) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      aria-disabled={disabled}
      className="btn btn-primary w-full px-8 py-5 text-lg"
    >
      {label}
    </button>
  );
}

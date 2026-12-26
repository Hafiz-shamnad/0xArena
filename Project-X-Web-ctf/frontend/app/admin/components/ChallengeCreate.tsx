"use client";

import { useCallback, useState } from "react";
import type { Challenge } from "../types/Challenge";

/* --------------------------------------------------------
   Reusable Form Field Component (Memoized)
--------------------------------------------------------- */
const Field = ({
  label,
  children,
}: {
  /** Shown when editing, where filled-in fields hide their placeholder */
  label?: string | false;
  children: React.ReactNode;
}) => (
  <div className="w-full">
    {label && <p className="text-sm font-semibold text-muted mb-1.5">{label}</p>}
    {children}
  </div>
);

const EMPTY = {
  name: "",
  description: "",
  category: "",
  difficulty: "Easy",
  points: 100,
  flag: "",
  imageName: "",
  released: false,
  file: null as File | null,
};

export default function ChallengeCreate({
  onCreate,
  editing,
  onCancel,
}: {
  /** Gets the filled-in form; also used for saving an edit */
  onCreate: (fd: FormData) => Promise<void>;
  /** Edit this challenge instead of creating one */
  editing?: Challenge;
  onCancel?: () => void;
}) {
  const [removeFile, setRemoveFile] = useState(false);
  const [loading, setLoading] = useState(false);
  // File inputs can't be cleared through state, so a new key remounts it
  const [fileKey, setFileKey] = useState(0);

  const [form, setForm] = useState({
    ...EMPTY,
    ...(editing && {
      name: editing.name,
      description: editing.description ?? "",
      category: editing.category,
      difficulty: editing.difficulty,
      points: editing.points,
      imageName: editing.imageName ?? "",
    }),
  });

  /* --------------------------------------------------------
     SAFE FORM UPDATER
  --------------------------------------------------------- */
  const update = useCallback(
    (key: string, value: any) => {
      setForm((prev) => ({
        ...prev,
        [key]: value,
      }));
    },
    []
  );

  /* --------------------------------------------------------
     SUBMIT HANDLER (Memoized)
  --------------------------------------------------------- */
  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!form.name.trim()) return;

      setLoading(true);

      try {
        const fd = new FormData();
        fd.append("name", form.name);
        fd.append("description", form.description);
        fd.append("category", form.category);
        fd.append("difficulty", form.difficulty);
        fd.append("points", String(form.points));
        fd.append("flag", form.flag);
        fd.append("imageName", form.imageName);
        if (editing) fd.append("removeFile", String(removeFile));
        else fd.append("released", String(form.released));

        if (form.file) fd.append("file", form.file);

        await onCreate(fd);

        // Reset form
        if (editing) return;
        setForm(EMPTY);
        setFileKey((k) => k + 1);
      } catch {
        // The admin panel shows the reason; keep the form filled in
      } finally {
        setLoading(false);
      }
    },
    [form, onCreate, editing, removeFile]
  );

  /* --------------------------------------------------------
     JSX
  --------------------------------------------------------- */

  return (
    <form
      onSubmit={handleSubmit}
      className={editing ? "p-6 sm:p-8 space-y-5" : "panel p-8 space-y-5"}
    >
      {/* TITLE */}
      <h2 className="display text-2xl">
        {editing ? "Edit challenge" : "Create a new challenge"}
      </h2>

      {/* NAME */}
      <Field label={editing && "Name"}>
        <input
          type="text"
          aria-label="Challenge name"
          placeholder="Challenge name"
          value={form.name}
          onChange={(e) => update("name", e.target.value)}
          className="w-full p-3 field"
          required
        />
      </Field>

      {/* DESCRIPTION */}
      <Field label={editing && "Description"}>
        <textarea
          aria-label="Description"
          placeholder="Description"
          value={form.description}
          onChange={(e) => update("description", e.target.value)}
          className="w-full p-3 field"
          rows={4}
        />
      </Field>

      {/* ROW OF 3 */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* CATEGORY */}
        <Field label={editing && "Category"}>
          <input
            type="text"
            aria-label="Category"
            placeholder="Category"
            value={form.category}
            onChange={(e) => update("category", e.target.value)}
            className="w-full p-3 field"
          />
        </Field>

        {/* DIFFICULTY */}
        <Field label={editing && "Difficulty"}>
          <select
            aria-label="Difficulty"
            value={form.difficulty}
            onChange={(e) => update("difficulty", e.target.value)}
            className="w-full p-3 field"
          >
            <option>Easy</option>
            <option>Medium</option>
            <option>Hard</option>
            <option>Insane</option>
          </select>
        </Field>

        {/* POINTS */}
        <Field label={editing && "Points"}>
          <input
            type="number"
            aria-label="Points"
            placeholder="Points"
            value={form.points}
            onChange={(e) => update("points", Number(e.target.value))}
            className="w-full p-3 field"
            min={0}
          />
        </Field>
      </div>

      {/* FLAG */}
      <Field label={editing && "New flag"}>
        <input
          type="text"
          aria-label="Flag"
          placeholder={editing ? "Leave empty to keep the current flag" : "Flag, e.g. FLAG{...}"}
          value={form.flag}
          onChange={(e) => update("flag", e.target.value)}
          className="w-full p-3 field"
        />
      </Field>

      {/* IMAGE NAME */}
      <Field label={editing && "Docker image"}>
        <input
          type="text"
          aria-label="Docker image name"
          placeholder="Docker image name (optional)"
          value={form.imageName}
          onChange={(e) => update("imageName", e.target.value)}
          className="w-full p-3 field"
        />
      </Field>

      {/* FILE + RELEASE */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <input
          key={fileKey}
          type="file"
          aria-label="Challenge file"
          onChange={(e) => update("file", e.target.files?.[0] || null)}
          className="field text-sm p-2 max-w-full"
        />

        {!editing && (
          <label className="flex items-center gap-2 text-ink">
            <input
              type="checkbox"
              checked={form.released}
              onChange={(e) => update("released", e.target.checked)}
              className="w-4 h-4 accent-signal"
            />
            Release immediately
          </label>
        )}

        {editing?.filePath && (
          <label className="flex items-center gap-2 text-ink text-sm">
            <input
              type="checkbox"
              checked={removeFile}
              disabled={!!form.file}
              onChange={(e) => setRemoveFile(e.target.checked)}
              className="w-4 h-4 accent-signal"
            />
            <span className="break-all">
              Remove current file ({editing.filePath.split("/").pop()?.replace(/^[0-9a-f]{32}-/, "")})
            </span>
          </label>
        )}
      </div>

      {editing && (
        <p className="text-sm text-muted">
          New points also change the score of teams that already solved this. A new flag keeps
          their solves, and a new file replaces the current one.
        </p>
      )}

      {/* SUBMIT */}
      {editing ? (
        <div className="flex justify-end gap-3">
          <button type="button" onClick={onCancel} className="btn btn-quiet px-6 py-3">
            Cancel
          </button>
          <button type="submit" disabled={loading} className="btn btn-primary px-6 py-3">
            {loading ? "Saving…" : "Save changes"}
          </button>
        </div>
      ) : (
        <button
          type="submit"
          disabled={loading}
          className="btn btn-primary w-full py-3"
        >
          {loading ? "Creating…" : "Create challenge"}
        </button>
      )}
    </form>
  );
}

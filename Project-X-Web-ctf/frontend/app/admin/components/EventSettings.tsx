"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "../../lib/api";
import { EventTimer } from "../../components/EventTimer";
import { EVENT_CHANGED, useEvent } from "../../hooks/useEvent";

const EMPTY = { name: "", startAt: "", endAt: "", freezeAt: "" };

/** ISO time to the local value a datetime-local field wants */
function toField(iso: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

const toIso = (value: string) => (value ? new Date(value).toISOString() : null);

export default function EventSettings({
  showSuccess,
  showError,
  onRemove,
}: {
  showSuccess: (msg: string) => void;
  showError: (msg: string) => void;
  /** Asks first, then runs the given action */
  onRemove: (action: () => Promise<void>) => void;
}) {
  const state = useEvent();
  const { event, status } = state;
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm(
      event
        ? {
            name: event.name,
            startAt: toField(event.startAt),
            endAt: toField(event.endAt),
            freezeAt: toField(event.freezeAt),
          }
        : EMPTY
    );
  }, [event]);

  const set = (key: keyof typeof EMPTY) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch("/admin/event", {
        method: "PUT",
        json: {
          name: form.name,
          startAt: toIso(form.startAt),
          endAt: toIso(form.endAt),
          freezeAt: toIso(form.freezeAt),
        },
      });
      window.dispatchEvent(new Event(EVENT_CHANGED));
      showSuccess("Event saved");
    } catch (err) {
      showError(err instanceof Error ? err.message : "Failed to save the event");
    } finally {
      setSaving(false);
    }
  };

  const remove = () =>
    onRemove(async () => {
      try {
        await apiFetch("/admin/event", { method: "DELETE" });
        window.dispatchEvent(new Event(EVENT_CHANGED));
        showSuccess("Event removed");
      } catch {
        showError("Failed to remove the event");
      }
    });

  const label = "block text-sm font-semibold text-muted mb-1.5";

  return (
    <form onSubmit={save} className="panel p-5 sm:p-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="display text-2xl">Event timer</h2>
        <EventTimer state={state} />
      </div>

      {state.loaded && status === "none" && (
        <p className="note-info px-5 py-4">
          No event is set, so challenges and flags are always open.
        </p>
      )}

      <div>
        <label htmlFor="event-name" className={label}>Event name</label>
        <input
          id="event-name"
          value={form.name}
          onChange={set("name")}
          maxLength={80}
          required
          placeholder="e.g. 0xArena Winter CTF"
          className="field w-full p-3"
        />
      </div>

      <div className="grid sm:grid-cols-3 gap-4">
        <div>
          <label htmlFor="event-start" className={label}>Starts</label>
          <input id="event-start" type="datetime-local" required value={form.startAt} onChange={set("startAt")} className="field w-full p-3" />
        </div>
        <div>
          <label htmlFor="event-end" className={label}>Ends</label>
          <input id="event-end" type="datetime-local" required value={form.endAt} onChange={set("endAt")} className="field w-full p-3" />
        </div>
        <div>
          <label htmlFor="event-freeze" className={label}>Freeze scores (optional)</label>
          <input id="event-freeze" type="datetime-local" value={form.freezeAt} onChange={set("freezeAt")} className="field w-full p-3" />
        </div>
      </div>

      <p className="text-sm text-muted max-w-[75ch]">
        Times are in your time zone ({Intl.DateTimeFormat().resolvedOptions().timeZone}). Players
        can&apos;t see challenges before the start or submit flags after the end. During a freeze
        only admins see live scores.
      </p>

      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={saving || !state.loaded} className="btn btn-primary px-6 py-3">
          {saving ? "Saving…" : "Save event"}
        </button>
        {event && (
          <button type="button" onClick={remove} className="btn btn-alert px-6 py-3">
            Remove event
          </button>
        )}
      </div>
    </form>
  );
}

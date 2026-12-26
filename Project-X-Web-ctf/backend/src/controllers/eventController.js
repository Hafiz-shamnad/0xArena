import prisma from "../config/db.js";
import { broadcast } from "../lib/ws/ws.js";
import { getEventState } from "../services/eventService.js";

const SLUG = "current";

/** GET /api/event */
export async function getEvent(req, res) {
  try {
    const { event, status, frozen } = await getEventState();

    return res.json({
      event: event && {
        name: event.name,
        startAt: event.startAt,
        endAt: event.endAt,
        freezeAt: event.freezeAt,
      },
      status,
      frozen,
      seesLiveScores: req.user?.role === "admin",
      now: new Date(), // lets the browser correct a wrong clock
    });
  } catch (err) {
    console.error("getEvent error:", err);
    return res.status(500).json({ error: "Failed to load the event" });
  }
}

const parseDate = (value) => {
  const date = typeof value === "string" ? new Date(value) : new Date(NaN);
  return isNaN(date) ? null : date;
};

/** PUT /api/admin/event */
export async function saveEvent(req, res) {
  try {
    const { name, startAt, endAt, freezeAt } = req.body ?? {};

    const cleanName = typeof name === "string" ? name.trim() : "";
    const start = parseDate(startAt);
    const end = parseDate(endAt);
    const freeze = freezeAt ? parseDate(freezeAt) : null;

    const problem =
      !cleanName || cleanName.length > 80 ? "Enter an event name of up to 80 characters."
      : !start || !end ? "Enter a start and an end time."
      : end <= start ? "The end must be after the start."
      : freezeAt && !freeze ? "The freeze time is not valid."
      : freeze && (freeze <= start || freeze >= end) ? "The freeze must be between the start and the end."
      : null;
    if (problem) return res.status(400).json({ error: problem });

    const data = { name: cleanName, startAt: start, endAt: end, freezeAt: freeze };
    const current = await prisma.event.findFirst({ orderBy: { id: "desc" }, select: { id: true } });
    const event = current
      ? await prisma.event.update({ where: { id: current.id }, data })
      : await prisma.event.create({ data: { ...data, slug: SLUG } });

    broadcast({ type: "event" });
    return res.json({ ok: true, event });
  } catch (err) {
    console.error("saveEvent error:", err);
    return res.status(500).json({ error: "Failed to save the event" });
  }
}

/** DELETE /api/admin/event: back to an arena that is always open */
export async function removeEvent(req, res) {
  try {
    await prisma.event.deleteMany();
    broadcast({ type: "event" });
    return res.json({ ok: true });
  } catch (err) {
    console.error("removeEvent error:", err);
    return res.status(500).json({ error: "Failed to remove the event" });
  }
}

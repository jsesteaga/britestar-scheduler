import { getAvailability, getTimeOff, saveAvailability, saveTimeOff } from "../data/scheduleStore";
import { getWorkers } from "../data/workers";
import type { Availability, Day, DayAvailability, TimeOffRequest } from "../types";
import { DAYS, getMondayOfWeek, toISODate } from "../utils/week";

/**
 * DEV-ONLY: open the app with ?seed=availability to fill the manager's
 * Availability view with a full roster — every real bartender gets a weekly
 * pattern, and a few get time off this week and next (dates worked out from
 * today, so they always land in the weeks you're looking at). Re-running it
 * replaces its own entries (ids start with "seedav-"), nothing else.
 */
export function seedAvailability(): void {
  const now = new Date().toISOString();
  const pattern = (off: Day[], notes: Partial<Record<Day, string>> = {}) =>
    Object.fromEntries(DAYS.map((d) => [d, { available: !off.includes(d), note: notes[d] ?? "" }])) as Record<
      Day,
      DayAvailability
    >;

  // Varied, realistic-looking weekly patterns, handed out in roster order.
  const patterns: Record<Day, DayAvailability>[] = [
    pattern([], { Mon: "after 5pm", Tue: "after 5pm" }),
    pattern(["Sun"]),
    pattern(["Mon", "Tue"], { Fri: "close only", Sat: "close only" }),
    pattern([], { Wed: "until 9pm" }),
    pattern(["Sat", "Sun"], { Thu: "after 6pm" }),
    pattern(["Wed"]),
    pattern(["Mon", "Wed", "Fri"], { Sat: "open only" }),
    pattern([], { Sun: "before 6pm" }),
    pattern(["Thu"], { Fri: "after 8pm", Sat: "after 8pm" }),
    pattern(["Tue", "Thu"]),
    pattern([], {}),
    pattern(["Mon", "Tue", "Wed", "Thu"], { Fri: "security", Sat: "security" }),
  ];

  const roster = getWorkers().filter((w) => !w.username.startsWith("test"));
  const availability: Availability[] = roster.map((w, i) => ({
    id: `seedav-a${i}`,
    workerId: w.id,
    days: patterns[i % patterns.length],
    submittedAt: now,
  }));
  const seeded = new Set(availability.map((a) => a.workerId));
  saveAvailability([...getAvailability().filter((a) => !seeded.has(a.workerId)), ...availability]);

  // Time off in this week and next, relative to today.
  const thisMon = getMondayOfWeek(0);
  const day = (weekOffset: number, dayIndex: number) => {
    const d = new Date(thisMon);
    d.setDate(d.getDate() + weekOffset * 7 + dayIndex);
    return toISODate(d);
  };
  const who = (i: number) => roster[i % roster.length]?.id;
  const timeOff: TimeOffRequest[] = [
    { id: "seedav-t1", workerId: who(1), startDate: day(0, 3), endDate: day(0, 4), reason: "Family trip", status: "approved" },
    { id: "seedav-t2", workerId: who(4), startDate: day(0, 5), endDate: day(0, 5), reason: "Wedding", status: "approved" },
    { id: "seedav-t3", workerId: who(7), startDate: day(0, 1), endDate: day(0, 1), reason: "Dentist", status: "pending" },
    { id: "seedav-t4", workerId: who(2), startDate: day(1, 0), endDate: day(1, 2), reason: "Vacation", status: "approved" },
    { id: "seedav-t5", workerId: who(9), startDate: day(1, 4), endDate: day(1, 6), status: "pending" },
    { id: "seedav-t6", workerId: who(5), startDate: day(0, 6), endDate: day(1, 1), reason: "Out of town", status: "approved" },
  ].filter((r): r is TimeOffRequest => !!r.workerId) as TimeOffRequest[];
  saveTimeOff([...getTimeOff().filter((r) => !r.id.startsWith("seedav-")), ...timeOff]);
}

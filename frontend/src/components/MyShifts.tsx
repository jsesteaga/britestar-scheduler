import type { Shift, Worker } from "../types";
import { fromISODate, mondayKeyFor, relativeDayLabel } from "../utils/week";

export type MyShiftsAction = "coverage" | "swap" | "timeoff" | "availability";

type MyShiftsProps = {
  me: Worker;
  workers: Worker[];
  /** This bartender's shifts from today on, soonest first. */
  upcoming: Shift[];
  todayISO: string;
  isFinalized: (isoDate: string) => boolean;
  /** Shifts this bartender has already put up for grabs. */
  offeredShiftIds: Set<string>;
  onOpenDay: (isoDate: string) => void;
  onAction: (action: MyShiftsAction) => void;
};

/**
 * Phones: a bartender's own shifts as a plain, big-text list ("when do I
 * work?" without decoding initials on the week grid), plus the request
 * buttons that act on them. Only finalized weeks are listed, since a draft
 * week can still change.
 */
export function MyShifts({
  me,
  workers,
  upcoming,
  todayISO,
  isFinalized,
  offeredShiftIds,
  onOpenDay,
  onAction,
}: MyShiftsProps) {
  const finalized = upcoming.filter((s) => isFinalized(s.date));
  const draftCount = upcoming.length - finalized.length;
  const thisWeekKey = mondayKeyFor(todayISO);
  const today = finalized.filter((s) => s.date === todayISO);
  const thisWeek = finalized.filter((s) => s.date !== todayISO && mondayKeyFor(s.date) === thisWeekKey);
  const later = finalized.filter((s) => mondayKeyFor(s.date) !== thisWeekKey);

  const coworkersOf = (shift: Shift) =>
    shift.workerIds
      .filter((id) => id !== me.id)
      .map((id) => workers.find((w) => w.id === id)?.name)
      .filter((name): name is string => Boolean(name));

  function renderShift(shift: Shift, big = false) {
    const date = fromISODate(shift.date);
    const coworkers = coworkersOf(shift);
    const when = relativeDayLabel(shift.date);
    return (
      <li key={shift.id}>
        <button
          type="button"
          onClick={() => onOpenDay(shift.date)}
          className={`flex w-full items-center gap-4 rounded-xl border text-left transition-colors active:bg-brite-tan/10 ${
            big
              ? "border-brite-green/40 bg-brite-green/10 p-4"
              : "border-brite-tan/15 bg-brite-black-soft/70 p-3.5"
          }`}
        >
          <div className="flex w-14 shrink-0 flex-col items-center rounded-lg bg-brite-black/40 py-1.5">
            <span className="text-xs font-bold uppercase tracking-wide text-brite-red-bright">
              {date.toLocaleDateString(undefined, { weekday: "short" })}
            </span>
            <span className="text-2xl font-bold leading-tight text-brite-white">{date.getDate()}</span>
            <span className="text-[11px] font-semibold uppercase text-brite-tan/70">
              {date.toLocaleDateString(undefined, { month: "short" })}
            </span>
          </div>
          <div className="min-w-0 flex-1">
            <div className={`font-bold text-brite-white ${big ? "text-xl" : "text-lg"}`}>
              {shift.start} – {shift.end}
            </div>
            <div className="mt-0.5 text-base text-brite-cream/85">
              {coworkers.length > 0 ? `With ${coworkers.join(", ")}` : "Just you"}
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-sm">
              {!big && <span className="text-brite-tan/70">{when}</span>}
              {offeredShiftIds.has(shift.id) && (
                <span className="rounded-full border border-brite-amber/40 bg-brite-amber/10 px-2 py-0.5 text-xs font-semibold text-brite-amber">
                  Up for grabs
                </span>
              )}
            </div>
          </div>
          <span aria-hidden className="text-2xl text-brite-tan/40">
            ›
          </span>
        </button>
      </li>
    );
  }

  function group(title: string, list: Shift[]) {
    if (list.length === 0) return null;
    return (
      <section className="mt-5">
        <h3 className="mb-2 text-sm font-bold uppercase tracking-wider text-brite-tan/80">{title}</h3>
        <ul className="flex flex-col gap-2">{list.map((s) => renderShift(s))}</ul>
      </section>
    );
  }

  return (
    <div>
      <h2 className="text-2xl font-bold text-brite-white">My shifts</h2>

      {today.length > 0 && (
        <section className="mt-4">
          <h3 className="mb-2 text-sm font-bold uppercase tracking-wider text-brite-green">
            You work today
          </h3>
          <ul className="flex flex-col gap-2">{today.map((s) => renderShift(s, true))}</ul>
        </section>
      )}
      {group("This week", thisWeek)}
      {group("Coming up", later)}

      {finalized.length === 0 && (
        <p className="mt-4 rounded-xl border border-brite-tan/15 bg-brite-black-soft/70 p-4 text-base text-brite-cream/85">
          No shifts coming up on the finalized schedule.
        </p>
      )}
      {draftCount > 0 && (
        <p className="mt-4 text-sm text-brite-tan/70">
          + {draftCount} more on {draftCount === 1 ? "a week" : "weeks"} the manager hasn't finalized yet.
        </p>
      )}

      <RequestActions className="mt-6" onAction={onAction} />
    </div>
  );
}

const ACTIONS: [MyShiftsAction, string][] = [
  ["coverage", "Give away a shift"],
  ["swap", "Swap a shift"],
  ["timeoff", "Request time off"],
  ["availability", "Set availability"],
];

/** Big, labelled buttons for every kind of request a bartender can make. */
export function RequestActions({
  onAction,
  className = "",
}: {
  onAction: (action: MyShiftsAction) => void;
  className?: string;
}) {
  return (
    <section className={className}>
      <h3 className="mb-2 text-sm font-bold uppercase tracking-wider text-brite-tan/80">Need a change?</h3>
      <div className="grid grid-cols-2 gap-2">
        {ACTIONS.map(([action, label]) => (
          <button
            key={action}
            type="button"
            onClick={() => onAction(action)}
            className="min-h-14 rounded-xl border border-brite-tan/30 px-3 py-2 text-base font-semibold text-brite-cream active:bg-brite-tan/10"
          >
            {label}
          </button>
        ))}
      </div>
    </section>
  );
}

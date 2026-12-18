import type { CoverageRequest, Shift, SwapRequest, TimeOffRequest, Worker } from "../types";

/**
 * Which requests are "live" — the rules behind both the request lists
 * (ManagerRequests, MyRequests, CoverageBoard) and the count on the phone
 * tab bar's Requests tab. Keeping them here means the badge can't drift
 * from what the lists actually show.
 */

const hasWorker = (workers: Worker[], id: string) => workers.some((w) => w.id === id);

// ---- Manager ---------------------------------------------------------

/** Time off waiting for a decision that hasn't fully passed yet. */
export function pendingTimeOff(timeOff: TimeOffRequest[], workers: Worker[], todayISO: string): TimeOffRequest[] {
  return timeOff.filter((r) => r.status === "pending" && r.endDate >= todayISO && hasWorker(workers, r.workerId));
}

/** Open "needs coverage" requests whose shift and bartender still exist. */
export function openCoverage(requests: CoverageRequest[], shifts: Shift[], workers: Worker[]): CoverageRequest[] {
  return requests.filter(
    (r) => shifts.some((s) => s.id === r.shiftId) && hasWorker(workers, r.requestingWorkerId),
  );
}

/**
 * Swaps for the manager to approve: both bartenders agreed (status
 * awaiting-manager, the default for older data) and neither shift has
 * happened yet.
 */
export function swapsAwaitingManager(
  swaps: SwapRequest[],
  shifts: Shift[],
  workers: Worker[],
  todayISO: string,
): SwapRequest[] {
  return swaps.filter((r) => {
    if ((r.status ?? "awaiting-manager") !== "awaiting-manager") return false;
    const mine = shifts.find((s) => s.id === r.requestingShiftId);
    const theirs = shifts.find((s) => s.id === r.targetShiftId);
    return (
      !!mine &&
      !!theirs &&
      mine.date >= todayISO &&
      theirs.date >= todayISO &&
      hasWorker(workers, r.requestingWorkerId) &&
      hasWorker(workers, r.targetWorkerId)
    );
  });
}

/** Everything in the manager's Pending requests. */
export function managerRequestCount(
  data: { timeOff: TimeOffRequest[]; coverageRequests: CoverageRequest[]; swapRequests: SwapRequest[] },
  shifts: Shift[],
  workers: Worker[],
  todayISO: string,
): number {
  return (
    pendingTimeOff(data.timeOff, workers, todayISO).length +
    openCoverage(data.coverageRequests, shifts, workers).length +
    swapsAwaitingManager(data.swapRequests, shifts, workers, todayISO).length
  );
}

// ---- Bartender ---------------------------------------------------------

/** Swaps this bartender sent or was asked to join, while both shifts are still ahead. */
export function mySwaps(
  swaps: SwapRequest[],
  shifts: Shift[],
  workers: Worker[],
  meId: string,
  todayISO: string,
): SwapRequest[] {
  return swaps.filter((r) => {
    if (r.requestingWorkerId !== meId && r.targetWorkerId !== meId) return false;
    const mine = shifts.find((s) => s.id === r.requestingShiftId);
    const theirs = shifts.find((s) => s.id === r.targetShiftId);
    return (
      !!mine &&
      !!theirs &&
      mine.date >= todayISO &&
      theirs.date >= todayISO &&
      hasWorker(workers, r.requestingWorkerId) &&
      hasWorker(workers, r.targetWorkerId)
    );
  });
}

/** Shifts others need covered that this bartender could take and hasn't answered yet. */
export function coverageAskingMe(
  requests: CoverageRequest[],
  shifts: Shift[],
  meId: string,
  todayISO: string,
): { r: CoverageRequest; shift: Shift }[] {
  return requests
    .map((r) => ({ r, shift: shifts.find((s) => s.id === r.shiftId) }))
    .filter(
      (x): x is { r: CoverageRequest; shift: Shift } =>
        !!x.shift &&
        x.shift.date >= todayISO &&
        x.r.requestingWorkerId !== meId &&
        !x.shift.workerIds.includes(meId) &&
        !(x.r.responses ?? []).some((a) => a.workerId === meId),
    );
}

/** What's waiting on this bartender: swaps to answer, and coverage asks to answer. */
export function workerRequestCount(
  data: { coverageRequests: CoverageRequest[]; swapRequests: SwapRequest[] },
  shifts: Shift[],
  workers: Worker[],
  meId: string,
  todayISO: string,
): number {
  const swapsToAnswer = mySwaps(data.swapRequests, shifts, workers, meId, todayISO).filter(
    (r) => r.targetWorkerId === meId && r.status === "awaiting-partner",
  );
  return swapsToAnswer.length + coverageAskingMe(data.coverageRequests, shifts, meId, todayISO).length;
}

import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Firestore } from "firebase/firestore";

const mocks = vi.hoisted(() => ({
  recordActivity: vi.fn(),
  completeActiveWorkoutList: vi.fn(),
}));

vi.mock("../repositories/activity.repository", () => ({
  recordActivity: mocks.recordActivity,
}));

vi.mock("../repositories/active-workout.repository", () => ({
  completeActiveWorkoutList: mocks.completeActiveWorkoutList,
}));

import {
  getLocalDateKey,
  registerQuickActivity,
} from "./activity.service";

describe("activity service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.recordActivity.mockImplementation(
      async (_db, activityLog) => activityLog,
    );
  });

  it("creates a cardio log with the browser-local date and provided metrics", async () => {
    const executedAt = new Date(2026, 11, 5, 9, 30);
    const localDateTime = `${executedAt.getFullYear()}-12-05T09:30`;

    await registerQuickActivity({} as Firestore, "user-1", {
      category: "CORRIDA",
      executedAt: localDateTime,
      durationMinutes: 45,
      distanceKm: 6.2,
      avgHeartRate: 145,
      calories: 390,
    });

    expect(mocks.recordActivity).toHaveBeenCalledWith(
      {},
      expect.objectContaining({
        userId: "user-1",
        type: "CARDIO",
        title: "Corrida",
        executedAt: executedAt.toISOString(),
        dateKey: getLocalDateKey(executedAt),
        summaryMetrics: {
          durationMinutes: 45,
          calories: 390,
          distanceKm: 6.2,
          avgHeartRate: 145,
        },
      }),
    );
  });

  it("requires a title for one-off activities before writing", async () => {
    await expect(
      registerQuickActivity({} as Firestore, "user-1", {
        category: "AVULSA",
        title: " ",
        executedAt: "2026-12-05T09:30",
        durationMinutes: 30,
      }),
    ).rejects.toThrow();

    expect(mocks.recordActivity).not.toHaveBeenCalled();
  });

  it("uses the local calendar date rather than a UTC date", () => {
    const localDate = new Date(2026, 11, 5, 0, 15);

    expect(getLocalDateKey(localDate)).toBe("2026-12-05");
  });
});

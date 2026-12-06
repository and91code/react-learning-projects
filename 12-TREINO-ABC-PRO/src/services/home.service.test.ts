import { describe, expect, it } from "vitest";
import type { DailyCheckin } from "../schemas/fitness.schemas";
import {
  calculateHomeMetrics,
  getWeekStartDate,
} from "./home.service";

function checkin(dateKey: string): DailyCheckin {
  return {
    id: `user-1_${dateKey}`,
    userId: "user-1",
    dateKey,
    activitiesCount: 1,
    activityTypes: ["MUSCULACAO"],
    lastUpdatedAt: `${dateKey}T12:00:00.000Z`,
  };
}

describe("home metrics", () => {
  it("calculates month-to-date attendance and weekly averages using Sunday weeks", () => {
    const metrics = calculateHomeMetrics(
      [
        checkin("2026-12-03"),
        checkin("2026-12-07"),
        checkin("2026-12-08"),
        checkin("2026-11-30"),
        checkin("2026-12-09"),
      ],
      new Date(2026, 11, 8, 15),
    );

    expect(metrics).toEqual({
      activeDaysThisMonth: 3,
      attendancePercent: 38,
      averageActiveDaysPerWeek: 1.5,
      currentStreak: 2,
      activeDaysThisWeek: 2,
    });
  });

  it("keeps a consecutive-day streak across the month boundary", () => {
    const metrics = calculateHomeMetrics(
      [
        checkin("2026-12-01"),
        checkin("2026-11-30"),
        checkin("2026-11-29"),
      ],
      new Date(2026, 11, 1, 10),
    );

    expect(metrics.activeDaysThisMonth).toBe(1);
    expect(metrics.currentStreak).toBe(3);
  });

  it("uses Sunday as the first day of a calendar week", () => {
    const date = new Date(2026, 11, 8, 18);

    expect(getWeekStartDate(date)).toEqual(new Date(2026, 11, 6));
  });
});

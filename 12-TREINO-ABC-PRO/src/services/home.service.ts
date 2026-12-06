import type { Firestore } from "firebase/firestore";
import type { DailyCheckin } from "../schemas/fitness.schemas";
import { getLocalDateKey } from "./activity.service";
import { getActiveWorkout } from "../repositories/active-workout.repository";
import { listDailyCheckins } from "../repositories/activity.repository";
import { listPresetSheets } from "../repositories/catalog.repository";

export type HomeMetrics = {
  activeDaysThisMonth: number;
  attendancePercent: number;
  averageActiveDaysPerWeek: number;
  currentStreak: number;
  activeDaysThisWeek: number;
};

export async function loadHomeData(db: Firestore, userId: string) {
  const [activeWorkout, checkins, presetSheets] = await Promise.all([
    getActiveWorkout(db, userId),
    listDailyCheckins(db, userId),
    listPresetSheets(db),
  ]);
  return { activeWorkout, checkins, presetSheets };
}

export function calculateHomeMetrics(
  checkins: DailyCheckin[],
  now: Date,
): HomeMetrics {
  const activeDateKeys = new Set(
    checkins.map((checkin) => checkin.dateKey),
  );
  const todayKey = getLocalDateKey(now);
  const monthStartKey = getLocalDateKey(
    new Date(now.getFullYear(), now.getMonth(), 1),
  );
  const activeDatesThisMonth = [...activeDateKeys].filter(
    (dateKey) => dateKey >= monthStartKey && dateKey <= todayKey,
  );
  const elapsedDays = now.getDate();
  const monthWeekStarts = new Set<string>();

  for (let day = 1; day <= elapsedDays; day += 1) {
    monthWeekStarts.add(
      getLocalDateKey(
        getWeekStartDate(new Date(now.getFullYear(), now.getMonth(), day)),
      ),
    );
  }

  const weekStartKey = getLocalDateKey(getWeekStartDate(now));
  const activeDaysThisWeek = [...activeDateKeys].filter(
    (dateKey) => dateKey >= weekStartKey && dateKey <= todayKey,
  ).length;

  let currentStreak = 0;
  const streakDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  while (activeDateKeys.has(getLocalDateKey(streakDay))) {
    currentStreak += 1;
    streakDay.setDate(streakDay.getDate() - 1);
  }

  return {
    activeDaysThisMonth: activeDatesThisMonth.length,
    attendancePercent:
      elapsedDays > 0
        ? Math.round((activeDatesThisMonth.length / elapsedDays) * 100)
        : 0,
    averageActiveDaysPerWeek:
      monthWeekStarts.size > 0
        ? activeDatesThisMonth.length / monthWeekStarts.size
        : 0,
    currentStreak,
    activeDaysThisWeek,
  };
}

export function getWeekStartDate(date: Date, weekStartsOn = 0): Date {
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const daysSinceStart = (start.getDay() - weekStartsOn + 7) % 7;
  start.setDate(start.getDate() - daysSinceStart);
  return start;
}

export function getDaysInMonth(year: number, month: number): Date[] {
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  return Array.from(
    { length: daysInMonth },
    (_, index) => new Date(year, month, index + 1),
  );
}

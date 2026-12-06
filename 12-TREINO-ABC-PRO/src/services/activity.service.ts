import type { Firestore } from "firebase/firestore";
import { z } from "zod";
import {
  ActivityLogSchema,
  QuickActivityFormSchema,
  type ActivityLog,
  type ActiveWorkout,
  type ListExecutionProgress,
  type WorkoutList,
} from "../schemas/fitness.schemas";
import { completeActiveWorkoutList } from "../repositories/active-workout.repository";
import { recordActivity } from "../repositories/activity.repository";

type QuickActivityInput = z.input<typeof QuickActivityFormSchema>;

export async function registerQuickActivity(
  db: Firestore,
  userId: string,
  input: QuickActivityInput,
): Promise<ActivityLog> {
  const activity = QuickActivityFormSchema.parse(input);
  const executedAt = new Date(activity.executedAt);
  const activityLog = ActivityLogSchema.parse({
    userId,
    type: activity.category === "AVULSA" ? "AVULSA" : "CARDIO",
    title:
      activity.category === "AVULSA"
        ? activity.title?.trim()
        : activity.category === "CORRIDA"
          ? "Corrida"
          : "Bicicleta",
    executedAt: executedAt.toISOString(),
    dateKey: getLocalDateKey(executedAt),
    summaryMetrics: {
      durationMinutes: activity.durationMinutes,
      ...(activity.calories !== undefined && { calories: activity.calories }),
      ...(activity.distanceKm !== undefined && {
        distanceKm: activity.distanceKm,
      }),
      ...(activity.avgHeartRate !== undefined && {
        avgHeartRate: activity.avgHeartRate,
      }),
      ...(activity.steps !== undefined && { steps: activity.steps }),
      ...(activity.notes && { notes: activity.notes }),
    },
  });

  return recordActivity(db, activityLog);
}

export async function completeWorkoutSession(
  db: Firestore,
  userId: string,
  completedAt = new Date(),
): Promise<{ activeWorkout: ActiveWorkout; activityLog: ActivityLog }> {
  return completeActiveWorkoutList(
    db,
    userId,
    (
      workout: ActiveWorkout,
      list: WorkoutList,
      progress: ListExecutionProgress | undefined,
      timestamp: Date,
    ) =>
      ActivityLogSchema.parse({
        userId,
        type: "MUSCULACAO",
        title: `${workout.title} - ${list.title}`,
        executedAt: timestamp.toISOString(),
        dateKey: getLocalDateKey(timestamp),
        summaryMetrics: {
          completedExercises: new Set(
            progress?.completedExerciseIds ?? [],
          ).size,
          totalExercises: list.exercises.length,
        },
      }),
    completedAt,
  );
}

export function getLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

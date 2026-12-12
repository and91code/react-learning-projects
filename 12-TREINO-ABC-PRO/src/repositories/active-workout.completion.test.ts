import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Firestore, Transaction } from "firebase/firestore";

const mocks = vi.hoisted(() => ({
  collection: vi.fn(),
  doc: vi.fn(),
  runTransaction: vi.fn(),
  transactionGet: vi.fn(),
  transactionSet: vi.fn(),
  assertOnline: vi.fn(),
}));

vi.mock("firebase/firestore", () => ({
  collection: mocks.collection,
  doc: mocks.doc,
  getDocFromServer: vi.fn(),
  runTransaction: mocks.runTransaction,
}));

vi.mock("../services/network.service", () => ({
  assertOnline: mocks.assertOnline,
}));

import { completeActiveWorkoutList } from "./active-workout.repository";

const db = {} as Firestore;
const activeWorkout = {
  userId: "user-1",
  sourceType: "CUSTOM_SHEET" as const,
  sourceId: "sheet-1",
  title: "Plano ABC",
  lists: [
    {
      id: "list-a",
      title: "Treino A",
      muscleTags: ["PEITO" as const],
      exercises: [
        {
          id: "exercise-a",
          name: "Supino",
          muscleGroup: "PEITO" as const,
          sets: 3,
          reps: "8-12",
          weightKg: 20,
        },
      ],
    },
    {
      id: "list-b",
      title: "Treino B",
      muscleTags: ["COSTAS" as const],
      exercises: [
        {
          id: "exercise-b",
          name: "Remada",
          muscleGroup: "COSTAS" as const,
          sets: 3,
          reps: "8-12",
          weightKg: 20,
        },
      ],
    },
  ],
  currentListIndex: 0,
  executionProgress: {
    "list-a": {
      completedExerciseIds: ["exercise-a"],
      sessionOverrides: {},
      startedAt: "2026-12-05T11:00:00.000Z",
    },
  },
  activatedAt: "2026-12-05T10:00:00.000Z",
  updatedAt: "2026-12-05T10:00:00.000Z",
};

describe("completeActiveWorkoutList", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.collection.mockReturnValue("activity_logs");
    mocks.doc.mockImplementation((...args: unknown[]) =>
      args.length === 1
        ? { id: "activity-1", collection: "activity_logs" }
        : { id: args[2], collection: args[1] },
    );
    mocks.transactionGet.mockImplementation(async (reference: { collection: string }) =>
      reference.collection === "active_workouts"
        ? { exists: () => true, data: () => activeWorkout }
        : { exists: () => false, data: () => undefined },
    );
    mocks.runTransaction.mockImplementation(
      async (_database, operation: (transaction: Transaction) => unknown) =>
        operation({
          get: mocks.transactionGet,
          set: mocks.transactionSet,
        } as unknown as Transaction),
    );
  });

  it("atomically logs the completed list, updates its check-in, and advances the list", async () => {
    const completedAt = new Date("2026-12-05T12:00:00.000Z");
    const result = await completeActiveWorkoutList(
      db,
      "user-1",
      (workout, list, progress, timestamp) => ({
        userId: workout.userId,
        type: "MUSCULACAO",
        title: `${workout.title} - ${list.title}`,
        executedAt: timestamp.toISOString(),
        dateKey: "2026-12-05",
        summaryMetrics: {
          completedExercises: progress?.completedExerciseIds.length ?? 0,
          totalExercises: list.exercises.length,
        },
      }),
      completedAt,
    );

    expect(mocks.runTransaction).toHaveBeenCalledOnce();
    expect(mocks.transactionGet).toHaveBeenCalledTimes(2);
    expect(mocks.transactionSet).toHaveBeenCalledTimes(3);
    expect(result.activeWorkout.currentListIndex).toBe(1);
    expect(result.activeWorkout.executionProgress).toEqual({});
    expect(result.activityLog.summaryMetrics).toEqual({
      completedExercises: 1,
      totalExercises: 1,
    });
    expect(mocks.transactionSet).toHaveBeenCalledWith(
      { id: "user-1_2026-12-05", collection: "daily_checkins" },
      expect.objectContaining({ activitiesCount: 1, activityTypes: ["MUSCULACAO"] }),
    );
  });

  it("restarts the same list when the active workout has only one list", async () => {
    const singleListWorkout = {
      ...activeWorkout,
      lists: [activeWorkout.lists[0]],
    };
    mocks.transactionGet.mockImplementation(async (reference: { collection: string }) =>
      reference.collection === "active_workouts"
        ? { exists: () => true, data: () => singleListWorkout }
        : { exists: () => false, data: () => undefined },
    );

    const result = await completeActiveWorkoutList(
      db,
      "user-1",
      (workout, list, _progress, timestamp) => ({
        userId: workout.userId,
        type: "MUSCULACAO",
        title: `${workout.title} - ${list.title}`,
        executedAt: timestamp.toISOString(),
        dateKey: "2026-12-05",
        summaryMetrics: {},
      }),
      new Date("2026-12-05T12:00:00.000Z"),
    );

    expect(result.activeWorkout.currentListIndex).toBe(0);
    expect(result.activeWorkout.executionProgress).toEqual({});
  });

  it("records a manually completed list even when no exercise was checked", async () => {
    const workoutWithoutProgress = {
      ...activeWorkout,
      executionProgress: {},
    };
    mocks.transactionGet.mockImplementation(async (reference: { collection: string }) =>
      reference.collection === "active_workouts"
        ? { exists: () => true, data: () => workoutWithoutProgress }
        : { exists: () => false, data: () => undefined },
    );

    const result = await completeActiveWorkoutList(
      db,
      "user-1",
      (workout, list, progress, timestamp) => ({
        userId: workout.userId,
        type: "MUSCULACAO",
        title: `${workout.title} - ${list.title}`,
        executedAt: timestamp.toISOString(),
        dateKey: "2026-12-05",
        summaryMetrics: {
          completedExercises: progress?.completedExerciseIds.length ?? 0,
          totalExercises: list.exercises.length,
        },
      }),
      new Date("2026-12-05T12:00:00.000Z"),
    );

    expect(result.activityLog.summaryMetrics).toEqual({
      completedExercises: 0,
      totalExercises: 1,
    });
    expect(result.activeWorkout.currentListIndex).toBe(1);
  });
});

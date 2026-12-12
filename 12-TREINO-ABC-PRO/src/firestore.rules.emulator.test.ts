// @vitest-environment node
import {
  afterAll,
  afterEach,
  beforeEach,
  beforeAll,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";
import {
  collection,
  deleteDoc,
  doc,
  type Firestore,
  getDoc,
  getDocs,
  query,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import {
  completeActiveWorkoutList,
  getActiveWorkout,
  saveActiveWorkout,
} from "./repositories/active-workout.repository";
import {
  listActivityLogsForDate,
  listDailyCheckins,
  recordActivity,
} from "./repositories/activity.repository";
import type {
  ActivityLog,
  ActiveWorkout,
} from "./schemas/fitness.schemas";
import { ActiveWorkoutSchema } from "./schemas/fitness.schemas";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

const projectId = "demo-treino-abc-pro";
const describeWithEmulator = process.env.FIRESTORE_EMULATOR_HOST
  ? describe
  : describe.skip;

function getUserFirestore(
  testEnvironment: RulesTestEnvironment,
  userId: string,
): Firestore {
  return testEnvironment.authenticatedContext(userId).firestore() as unknown as Firestore;
}

describeWithEmulator("Firestore security rules", () => {
  let testEnvironment: RulesTestEnvironment;

  beforeAll(async () => {
    testEnvironment = await initializeTestEnvironment({
      projectId,
      firestore: {
        rules: await readFile(resolve(process.cwd(), "firestore.rules"), "utf8"),
      },
    });
  });

  beforeEach(() => {
    vi.stubGlobal("navigator", { onLine: true });
  });

  afterEach(async () => {
    try {
      await testEnvironment.clearFirestore();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  afterAll(async () => {
    await testEnvironment.cleanup();
  });

  it("restricts profile reads and writes to the matching authenticated user", async () => {
    const owner = testEnvironment.authenticatedContext("user-1").firestore();
    const otherUser = testEnvironment.authenticatedContext("user-2").firestore();
    const profile = doc(owner, "users/user-1");

    await assertSucceeds(setDoc(profile, { uid: "user-1", name: "Owner" }));
    await assertSucceeds(getDoc(profile));
    await assertFails(getDoc(doc(otherUser, "users/user-1")));
    await assertFails(
      setDoc(doc(otherUser, "users/user-2"), { uid: "user-1" }),
    );
  });

  it("keeps workout sheets private to their owner", async () => {
    const owner = testEnvironment.authenticatedContext("user-1").firestore();
    const otherUser = testEnvironment.authenticatedContext("user-2").firestore();
    const sheet = doc(owner, "workout_sheets/sheet-1");

    await assertSucceeds(setDoc(sheet, { userId: "user-1", title: "Plan" }));
    await assertSucceeds(getDoc(sheet));
    await assertFails(getDoc(doc(otherUser, "workout_sheets/sheet-1")));
    await assertFails(
      updateDoc(doc(otherUser, "workout_sheets/sheet-1"), { title: "Changed" }),
    );
    await assertFails(deleteDoc(doc(otherUser, "workout_sheets/sheet-1")));
  });

  it("restricts personal exercises to their owner and validates document identity", async () => {
    const owner = testEnvironment.authenticatedContext("user-1").firestore();
    const otherUser = testEnvironment.authenticatedContext("user-2").firestore();
    const exercise = doc(owner, "user_exercises/exercise-1");
    const exerciseData = {
      id: "exercise-1",
      userId: "user-1",
      name: "Exercise",
    };

    await assertSucceeds(setDoc(exercise, exerciseData));
    await assertSucceeds(getDoc(exercise));
    await assertSucceeds(
      getDocs(
        query(
          collection(owner, "user_exercises"),
          where("userId", "==", "user-1"),
        ),
      ),
    );
    await assertFails(getDoc(doc(otherUser, "user_exercises/exercise-1")));
    await assertFails(
      getDocs(
        query(
          collection(otherUser, "user_exercises"),
          where("userId", "==", "user-1"),
        ),
      ),
    );
    await assertFails(
      setDoc(doc(otherUser, "user_exercises/exercise-2"), {
        ...exerciseData,
        id: "exercise-2",
      }),
    );
    await assertFails(
      updateDoc(doc(otherUser, "user_exercises/exercise-1"), { name: "Changed" }),
    );
    await assertFails(deleteDoc(doc(otherUser, "user_exercises/exercise-1")));
    await assertFails(
      setDoc(doc(owner, "user_exercises/wrong-id"), exerciseData),
    );
    await assertSucceeds(deleteDoc(exercise));
  });

  it("scopes the single active workout document to its user ID", async () => {
    const owner = testEnvironment.authenticatedContext("user-1").firestore();
    const otherUser = testEnvironment.authenticatedContext("user-2").firestore();
    const workout = doc(owner, "active_workouts/user-1");

    await assertSucceeds(setDoc(workout, { userId: "user-1", title: "Plan" }));
    await assertSucceeds(getDoc(workout));
    await assertFails(getDoc(doc(otherUser, "active_workouts/user-1")));
    await assertFails(
      setDoc(doc(otherUser, "active_workouts/user-1"), { userId: "user-1" }),
    );
  });

  it("allows public catalog reads but rejects all client writes", async () => {
    const anonymous = testEnvironment.unauthenticatedContext().firestore();
    const publicUser = testEnvironment.authenticatedContext("user-1").firestore();

    await assertSucceeds(
      getDoc(doc(anonymous, "preset_sheets/preset-1")),
    );
    await assertSucceeds(
      getDocs(collection(publicUser, "muscle_lists")),
    );
    await assertFails(
      setDoc(doc(anonymous, "preset_sheets/preset-1"), { title: "Changed" }),
    );
    await assertFails(
      setDoc(doc(publicUser, "muscle_lists/list-1"), { title: "Changed" }),
    );
  });

  it("keeps activity logs private and immutable after creation", async () => {
    const owner = testEnvironment.authenticatedContext("user-1").firestore();
    const otherUser = testEnvironment.authenticatedContext("user-2").firestore();
    const activity = doc(owner, "activity_logs/activity-1");

    await assertSucceeds(
      setDoc(activity, { userId: "user-1", title: "Training" }),
    );
    await assertSucceeds(getDoc(activity));
    await assertFails(getDoc(doc(otherUser, "activity_logs/activity-1")));
    await assertFails(updateDoc(activity, { title: "Changed" }));
    await assertFails(deleteDoc(activity));
    await assertFails(
      setDoc(doc(otherUser, "activity_logs/activity-2"), {
        userId: "user-1",
        title: "Impersonated",
      }),
    );
  });

  it("enforces daily check-in ownership, document identity, and immutable deletion", async () => {
    const owner = testEnvironment.authenticatedContext("user-1").firestore();
    const otherUser = testEnvironment.authenticatedContext("user-2").firestore();
    const checkinId = "user-1_2026-12-05";
    const checkin = doc(owner, `daily_checkins/${checkinId}`);
    const checkinData = {
      id: checkinId,
      userId: "user-1",
      dateKey: "2026-12-05",
      activitiesCount: 1,
      activityTypes: ["MUSCULACAO"],
    };

    await assertSucceeds(getDoc(doc(owner, `daily_checkins/${checkinId}`)));
    await assertFails(
      getDoc(doc(otherUser, `daily_checkins/${checkinId}`)),
    );
    await assertFails(getDoc(doc(owner, "daily_checkins/user-1_invalid")));
    await assertSucceeds(setDoc(checkin, checkinData));
    await assertSucceeds(updateDoc(checkin, { activitiesCount: 2 }));
    await assertFails(getDoc(doc(otherUser, `daily_checkins/${checkinId}`)));
    await assertFails(
      setDoc(doc(owner, "daily_checkins/user-1_2026-12-06"), checkinData),
    );
    await assertFails(deleteDoc(checkin));
  });

  it("denies access to unspecified collections", async () => {
    const owner = testEnvironment.authenticatedContext("user-1").firestore();

    await assertFails(
      setDoc(doc(owner, "unrecognized/private-data"), { userId: "user-1" }),
    );
  });

  it("persists and restores active-workout progress through the repository", async () => {
    const userDb = getUserFirestore(testEnvironment, "user-1");
    const workout: ActiveWorkout = {
      userId: "user-1",
      sourceType: "CUSTOM_SHEET",
      sourceId: "sheet-1",
      title: "Plano ABC",
      lists: [
        {
          id: "list-a",
          title: "Treino A",
          muscleTags: ["PEITO"],
          exercises: [
            {
              id: "exercise-a",
              name: "Supino",
              muscleGroup: "PEITO",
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
      updatedAt: "2026-12-05T11:00:00.000Z",
    };

    await saveActiveWorkout(userDb, workout);

    await expect(getActiveWorkout(userDb, "user-1")).resolves.toEqual(
      ActiveWorkoutSchema.parse(workout),
    );
  });

  it("records activities atomically and reads ordered logs with their daily check-in", async () => {
    const userDb = getUserFirestore(testEnvironment, "user-1");
    const activities: ActivityLog[] = [
      {
        userId: "user-1",
        type: "CARDIO",
        title: "Corrida",
        executedAt: "2026-12-05T09:00:00.000Z",
        dateKey: "2026-12-05",
        summaryMetrics: { durationMinutes: 30 },
      },
      {
        userId: "user-1",
        type: "AVULSA",
        title: "Natação",
        executedAt: "2026-12-05T13:00:00.000Z",
        dateKey: "2026-12-05",
        summaryMetrics: { durationMinutes: 45 },
      },
    ];

    await recordActivity(userDb, activities[0]);
    await recordActivity(userDb, activities[1]);

    await expect(listDailyCheckins(userDb, "user-1")).resolves.toMatchObject([
      {
        id: "user-1_2026-12-05",
        activitiesCount: 2,
        activityTypes: ["CARDIO", "AVULSA"],
      },
    ]);
    await expect(
      listActivityLogsForDate(userDb, "user-1", "2026-12-05"),
    ).resolves.toMatchObject([
      { title: "Corrida", executedAt: activities[0].executedAt },
      { title: "Natação", executedAt: activities[1].executedAt },
    ]);
  });

  it("completes a workout list with its activity and check-in in one transaction", async () => {
    const userDb = getUserFirestore(testEnvironment, "user-1");
    const workout: ActiveWorkout = {
      userId: "user-1",
      sourceType: "CUSTOM_SHEET",
      sourceId: "sheet-1",
      title: "Plano ABC",
      lists: [
        {
          id: "list-a",
          title: "Treino A",
          muscleTags: ["PEITO"],
          exercises: [
            {
              id: "exercise-a",
              name: "Supino",
              muscleGroup: "PEITO",
              sets: 3,
              reps: "8-12",
              weightKg: 20,
            },
          ],
        },
        {
          id: "list-b",
          title: "Treino B",
          muscleTags: ["COSTAS"],
          exercises: [
            {
              id: "exercise-b",
              name: "Remada",
              muscleGroup: "COSTAS",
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
      updatedAt: "2026-12-05T11:00:00.000Z",
    };
    await testEnvironment.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), "active_workouts/user-1"), workout);
    });

    const result = await completeActiveWorkoutList(
      userDb,
      "user-1",
      (activeWorkout, list, progress, completedAt) => ({
        userId: activeWorkout.userId,
        type: "MUSCULACAO",
        title: `${activeWorkout.title} - ${list.title}`,
        executedAt: completedAt.toISOString(),
        dateKey: "2026-12-05",
        summaryMetrics: {
          completedExercises: progress?.completedExerciseIds.length ?? 0,
          totalExercises: list.exercises.length,
        },
      }),
      new Date("2026-12-05T12:00:00.000Z"),
    );

    expect(result.activeWorkout.currentListIndex).toBe(1);
    expect(result.activeWorkout.executionProgress).toEqual({});
    await expect(getActiveWorkout(userDb, "user-1")).resolves.toMatchObject({
      currentListIndex: 1,
      executionProgress: {},
    });
    await expect(listDailyCheckins(userDb, "user-1")).resolves.toMatchObject([
      { activitiesCount: 1, activityTypes: ["MUSCULACAO"] },
    ]);
    await expect(
      listActivityLogsForDate(userDb, "user-1", "2026-12-05"),
    ).resolves.toMatchObject([
      {
        title: "Plano ABC - Treino A",
        summaryMetrics: { completedExercises: 1, totalExercises: 1 },
      },
    ]);
  });
});

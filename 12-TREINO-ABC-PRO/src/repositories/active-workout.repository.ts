import {
  collection,
  doc,
  getDocFromServer,
  runTransaction,
  type Firestore,
} from "firebase/firestore";
import {
  ActivityLogSchema,
  ActiveWorkoutSchema,
  type ActivityLog,
  type ActiveWorkout,
  type ListExecutionProgress,
  type WorkoutList,
} from "../schemas/fitness.schemas";
import { writeActivityAndCheckin } from "./activity.repository";
import { assertOnline } from "../services/network.service";

type ActivityLogFactory = (
  workout: ActiveWorkout,
  list: WorkoutList,
  progress: ListExecutionProgress | undefined,
  completedAt: Date,
) => ActivityLog;

export async function getActiveWorkout(
  db: Firestore,
  userId: string,
): Promise<ActiveWorkout | null> {
  assertOnline();
  const snapshot = await getDocFromServer(doc(db, "active_workouts", userId));

  if (!snapshot.exists()) {
    return null;
  }

  const activeWorkout = ActiveWorkoutSchema.parse(snapshot.data());
  if (activeWorkout.userId !== userId) {
    throw new Error("The active workout does not belong to this user.");
  }
  return activeWorkout;
}

export async function saveActiveWorkout(
  db: Firestore,
  activeWorkout: ActiveWorkout,
): Promise<void> {
  assertOnline();
  const validatedWorkout = ActiveWorkoutSchema.parse(activeWorkout);
  const workoutRef = doc(db, "active_workouts", validatedWorkout.userId);
  await runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(workoutRef);
    if (
      snapshot.exists() &&
      snapshot.data().userId !== validatedWorkout.userId
    ) {
      throw new Error("The active workout does not belong to this user.");
    }
    transaction.set(workoutRef, validatedWorkout);
  });
}

export async function deleteActiveWorkout(
  db: Firestore,
  userId: string,
): Promise<void> {
  assertOnline();
  const workoutRef = doc(db, "active_workouts", userId);
  await runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(workoutRef);
    if (!snapshot.exists()) return;

    const activeWorkout = ActiveWorkoutSchema.parse(snapshot.data());
    if (activeWorkout.userId !== userId) {
      throw new Error("The active workout does not belong to this user.");
    }
    transaction.delete(workoutRef);
  });
}

export async function completeActiveWorkoutList(
  db: Firestore,
  userId: string,
  createActivityLog: ActivityLogFactory,
  completedAt = new Date(),
): Promise<{ activeWorkout: ActiveWorkout; activityLog: ActivityLog }> {
  assertOnline();
  const workoutRef = doc(db, "active_workouts", userId);
  const activityRef = doc(collection(db, "activity_logs"));
  const completedAtIso = completedAt.toISOString();

  return runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(workoutRef);
    if (!snapshot.exists()) {
      throw new Error("There is no active workout to complete.");
    }

    const workout = ActiveWorkoutSchema.parse(snapshot.data());
    if (workout.userId !== userId) {
      throw new Error("The active workout does not belong to this user.");
    }

    const currentList = workout.lists[workout.currentListIndex];
    if (!currentList) {
      throw new Error("The active workout does not have a current list.");
    }

    const progress: ListExecutionProgress | undefined =
      workout.executionProgress[currentList.id];
    const activityLog = ActivityLogSchema.parse({
      ...createActivityLog(workout, currentList, progress, completedAt),
      id: activityRef.id,
    });
    const executionProgress = { ...workout.executionProgress };
    delete executionProgress[currentList.id];
    const activeWorkout = ActiveWorkoutSchema.parse({
      ...workout,
      currentListIndex: (workout.currentListIndex + 1) % workout.lists.length,
      executionProgress,
      updatedAt: completedAtIso,
    });

    await writeActivityAndCheckin(
      transaction,
      db,
      activityRef,
      activityLog,
    );
    transaction.set(workoutRef, activeWorkout);
    return { activeWorkout, activityLog };
  });
}

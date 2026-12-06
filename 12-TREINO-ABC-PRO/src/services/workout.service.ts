import type { Firestore } from "firebase/firestore";
import {
  ActiveWorkoutSchema,
  WorkoutListSchema,
  type ActiveWorkout,
  type MuscleListCatalog,
  type PresetSheet,
  type WorkoutList,
  type WorkoutSheet,
} from "../schemas/fitness.schemas";
import { saveActiveWorkout } from "../repositories/active-workout.repository";

type ActiveWorkoutSource = Pick<
  ActiveWorkout,
  "userId" | "sourceType" | "sourceId" | "title"
> & {
  lists: WorkoutList[];
};

export function createActiveWorkoutSnapshot(
  source: ActiveWorkoutSource,
  activatedAt = new Date(),
): ActiveWorkout {
  const clonedLists = structuredClone(source.lists);
  return ActiveWorkoutSchema.parse({
    ...source,
    lists: clonedLists,
    currentListIndex: 0,
    activatedAt: activatedAt.toISOString(),
    updatedAt: activatedAt.toISOString(),
  });
}

export async function activateWorkoutSheet(
  db: Firestore,
  userId: string,
  sheet: WorkoutSheet,
): Promise<ActiveWorkout> {
  if (sheet.userId !== userId) {
    throw new Error("The workout sheet does not belong to this user.");
  }

  const activeWorkout = createActiveWorkoutSnapshot({
    userId,
    sourceType: "CUSTOM_SHEET",
    sourceId: sheet.id,
    title: sheet.title,
    lists: sheet.lists,
  });
  await saveActiveWorkout(db, activeWorkout);
  return activeWorkout;
}

export async function activatePresetSheet(
  db: Firestore,
  userId: string,
  preset: PresetSheet,
): Promise<ActiveWorkout> {
  const activeWorkout = createActiveWorkoutSnapshot({
    userId,
    sourceType: "PRESET_SHEET",
    sourceId: preset.id,
    title: preset.title,
    lists: preset.lists,
  });
  await saveActiveWorkout(db, activeWorkout);
  return activeWorkout;
}

export async function activateMuscleLists(
  db: Firestore,
  userId: string,
  muscleLists: MuscleListCatalog[],
): Promise<ActiveWorkout> {
  if (muscleLists.length < 1 || muscleLists.length > 5) {
    throw new Error("Select between one and five muscle lists.");
  }

  const lists = muscleLists.map((muscleList) =>
    WorkoutListSchema.parse({
      id: muscleList.id,
      title: muscleList.title,
      muscleTags: muscleList.muscleTags,
      exercises: structuredClone(muscleList.exercises),
    }),
  );
  const activeWorkout = createActiveWorkoutSnapshot({
    userId,
    sourceType: "MUSCLE_LIST_SELECTION",
    title: muscleLists.map((muscleList) => muscleList.title).join(" + "),
    lists,
  });
  await saveActiveWorkout(db, activeWorkout);
  return activeWorkout;
}

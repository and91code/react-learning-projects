import { describe, expect, it } from "vitest";
import {
  ActiveWorkoutSchema,
  ExerciseSchema,
  NewWorkoutSheetSchema,
  PersonalExerciseSchema,
  QuickActivityFormSchema,
  WorkoutListSchema,
  WorkoutSheetSchema,
} from "./fitness.schemas";

const exercise = {
  id: "exercise-1",
  name: "Bench press",
  muscleGroup: "PEITO" as const,
  sets: 4,
  reps: "8-12",
  weightKg: 0,
};

const workoutList = {
  id: "list-a",
  title: "Workout A",
  muscleTags: ["PEITO"] as const,
  exercises: [exercise],
};

describe("fitness schemas", () => {
  it("normalizes legacy exercise prescriptions and rejects a negative load", () => {
    const legacyExercise = ExerciseSchema.parse({
      id: "bodyweight",
      name: "Pull-up",
      muscleGroup: "COSTAS",
      sets: 3,
      reps: "8-10",
      weightKg: 0,
      defaultSets: 5,
      defaultReps: "10-12",
      suggestedWeightKg: 15,
    });
    expect(legacyExercise.weightKg).toBe(0);
    expect(legacyExercise.primaryMuscleTag).toBe("COSTAS");
    expect(legacyExercise.secondaryMuscleTags).toEqual([]);
    expect(legacyExercise.sets).toBe(3);
    expect(legacyExercise.reps).toBe("8-10");
    expect("defaultSets" in legacyExercise).toBe(false);
    expect("suggestedWeightKg" in legacyExercise).toBe(false);
    expect(legacyExercise.difficulty).toBeUndefined();
    expect(legacyExercise.mechanicType).toBeUndefined();
    expect(
      ExerciseSchema.safeParse({ ...exercise, weightKg: -1 }).success,
    ).toBe(false);
  });

  it("uses legacy default values only when canonical prescription fields are missing", () => {
    const legacyExercise = ExerciseSchema.parse({
      id: "legacy-exercise",
      name: "Remada",
      muscleGroup: "COSTAS",
      defaultSets: 4,
      defaultReps: "8-12",
      suggestedWeightKg: 25,
    });

    expect(legacyExercise).toMatchObject({
      sets: 4,
      reps: "8-12",
      weightKg: 25,
    });
    expect("defaultReps" in legacyExercise).toBe(false);
  });

  it("keeps ownership on personal exercise records, not embedded exercise snapshots", () => {
    const personalExercise = PersonalExerciseSchema.parse({
      ...exercise,
      primaryMuscleTag: "PEITO",
      secondaryMuscleTags: ["TRICEPS"],
      equipment: "Barra",
      defaultRestSeconds: 90,
      instructions: "",
      userId: "user-1",
    });
    const embeddedExercise = ExerciseSchema.parse(personalExercise);

    expect(personalExercise.userId).toBe("user-1");
    expect("userId" in embeddedExercise).toBe(false);
    embeddedExercise.secondaryMuscleTags?.push("OMBROS");
    expect(personalExercise.secondaryMuscleTags).toEqual(["TRICEPS"]);
  });

  it("enforces the list exercise and sheet list limits", () => {
    expect(
      WorkoutListSchema.safeParse({
        ...workoutList,
        exercises: Array.from({ length: 20 }, (_, index) => ({
          ...exercise,
          id: `exercise-${index}`,
        })),
      }).success,
    ).toBe(true);

    expect(
      WorkoutListSchema.safeParse({
        ...workoutList,
        exercises: Array.from({ length: 21 }, (_, index) => ({
          ...exercise,
          id: `exercise-${index}`,
        })),
      }).success,
    ).toBe(false);

    const sheet = {
      userId: "user-1",
      title: "Strength Plan",
      lists: Array.from({ length: 5 }, (_, index) => ({
        ...workoutList,
        id: `list-${index}`,
      })),
      createdAt: "2026-12-05T10:00:00.000Z",
      updatedAt: "2026-12-05T10:00:00.000Z",
    };

    expect(WorkoutSheetSchema.safeParse(sheet).success).toBe(true);
    expect(WorkoutSheetSchema.parse(sheet).level).toBeUndefined();
    expect(
      NewWorkoutSheetSchema.safeParse({ ...sheet, level: "MEDIO" }).success,
    ).toBe(true);
    expect(NewWorkoutSheetSchema.safeParse(sheet).success).toBe(false);
    expect(
      WorkoutSheetSchema.safeParse({
        ...sheet,
        lists: [...sheet.lists, { ...workoutList, id: "list-6" }],
      }).success,
    ).toBe(false);
  });

  it("requires a two-character title only for one-off activities", () => {
    const common = {
      executedAt: "2026-12-05T10:00",
      durationMinutes: "45",
    };

    expect(
      QuickActivityFormSchema.safeParse({
        ...common,
        category: "CORRIDA",
      }).success,
    ).toBe(true);
    expect(
      QuickActivityFormSchema.safeParse({
        ...common,
        category: "AVULSA",
        title: "F",
      }).success,
    ).toBe(false);
    expect(
      QuickActivityFormSchema.safeParse({
        ...common,
        category: "AVULSA",
        title: "Soccer",
      }).success,
    ).toBe(true);
  });

  it("validates active workout source type and index", () => {
    const activeWorkout = {
      userId: "user-1",
      sourceType: "CUSTOM_SHEET",
      title: "Strength Plan",
      lists: [workoutList],
      activatedAt: "2026-12-05T10:00:00.000Z",
      updatedAt: "2026-12-05T10:00:00.000Z",
    };

    expect(ActiveWorkoutSchema.safeParse(activeWorkout).success).toBe(true);
    expect(
      ActiveWorkoutSchema.safeParse({
        ...activeWorkout,
        currentListIndex: -1,
      }).success,
    ).toBe(false);
  });
});

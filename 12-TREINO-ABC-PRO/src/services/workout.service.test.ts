import { describe, expect, it } from "vitest";
import type { WorkoutList } from "../schemas/fitness.schemas";
import { createActiveWorkoutSnapshot } from "./workout.service";

describe("createActiveWorkoutSnapshot", () => {
  it("preserves the source list and exercise order in the active snapshot", () => {
    const sourceLists: WorkoutList[] = [
      {
        id: "list-b",
        title: "Workout B",
        muscleTags: ["COSTAS"],
        exercises: [
          {
            id: "exercise-b",
            name: "Row",
            muscleGroup: "COSTAS",
            sets: 3,
            reps: "10",
            weightKg: 20,
          },
          {
            id: "exercise-c",
            name: "Pulldown",
            muscleGroup: "COSTAS",
            sets: 3,
            reps: "12",
            weightKg: 25,
          },
        ],
      },
      {
        id: "list-a",
        title: "Workout A",
        muscleTags: ["PEITO"],
        exercises: [
          {
            id: "exercise-a",
            name: "Bench press",
            muscleGroup: "PEITO",
            sets: 4,
            reps: "8",
            weightKg: 30,
          },
        ],
      },
    ];

    const activeWorkout = createActiveWorkoutSnapshot(
      {
        userId: "user-1",
        sourceType: "CUSTOM_SHEET",
        sourceId: "sheet-1",
        title: "Strength Plan",
        lists: sourceLists,
      },
      new Date("2026-12-05T10:00:00.000Z"),
    );

    expect(activeWorkout.lists.map((list) => list.id)).toEqual([
      "list-b",
      "list-a",
    ]);
    expect(activeWorkout.lists[0].exercises.map((exercise) => exercise.id)).toEqual([
      "exercise-b",
      "exercise-c",
    ]);

    sourceLists.reverse();
    sourceLists[1].exercises.reverse();
    expect(activeWorkout.lists.map((list) => list.id)).toEqual([
      "list-b",
      "list-a",
    ]);
    expect(activeWorkout.lists[0].exercises.map((exercise) => exercise.id)).toEqual([
      "exercise-b",
      "exercise-c",
    ]);
  });

  it("deep-copies source lists so execution changes cannot mutate the template", () => {
    const sourceLists: WorkoutList[] = [
      {
        id: "list-a",
        title: "Workout A",
        muscleTags: ["PEITO"],
        exercises: [
          {
            id: "exercise-1",
            name: "Bench press",
            muscleGroup: "PEITO",
            sets: 3,
            reps: "8-12",
            weightKg: 20,
          },
        ],
      },
    ];

    const activeWorkout = createActiveWorkoutSnapshot(
      {
        userId: "user-1",
        sourceType: "CUSTOM_SHEET",
        sourceId: "sheet-1",
        title: "Strength Plan",
        lists: sourceLists,
      },
      new Date("2026-12-05T10:00:00.000Z"),
    );

    activeWorkout.lists[0].exercises[0].weightKg = 25;

    expect(sourceLists[0].exercises[0].weightKg).toBe(20);
    expect(activeWorkout.updatedAt).toBe("2026-12-05T10:00:00.000Z");
  });
});

import { describe, expect, it } from "vitest";
import {
  approvedMuscleLists,
  approvedPresetSheets,
  parseApprovedWorkoutCatalog,
} from "./approved-workout-catalog";
import { exerciseCatalog } from "./exercise-catalog";

describe("approved workout catalog", () => {
  it("loads the approved muscle lists and preset sheets from the source document", () => {
    expect(approvedMuscleLists).toHaveLength(55);
    expect(approvedPresetSheets).toHaveLength(21);
    expect(
      approvedMuscleLists.find((list) => list.id === "L-PEITO-01"),
    ).toMatchObject({
      title: "Peitoral Iniciante Máquinas & Corpo",
      muscleGroup: "PEITO",
      level: "BAIXO",
      exercises: [
        { id: "PEITO_06" },
        { id: "PEITO_07" },
        { id: "PEITO_10" },
        { id: "PEITO_13" },
      ],
    });
    expect(approvedPresetSheets.map((preset) => preset.id)).toContain("B6");
    expect(approvedPresetSheets.map((preset) => preset.id)).toContain("M7");
    expect(approvedPresetSheets.map((preset) => preset.id)).toContain("A7");
  });

  it("builds preset lists from the referenced exercise catalog rows", () => {
    const beginnerFullBody = approvedPresetSheets.find(
      (preset) => preset.id === "B1",
    );

    expect(beginnerFullBody?.title).toBe(
      "Adaptação Full Body Máquina & Corpo (2x a 3x/semana)",
    );
    expect(beginnerFullBody?.level).toBe("BAIXO");
    expect(beginnerFullBody?.lists[0]).toMatchObject({
      id: "B1-A",
      title: "Corpo Todo",
    });
    expect(beginnerFullBody?.lists[0].exercises).toHaveLength(9);
    expect(beginnerFullBody?.muscleTags).toContain("PEITO");
    expect(
      beginnerFullBody?.lists[0].exercises.map((exercise) => exercise.id),
    ).toContain(exerciseCatalog[5].id);
  });

  it("rejects a catalog that references an exercise line outside the CSV", () => {
    expect(() =>
      parseApprovedWorkoutCatalog(
        [
          "## Parte 1: Lists",
          "### 1. PEITO (`PEITO`)",
          "| `L-PEITO-01` | List | `BAIXO` | `[999]` | Description |",
        ].join("\n"),
        exerciseCatalog,
      ),
    ).toThrow(/missing exercise CSV line 999/);
  });
});

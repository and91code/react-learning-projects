import { describe, expect, it } from "vitest";
import { exerciseCatalog, parseExerciseCatalog } from "./exercise-catalog";

describe("exercise catalog", () => {
  it("loads the CSV with validated fields and preserves quoted text", () => {
    expect(exerciseCatalog).toHaveLength(77);
    expect(exerciseCatalog[0]).toMatchObject({
      id: "PEITO_01",
      primaryMuscleTag: "PEITO",
      secondaryMuscleTags: ["TRICEPS", "OMBROS"],
      defaultSets: 4,
      defaultReps: "8-12",
    });
    expect(
      exerciseCatalog.find((entry) => entry.id === "OMBROS_02")?.instructions,
    ).toContain("lombar");
  });

  it("rejects malformed rows and duplicate exercise identifiers", () => {
    const validRow =
      'PEITO_01,"Supino reto",PEITO,"TRICEPS,OMBROS",MEDIO,Barra,4,8-12,40,90,Composto,"Desça com controle."';
    const validCsv =
      "id,name,primaryMuscleTag,secondaryMuscleTags,difficulty,equipment,defaultSets,defaultReps,suggestedWeightKg,defaultRestSeconds,mechanicType,instructions";

    expect(() => parseExerciseCatalog(`${validCsv}\n${validRow}`)).not.toThrow();
    expect(() =>
      parseExerciseCatalog(`${validCsv}\n${validRow}\n${validRow}`),
    ).toThrow(/Duplicate exercise id/);
    expect(() =>
      parseExerciseCatalog(`${validCsv}\n${validRow},extra`),
    ).toThrow(/column count/);
  });

  it("rejects unknown muscle tags instead of silently remapping them", () => {
    const invalidCsv = [
      "id,name,primaryMuscleTag,secondaryMuscleTags,difficulty,equipment,defaultSets,defaultReps,suggestedWeightKg,defaultRestSeconds,mechanicType,instructions",
      "EX_01,Exercise,UNKNOWN,,MEDIO,Barra,3,8-12,0,60,Composto,Description",
    ].join("\n");

    expect(() => parseExerciseCatalog(invalidCsv)).toThrow();
  });

  it("rejects missing numeric defaults instead of coercing them to zero", () => {
    const invalidCsv = [
      "id,name,primaryMuscleTag,secondaryMuscleTags,difficulty,equipment,defaultSets,defaultReps,suggestedWeightKg,defaultRestSeconds,mechanicType,instructions",
      "EX_01,Exercise,PEITO,,MEDIO,Barra,3,8-12,,60,Composto,Description",
    ].join("\n");

    expect(() => parseExerciseCatalog(invalidCsv)).toThrow(
      /Missing suggestedWeightKg/,
    );
  });
});

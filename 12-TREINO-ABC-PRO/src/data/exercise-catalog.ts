import { z } from "zod";
import csvContent from "../../catalogo_exercicios_musculacao.csv?raw";
import {
  DifficultyEnum,
  ExerciseSchema,
  MuscleGroupEnum,
  type Exercise,
} from "../schemas/fitness.schemas";

const headers = [
  "id",
  "name",
  "primaryMuscleTag",
  "secondaryMuscleTags",
  "difficulty",
  "equipment",
  "sets",
  "reps",
  "weightKg",
  "defaultRestSeconds",
  "mechanicType",
  "instructions",
] as const;

const ExerciseCatalogEntrySchema = z.object({
  id: z.string().min(1),
  name: z.string().min(2),
  primaryMuscleTag: MuscleGroupEnum,
  secondaryMuscleTags: z.array(MuscleGroupEnum),
  difficulty: DifficultyEnum,
  equipment: z.string().min(1),
  sets: z.number().int().min(1).max(20),
  reps: z.string().min(1),
  weightKg: z.number().min(0),
  defaultRestSeconds: z.number().int().min(0),
  mechanicType: z.enum(["Composto", "Isolado"]),
  instructions: z.string(),
});

export type ExerciseCatalogEntry = Exercise & z.infer<
  typeof ExerciseCatalogEntrySchema
>;

function parseCsvRows(csv: string): string[][] {
  const content = csv.charCodeAt(0) === 0xfeff ? csv.slice(1) : csv;
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let insideQuotes = false;

  for (let index = 0; index < content.length; index += 1) {
    const character = content[index];
    const nextCharacter = content[index + 1];

    if (insideQuotes) {
      if (character === '"' && nextCharacter === '"') {
        field += '"';
        index += 1;
      } else if (character === '"') {
        insideQuotes = false;
      } else {
        field += character;
      }
      continue;
    }

    if (character === '"' && field.length === 0) {
      insideQuotes = true;
    } else if (character === ",") {
      row.push(field);
      field = "";
    } else if (character === "\n" || character === "\r") {
      if (character === "\r" && nextCharacter === "\n") index += 1;
      row.push(field);
      if (row.some((value) => value.length > 0)) rows.push(row);
      row = [];
      field = "";
    } else {
      field += character;
    }
  }

  if (insideQuotes) {
    throw new Error("The exercise catalog contains an unterminated quoted field.");
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    if (row.some((value) => value.length > 0)) rows.push(row);
  }

  return rows;
}

function parseNumber(value: string, field: string, line: number): number {
  if (!value.trim()) {
    throw new Error(`Missing ${field} value on exercise catalog line ${line}.`);
  }
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) {
    throw new Error(`Invalid ${field} value on exercise catalog line ${line}.`);
  }
  return parsed;
}

export function parseExerciseCatalog(csv: string): ExerciseCatalogEntry[] {
  const [headerRow, ...dataRows] = parseCsvRows(csv);
  if (!headerRow || headerRow.join(",") !== headers.join(",")) {
    throw new Error("The exercise catalog has an unsupported CSV header.");
  }

  const ids = new Set<string>();
  return dataRows.map((columns, index) => {
    const line = index + 2;
    if (columns.length !== headers.length) {
      throw new Error(`Invalid column count on exercise catalog line ${line}.`);
    }

    const values = Object.fromEntries(
      headers.map((header, columnIndex) => [header, columns[columnIndex]]),
    );
    const secondaryMuscleTags = columns[3]
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean);
    const csvEntry = ExerciseCatalogEntrySchema.parse({
      ...values,
      secondaryMuscleTags,
      sets: parseNumber(columns[6], "sets", line),
      weightKg: parseNumber(columns[8], "weightKg", line),
      defaultRestSeconds: parseNumber(
        columns[9],
        "defaultRestSeconds",
        line,
      ),
    });

    if (ids.has(csvEntry.id)) {
      throw new Error(`Duplicate exercise id "${csvEntry.id}" on line ${line}.`);
    }
    ids.add(csvEntry.id);
    const normalized = ExerciseSchema.parse({
      ...csvEntry,
      muscleGroup: csvEntry.primaryMuscleTag,
    });
    return { ...normalized, ...csvEntry };
  });
}

export const exerciseCatalog = parseExerciseCatalog(csvContent);

import { z } from "zod";
import catalogMarkdown from "../../catalogo_listas_por_regi_o_e_fichas_de_treino_prontas.md?raw";
import {
  DifficultyEnum,
  MuscleGroupEnum,
  MuscleListCatalogSchema,
  PresetSheetSchema,
  WorkoutListSchema,
  type Exercise,
  type MuscleListCatalog,
  type PresetSheet,
  type WorkoutList,
} from "../schemas/fitness.schemas";
import { exerciseCatalog, type ExerciseCatalogEntry } from "./exercise-catalog";

type CatalogSection = "muscle-lists" | "preset-sheets" | null;
type PresetLevel = z.infer<typeof DifficultyEnum>;

type PendingPreset = {
  id: string;
  title: string;
  level: PresetLevel;
  description: string;
  muscleTags: z.infer<typeof MuscleGroupEnum>[];
  lists: WorkoutList[];
};

type PendingWorkoutList = {
  letter: string;
  title: string;
  exerciseLines: number[];
};

function toExercise(entry: ExerciseCatalogEntry): Exercise {
  return entry;
}

function parsePresetLevel(value: string): PresetLevel {
  return DifficultyEnum.parse(value === "MÉDIO" ? "MEDIO" : value);
}

function parseExerciseLines(value: string): number[] {
  return [...value.matchAll(/\[(\d+(?:,\s*\d+)*)\]/g)].flatMap((match) =>
    match[1].split(",").map((line) => Number(line.trim())),
  );
}

export function parseApprovedWorkoutCatalog(
  markdown: string,
  catalogEntries: ExerciseCatalogEntry[],
): { muscleLists: MuscleListCatalog[]; presetSheets: PresetSheet[] } {
  const entriesByCsvLine = new Map(
    catalogEntries.map((entry, index) => [index + 2, entry]),
  );
  const muscleLists: MuscleListCatalog[] = [];
  const presetSheets: PresetSheet[] = [];
  let section: CatalogSection = null;
  let muscleGroup: z.infer<typeof MuscleGroupEnum> | null = null;
  let presetLevel: PresetLevel | null = null;
  let presetDescription = "";
  let currentPreset: PendingPreset | null = null;
  let currentList: PendingWorkoutList | null = null;

  const finishList = () => {
    if (!currentPreset || !currentList) return;

    const exercises = currentList.exerciseLines.map((csvLine) => {
      const entry = entriesByCsvLine.get(csvLine);
      if (!entry) {
        throw new Error(
          `The approved workout catalog references missing exercise CSV line ${csvLine}.`,
        );
      }
      return toExercise(entry);
    });
    const list = WorkoutListSchema.parse({
      id: `${currentPreset.id}-${currentList.letter}`,
      title: currentList.title,
      muscleTags: [...new Set(exercises.map((exercise) => exercise.muscleGroup))],
      exercises,
    });
    currentPreset.lists.push(list);
    currentList = null;
  };

  const finishPreset = () => {
    if (!currentPreset) return;
    finishList();
    if (currentPreset.muscleTags.length === 0) {
      currentPreset.muscleTags = [
        ...new Set(
          currentPreset.lists.flatMap((list) =>
            list.exercises.map((exercise) => exercise.muscleGroup),
          ),
        ),
      ];
    }
    presetSheets.push(PresetSheetSchema.parse(currentPreset));
    currentPreset = null;
  };

  for (const line of markdown.split(/\r?\n/)) {
    if (line.startsWith("## Parte 1:")) {
      finishPreset();
      section = "muscle-lists";
      continue;
    }
    if (line.startsWith("## Parte 2:")) {
      finishPreset();
      section = "preset-sheets";
      continue;
    }

    if (section === "muscle-lists") {
      const groupMatch = line.match(
        /^### \d+\. .+ \(`([A-Z_]+)`(?: —[^)]*)?\)$/,
      );
      if (groupMatch) {
        muscleGroup = MuscleGroupEnum.parse(groupMatch[1]);
        continue;
      }

      if (!line.startsWith("|")) continue;
      const cells = line
        .split("|")
        .slice(1, -1)
        .map((cell) => cell.trim().replaceAll("`", ""));
      if (!cells[0]?.startsWith("L-") || !muscleGroup) continue;

      const exercises = parseExerciseLines(cells[3])
        .map((csvLine) => {
          const entry = entriesByCsvLine.get(csvLine);
          if (!entry) {
            throw new Error(
              `The approved workout catalog references missing exercise CSV line ${csvLine}.`,
            );
          }
          return toExercise(entry);
        });
      muscleLists.push(
        MuscleListCatalogSchema.parse({
          id: cells[0],
          title: cells[1],
          level: parsePresetLevel(cells[2]),
          muscleGroup,
          description: cells[4],
          muscleTags: [muscleGroup],
          exercises,
        }),
      );
      continue;
    }

    if (section !== "preset-sheets") continue;

    const levelMatch = line.match(
      /^### Nível (BAIXO|MÉDIO|ALTO) Desempenho(?:\s*\((.+)\))?/,
    );
    if (levelMatch) {
      finishPreset();
      presetLevel = parsePresetLevel(levelMatch[1]);
      presetDescription = levelMatch[2] ?? "";
      continue;
    }

    const presetMatch = line.match(
      /^(?:#### \d+\. Ficha ([A-Z]\d+):\s*(.+)|\d+\. \*\*Ficha ([A-Z]\d+):\s*(.+)\*\*)$/,
    );
    if (presetMatch) {
      finishPreset();
      const presetId = presetMatch[1] ?? presetMatch[3];
      const presetTitle = presetMatch[2] ?? presetMatch[4];
      if (!presetLevel || !presetId || !presetTitle) {
        throw new Error(`Missing performance level for preset ${presetId ?? "unknown"}.`);
      }
      currentPreset = {
        id: presetId,
        title: presetTitle,
        level: presetLevel,
        description: presetDescription,
        muscleTags: [],
        lists: [],
      };
      continue;
    }

    const tagsMatch = line.match(/^\* \*\*Tags:\*\*(.*)$/);
    if (tagsMatch && currentPreset) {
      currentPreset.muscleTags = [
        ...tagsMatch[1].matchAll(/`([A-Z_]+)`/g),
      ].map((tag) => MuscleGroupEnum.parse(tag[1]));
      continue;
    }

    const listMatch = line.match(
      /^\s*\* \*\*Lista ([A-E])(?: — (.+?) \(\d+ exercícios?\)| \((.+?)\)):\*\*/,
    );
    if (listMatch && currentPreset) {
      finishList();
      currentList = {
        letter: listMatch[1],
        title: listMatch[2] ?? listMatch[3],
        exerciseLines: parseExerciseLines(line),
      };
      continue;
    }

    if (currentList) {
      currentList.exerciseLines.push(...parseExerciseLines(line));
    }
  }

  finishPreset();
  return { muscleLists, presetSheets };
}

const approvedCatalog = parseApprovedWorkoutCatalog(
  catalogMarkdown,
  exerciseCatalog,
);

export const approvedMuscleLists = approvedCatalog.muscleLists;
export const approvedPresetSheets = approvedCatalog.presetSheets;

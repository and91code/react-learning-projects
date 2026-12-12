import { z } from "zod";

export const MuscleGroupEnum = z.enum([
  "PEITO",
  "COSTAS",
  "OMBROS",
  "BICEPS",
  "TRICEPS",
  "QUADRICEPS",
  "POSTERIOR",
  "GLUTEOS",
  "PANTURRILHA",
  "ABDOMEN",
  "FULL_BODY",
]);

export const DifficultyEnum = z.enum(["BAIXO", "MEDIO", "ALTO"]);

export const ActivityTypeEnum = z.enum(["MUSCULACAO", "CARDIO", "AVULSA"]);

export const UserProfileSchema = z.object({
  uid: z.string(),
  name: z.string().min(1),
  email: z.string().email(),
  photoURL: z.string().url().optional().nullable(),
  weeklyGoal: z.number().int().min(1).max(7).default(4),
  createdAt: z.string().datetime(),
});

export const ExerciseFieldsSchema = z.object({
  id: z.string(),
  name: z.string().min(2, "Exercise name is required"),
  muscleGroup: MuscleGroupEnum,
  primaryMuscleTag: MuscleGroupEnum.optional(),
  secondaryMuscleTags: z.array(MuscleGroupEnum).optional(),
  difficulty: DifficultyEnum.optional(),
  equipment: z.string().optional(),
  sets: z.number().int().min(1).max(20),
  reps: z.string().min(1, "Enter the repetition target"),
  weightKg: z.number().min(0).default(0),
  notes: z.string().max(200).optional(),
  defaultRestSeconds: z.number().int().min(0).optional(),
  mechanicType: z.enum(["Composto", "Isolado"]).optional(),
  instructions: z.string().optional(),
});

function normalizeExerciseInput(value: unknown): unknown {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return value;
  }
  const data = value as Record<string, unknown>;
  const primaryMuscleTag = data.primaryMuscleTag ?? data.muscleGroup;
  const muscleGroup = data.muscleGroup ?? data.primaryMuscleTag;

  return {
    ...data,
    muscleGroup,
    primaryMuscleTag,
    secondaryMuscleTags: data.secondaryMuscleTags ?? [],
    equipment: data.equipment ?? "",
    sets: data.sets ?? data.defaultSets,
    reps: data.reps ?? data.defaultReps,
    weightKg: data.weightKg ?? data.suggestedWeightKg ?? 0,
    defaultRestSeconds: data.defaultRestSeconds ?? 0,
    instructions: data.instructions ?? "",
  };
}

type ExerciseFields = z.infer<typeof ExerciseFieldsSchema>;

export const ExerciseSchema: z.ZodType<ExerciseFields, ExerciseFields> =
  z.preprocess<unknown, typeof ExerciseFieldsSchema, ExerciseFields>(
    normalizeExerciseInput,
    ExerciseFieldsSchema,
  );

const PersonalExerciseFieldsSchema = ExerciseFieldsSchema.extend({
    primaryMuscleTag: MuscleGroupEnum,
    secondaryMuscleTags: z.array(MuscleGroupEnum),
    equipment: z.string(),
    defaultRestSeconds: z.number().int().min(0),
    instructions: z.string(),
    userId: z.string().min(1),
  });
type PersonalExerciseFields = z.infer<typeof PersonalExerciseFieldsSchema>;

export const PersonalExerciseSchema: z.ZodType<
  PersonalExerciseFields,
  ExerciseFields & { userId: string }
> = z.preprocess<
  unknown,
  typeof PersonalExerciseFieldsSchema,
  ExerciseFields & { userId: string }
>(normalizeExerciseInput, PersonalExerciseFieldsSchema);
export type PersonalExercise = z.infer<typeof PersonalExerciseSchema>;

export const WorkoutListSchema = z.object({
  id: z.string(),
  title: z.string().min(1),
  muscleTags: z.array(MuscleGroupEnum).min(1),
  exercises: z.array(ExerciseSchema).min(1).max(20),
});

export const WorkoutSheetSchema = z.object({
  id: z.string().optional(),
  userId: z.string(),
  title: z.string().min(3),
  description: z.string().max(300).optional(),
  level: DifficultyEnum.optional(),
  lists: z.array(WorkoutListSchema).min(1).max(5),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export const NewWorkoutSheetSchema = WorkoutSheetSchema.extend({
  level: DifficultyEnum,
});

export const PresetSheetSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  level: DifficultyEnum,
  muscleTags: z.array(MuscleGroupEnum),
  lists: z.array(WorkoutListSchema).max(5),
});

export const MuscleListCatalogSchema = z.object({
  id: z.string(),
  title: z.string(),
  muscleGroup: MuscleGroupEnum,
  description: z.string(),
  level: DifficultyEnum,
  muscleTags: z.array(MuscleGroupEnum),
  exercises: z.array(ExerciseSchema).max(20),
});

export const ExerciseExecutionOverrideSchema = z.object({
  weightKg: z.number().min(0),
  reps: z.string().min(1),
});

export const ListExecutionProgressSchema = z.object({
  completedExerciseIds: z.array(z.string()),
  sessionOverrides: z.record(z.string(), ExerciseExecutionOverrideSchema),
  startedAt: z.string().datetime(),
});

export const ActiveWorkoutSchema = z.object({
  userId: z.string(),
  sourceType: z.enum([
    "CUSTOM_SHEET",
    "PRESET_SHEET",
    "MUSCLE_LIST_SELECTION",
  ]),
  sourceId: z.string().optional(),
  title: z.string(),
  lists: z.array(WorkoutListSchema).max(5),
  currentListIndex: z.number().int().min(0).default(0),
  executionProgress: z
    .record(z.string(), ListExecutionProgressSchema)
    .default({}),
  activatedAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export const QuickActivityFormSchema = z
  .object({
    category: z.enum(["CORRIDA", "BIKE", "AVULSA"]),
    title: z.string().optional(),
    executedAt: z.string().min(1),
    durationMinutes: z.coerce.number().min(1),
    calories: z.coerce.number().min(0).optional(),
    distanceKm: z.coerce.number().min(0).optional(),
    avgHeartRate: z.coerce.number().int().min(40).max(240).optional(),
    steps: z.coerce.number().int().min(0).optional(),
    notes: z.string().max(250).optional(),
  })
  .refine((data) => Number.isFinite(new Date(data.executedAt).getTime()), {
    message: "Informe uma data e hora válidas",
    path: ["executedAt"],
  })
  .refine(
    (data) =>
      data.category !== "AVULSA" ||
      Boolean(data.title && data.title.trim().length >= 2),
    {
      message: "Informe o nome da atividade (ex.: Futebol, Natação).",
      path: ["title"],
    },
  );

export const ActivityLogSchema = z.object({
  id: z.string().optional(),
  userId: z.string(),
  type: ActivityTypeEnum,
  title: z.string(),
  executedAt: z.string().datetime(),
  dateKey: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  summaryMetrics: z.record(
    z.string(),
    z.union([z.string(), z.number()]),
  ),
});

export const DailyCheckinSchema = z.object({
  id: z.string(),
  userId: z.string(),
  dateKey: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  activitiesCount: z.number().int().min(1),
  activityTypes: z.array(ActivityTypeEnum),
  lastUpdatedAt: z.string().datetime(),
});

export type UserProfile = z.infer<typeof UserProfileSchema>;
export type Exercise = z.infer<typeof ExerciseSchema>;
export type WorkoutList = z.infer<typeof WorkoutListSchema>;
export type WorkoutSheet = z.infer<typeof WorkoutSheetSchema>;
export type NewWorkoutSheet = z.infer<typeof NewWorkoutSheetSchema>;
export type PresetSheet = z.infer<typeof PresetSheetSchema>;
export type MuscleListCatalog = z.infer<typeof MuscleListCatalogSchema>;
export type MuscleGroup = z.infer<typeof MuscleGroupEnum>;
export type ExerciseExecutionOverride = z.infer<
  typeof ExerciseExecutionOverrideSchema
>;
export type ListExecutionProgress = z.infer<
  typeof ListExecutionProgressSchema
>;
export type ActiveWorkout = z.infer<typeof ActiveWorkoutSchema>;
export type QuickActivityForm = z.infer<typeof QuickActivityFormSchema>;
export type ActivityLog = z.infer<typeof ActivityLogSchema>;
export type DailyCheckin = z.infer<typeof DailyCheckinSchema>;
export type ActivityType = z.infer<typeof ActivityTypeEnum>;

import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ListChecks,
  Trash2,
} from "lucide-react";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type FocusEvent,
  type ReactNode,
} from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import {
  ExerciseExecutionOverrideSchema,
  MuscleGroupEnum,
  WorkoutListSchema,
} from "../../schemas/fitness.schemas";
import { Button } from "../ui/button";
import { Dialog } from "../ui/dialog";

type WorkoutListData = z.input<typeof WorkoutListSchema>;
type ExerciseInput = WorkoutListData["exercises"][number];
type MuscleGroup = z.infer<typeof MuscleGroupEnum>;
type ExerciseOverrideInput = z.input<typeof ExerciseExecutionOverrideSchema>;
type ExerciseOverride = z.output<typeof ExerciseExecutionOverrideSchema>;
const repetitionOptions = ["6", "8", "10", "12"] as const;
const plannedRepetitionOptions = ["6", "8", "10", "12", "15", "20", "25"] as const;
const plannedSetOptions = [3, 4, 5] as const;
type ExerciseErrors = Partial<Record<"sets" | "reps" | "weightKg", string>>;
type ExerciseField = "sets" | "reps" | "weightKg";
type ExerciseChange = (field: ExerciseField, value: number | string) => void;
type MoveDirection = "up" | "down";
type ListErrors = {
  title?: string;
  muscleTags?: string;
  exercises?: Record<string, ExerciseErrors>;
};

type CommonProps = {
  list: WorkoutListData;
  initiallyExpanded?: boolean;
  errors?: ListErrors;
};

type EditProps = CommonProps & {
  mode: "edit";
  onListTitleChange: (title: string) => void;
  onMuscleTagToggle: (tag: MuscleGroup) => void;
  onExerciseChange: (
    exerciseId: string,
    field: ExerciseField,
    value: number | string,
  ) => void;
  onAddExercise: () => void;
  onRemoveExercise: (exerciseId: string) => void;
  onRemoveList?: () => void;
  canRemoveList?: boolean;
  listPosition?: number;
  listCount?: number;
  onMoveList?: (direction: MoveDirection) => void;
  onMoveExercise: (
    exerciseId: string,
    direction: MoveDirection,
  ) => void;
};

type ViewProps = CommonProps & {
  mode: "view";
};

type TrainingProps = CommonProps & {
  mode: "training";
  completedExerciseIds: string[];
  executionOverrides: Record<string, ExerciseOverride>;
  isSaving: boolean;
  onExerciseCompletionChange: (
    exerciseId: string,
    completed: boolean,
  ) => Promise<boolean>;
  onExecutionOverrideChange: (
    exerciseId: string,
    values: ExerciseOverrideInput,
  ) => Promise<boolean>;
};

export type WorkoutListProps = EditProps | ViewProps | TrainingProps;

export function WorkoutList(props: WorkoutListProps) {
  const [isExpanded, setExpanded] = useState(props.initiallyExpanded ?? true);
  const [movementAnnouncement, setMovementAnnouncement] = useState("");
  const previouslyComplete = useRef(false);
  const isMounted = useRef(false);
  const listHeaderRef = useRef<HTMLDivElement>(null);
  const listMoveButtonRefs = useRef<
    Partial<Record<MoveDirection, HTMLButtonElement>>
  >({});
  const detailsId = useId();
  const completedExerciseIds =
    props.mode === "training" ? props.completedExerciseIds : [];
  const completedSet = new Set(completedExerciseIds);
  const completedCount = props.list.exercises.filter((exercise) =>
    completedSet.has(exercise.id),
  ).length;
  const isComplete =
    props.mode === "training" &&
    props.list.exercises.length > 0 &&
    completedCount === props.list.exercises.length;
  const canMoveList =
    props.mode === "edit" &&
    props.onMoveList !== undefined &&
    props.listPosition !== undefined &&
    props.listCount !== undefined;

  const moveList = (direction: MoveDirection) => {
    if (
      props.mode !== "edit" ||
      !props.onMoveList ||
      props.listPosition === undefined ||
      props.listCount === undefined
    )
      return;
    const nextPosition = props.listPosition + (direction === "up" ? -1 : 1);
    const focusDirection: MoveDirection =
      nextPosition === 1
        ? "down"
        : nextPosition === props.listCount
          ? "up"
          : direction;
    props.onMoveList(direction);
    setMovementAnnouncement(
      `${props.list.title || "Lista"} movida para a posição ${nextPosition} de ${props.listCount}.`,
    );
    window.requestAnimationFrame(() =>
      listMoveButtonRefs.current[focusDirection]?.focus(),
    );
  };

  useEffect(() => {
    if (isComplete && !previouslyComplete.current) {
      setExpanded(false);
      if (isMounted.current) listHeaderRef.current?.focus();
    }
    previouslyComplete.current = isComplete;
    isMounted.current = true;
  }, [isComplete]);

  const title =
    props.mode === "edit" ? (
      <label className="min-w-0 flex-1">
        <span className="sr-only">Nome da lista</span>
        <input
          className="w-full rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-sm text-white"
          value={props.list.title}
          onChange={(event) =>
            props.onListTitleChange(event.currentTarget.value)
          }
        />
        {props.errors?.title && (
          <span role="alert" className="mt-1 block text-xs text-rose-300">
            {props.errors.title}
          </span>
        )}
      </label>
    ) : (
      <span
        className={`min-w-0 flex-1 truncate font-semibold ${
          isComplete ? "text-slate-400 line-through" : "text-white"
        }`}
      >
        {props.list.title}
      </span>
    );

  return (
    <section
      className={`rounded-2xl border bg-white/2 ${
        props.mode === "training" && isComplete
          ? "border-emerald-400/30"
          : "border-white/10"
      }`}
      aria-label={`Lista ${props.list.title || "sem título"}`}
    >
      <div
        ref={listHeaderRef}
        tabIndex={-1}
        role="group"
        aria-label={`Lista ${props.list.title || "sem título"}${isComplete ? ", concluída" : ""}`}
        className="flex items-center gap-3 p-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
      >
        <ListChecks
          size={17}
          className="shrink-0 text-emerald-300"
          aria-hidden="true"
        />
        {title}
        {canMoveList && props.mode === "edit" && (
          <div className="flex shrink-0">
            <button
              className="inline-flex size-12 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 disabled:pointer-events-none disabled:opacity-50 sm:size-9"
              ref={(node) => {
                listMoveButtonRefs.current.up = node ?? undefined;
              }}
              type="button"
              aria-label={`Mover ${props.list.title || "lista"} para cima, posição ${props.listPosition} de ${props.listCount}`}
              disabled={props.listPosition === 1}
              onClick={() => moveList("up")}
            >
              <ArrowUp size={16} aria-hidden="true" />
            </button>
            <button
              className="inline-flex size-12 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 disabled:pointer-events-none disabled:opacity-50 sm:size-9"
              ref={(node) => {
                listMoveButtonRefs.current.down = node ?? undefined;
              }}
              type="button"
              aria-label={`Mover ${props.list.title || "lista"} para baixo, posição ${props.listPosition} de ${props.listCount}`}
              disabled={props.listPosition === props.listCount}
              onClick={() => moveList("down")}
            >
              <ArrowDown size={16} aria-hidden="true" />
            </button>
          </div>
        )}
        {props.mode === "training" && (
          <span className="shrink-0 text-xs text-slate-400">
            {completedCount}/{props.list.exercises.length} concluídos
          </span>
        )}
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={`${isExpanded ? "Recolher" : "Expandir"} lista ${props.list.title || "sem título"}`}
          aria-expanded={isExpanded}
          aria-controls={detailsId}
          onClick={() => setExpanded((expanded) => !expanded)}
        >
          <ChevronDown
            size={17}
            className={`transition-transform ${isExpanded ? "rotate-180" : ""}`}
            aria-hidden="true"
          />
        </Button>
      </div>

      <div
        id={detailsId}
        hidden={!isExpanded}
        className="space-y-4 border-t border-white/10 px-4 pb-4 pt-3"
      >
        {props.mode === "edit" && (
          <MuscleTagSelector
            selectedTags={props.list.muscleTags}
            error={props.errors?.muscleTags}
            onToggle={props.onMuscleTagToggle}
          />
        )}
        {props.mode !== "edit" && <MuscleTags tags={props.list.muscleTags} />}
        {props.list.exercises.length === 0 ? (
          <p className="text-sm text-slate-400">
            Esta lista não possui exercícios.
          </p>
        ) : (
          <div className="space-y-3">
            {props.list.exercises.map((exercise, index) =>
              props.mode === "edit" ? (
                <WorkoutExercise
                  key={exercise.id}
                  exercise={exercise}
                  mode="edit"
                  position={index + 1}
                  total={props.list.exercises.length}
                  errors={props.errors?.exercises?.[exercise.id]}
                  onMove={(direction) => {
                    props.onMoveExercise(exercise.id, direction);
                    const position = index + (direction === "up" ? 0 : 2);
                    setMovementAnnouncement(
                      `${exercise.name} movido para a posição ${position} de ${props.list.exercises.length}.`,
                    );
                  }}
                  onChange={(field, value) =>
                    props.onExerciseChange(exercise.id, field, value)
                  }
                  onRemove={() => props.onRemoveExercise(exercise.id)}
                  onAfterRemove={() =>
                    window.setTimeout(() => listHeaderRef.current?.focus(), 0)
                  }
                />
              ) : props.mode === "training" ? (
                <WorkoutExercise
                  key={exercise.id}
                  exercise={exercise}
                  mode="training"
                  isCompleted={completedSet.has(exercise.id)}
                  override={props.executionOverrides[exercise.id]}
                  isSaving={props.isSaving}
                  onCompletionChange={(completed) =>
                    props.onExerciseCompletionChange(exercise.id, completed)
                  }
                  onOverrideChange={(values) =>
                    props.onExecutionOverrideChange(exercise.id, values)
                  }
                />
              ) : (
                <WorkoutExercise
                  key={exercise.id}
                  exercise={exercise}
                  mode="view"
                />
              ),
            )}
          </div>
        )}
        {props.mode === "edit" && (
          <p className="sr-only" role="status" aria-live="polite" aria-atomic="true">
            {movementAnnouncement}
          </p>
        )}
        {props.mode === "edit" && (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Button
              type="button"
              variant="secondary"
              disabled={
                props.list.exercises.length >= 20 ||
                props.list.muscleTags.length === 0
              }
              onClick={props.onAddExercise}
            >
              Adicionar exercício ({props.list.exercises.length}/20)
            </Button>
            {props.canRemoveList && props.onRemoveList && (
              <Button
                type="button"
                variant="danger"
                onClick={props.onRemoveList}
              >
                Remover lista
              </Button>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

function WorkoutExercise({
  exercise,
  ...props
}: {
  exercise: ExerciseInput;
} & (
  | {
      mode: "edit";
      errors?: ExerciseErrors;
      onChange: ExerciseChange;
      onRemove: () => void;
      onAfterRemove: () => void;
      position: number;
      total: number;
      onMove: (direction: MoveDirection) => void;
    }
  | {
      mode: "view";
    }
  | {
      mode: "training";
      isCompleted: boolean;
      override?: ExerciseOverride;
      isSaving: boolean;
      onCompletionChange: (completed: boolean) => Promise<boolean>;
      onOverrideChange: (values: ExerciseOverrideInput) => Promise<boolean>;
    }
)) {
  const { mode } = props;
  const detailsId = useId();
  const [isExpanded, setExpanded] = useState(
    mode !== "training" || !props.isCompleted,
  );
  const wasCompleted = useRef(mode === "training" ? props.isCompleted : false);
  const [isDeleteOpen, setDeleteOpen] = useState(false);
  const moveButtonRefs = useRef<
    Partial<Record<MoveDirection, HTMLButtonElement>>
  >({});

  useEffect(() => {
    if (mode !== "training") return;
    if (props.isCompleted && !wasCompleted.current) setExpanded(false);
    wasCompleted.current = props.isCompleted;
  }, [mode, props]);

  const savedOverride = mode === "training" ? props.override : undefined;
  const storedRepetitions = savedOverride?.reps ?? exercise.reps;
  const initialRepetitions =
    repetitionOptions.find(
      (repetitions) => repetitions === storedRepetitions,
    ) ?? "10";
  const initialWeightKg =
    savedOverride?.weightKg ?? exercise.weightKg ?? 0;
  const initialValues: ExerciseOverrideInput = {
    weightKg: initialWeightKg,
    reps: initialRepetitions,
  };
  const { register, handleSubmit, reset, formState } =
    useForm<ExerciseOverrideInput>({
      resolver: zodResolver(ExerciseExecutionOverrideSchema),
      defaultValues: initialValues,
    });

  useEffect(() => {
    reset({ weightKg: initialWeightKg, reps: initialRepetitions });
  }, [initialWeightKg, initialRepetitions, reset]);

  const saveOverride =
    mode === "training"
      ? handleSubmit(async (values) => {
          if (
            values.weightKg === initialValues.weightKg &&
            values.reps === initialValues.reps
          ) {
            return;
          }
          if (!(await props.onOverrideChange(values))) reset(initialValues);
        })
      : undefined;

  const handleBlur = (event: FocusEvent<HTMLElement>) => {
    if (!saveOverride) return;
    const nextFocused = event.relatedTarget;
    if (
      nextFocused instanceof Node &&
      event.currentTarget.contains(nextFocused)
    )
      return;
    void saveOverride();
  };

  return (
    <article
      className="rounded-xl border border-white/10 bg-slate-950/50 p-4"
      onBlurCapture={handleBlur}
    >
      <div className="flex flex-wrap items-center gap-3">
        {mode === "training" && (
          <input
            type="checkbox"
            className="size-4 shrink-0 accent-emerald-400"
            checked={props.isCompleted}
            disabled={props.isSaving}
            aria-label={`Marcar ${exercise.name} como concluído`}
            onChange={(event) =>
              void props.onCompletionChange(event.currentTarget.checked)
            }
          />
        )}
        {mode === "training" ? (
          <button
            type="button"
            className={`min-w-0 flex-1 text-left font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
              props.isCompleted ? "text-slate-400 line-through" : "text-white"
            }`}
            aria-label={`${props.isCompleted ? "Desmarcar" : "Marcar"} ${exercise.name} como concluído`}
            disabled={props.isSaving}
            onClick={() => void props.onCompletionChange(!props.isCompleted)}
          >
            {exercise.name}
          </button>
        ) : (
          <span className="min-w-0 flex-1 font-semibold text-white">
            {exercise.name}
          </span>
        )}
        {mode !== "view" && (
          <span className="text-xs text-slate-400 hidden lg:inline-block">
            {exercise.muscleGroup.replaceAll("_", " ")}
          </span>
        )}
        {mode === "edit" && (
          <div className="flex shrink-0">
            <button
              className="inline-flex size-12 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 disabled:pointer-events-none disabled:opacity-50 sm:size-9"
              ref={(node) => {
                moveButtonRefs.current.up = node ?? undefined;
              }}
              type="button"
              aria-label={`Mover ${exercise.name} para cima, posição ${props.position} de ${props.total}`}
              disabled={props.position === 1}
              onClick={() => {
                props.onMove("up");
                const nextPosition = props.position - 1;
                const focusDirection: MoveDirection =
                  nextPosition === 1 ? "down" : "up";
                window.requestAnimationFrame(() =>
                  moveButtonRefs.current[focusDirection]?.focus(),
                );
              }}
            >
              <ArrowUp size={16} aria-hidden="true" />
            </button>
            <button
              className="inline-flex size-12 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 disabled:pointer-events-none disabled:opacity-50 sm:size-9"
              ref={(node) => {
                moveButtonRefs.current.down = node ?? undefined;
              }}
              type="button"
              aria-label={`Mover ${exercise.name} para baixo, posição ${props.position} de ${props.total}`}
              disabled={props.position === props.total}
              onClick={() => {
                props.onMove("down");
                const nextPosition = props.position + 1;
                const focusDirection: MoveDirection =
                  nextPosition === props.total ? "up" : "down";
                window.requestAnimationFrame(() =>
                  moveButtonRefs.current[focusDirection]?.focus(),
                );
              }}
            >
              <ArrowDown size={16} aria-hidden="true" />
            </button>
          </div>
        )}
        {mode === "edit" && (
          <Button
            type="button"
            variant="danger"
            size="icon"
            aria-label={`Remover ${exercise.name}`}
            onClick={() => setDeleteOpen(true)}
          >
            <Trash2 size={15} aria-hidden="true" />
          </Button>
        )}
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={`${isExpanded ? "Recolher" : "Expandir"} detalhes de ${exercise.name}`}
          aria-expanded={isExpanded}
          aria-controls={detailsId}
          onClick={() => setExpanded((expanded) => !expanded)}
        >
          <ChevronDown
            size={16}
            className={`transition-transform ${isExpanded ? "rotate-180" : ""}`}
            aria-hidden="true"
          />
        </Button>
      </div>

      <div id={detailsId} hidden={!isExpanded} className="mt-4 space-y-3">
        {mode === "view" && (
          <p className="text-xs text-slate-400">
            {exercise.muscleGroup.replaceAll("_", " ")}
          </p>
        )}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
          <ExerciseValue
            label="Carga (kg)"
          >
            {mode === "training" ? (
              <input
                type="number"
                min={0}
                step={0.5}
                disabled={props.isSaving}
                className="w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-sm text-white"
                {...register("weightKg", { valueAsNumber: true })}
              />
            ) : mode === "edit" ? (
              <input
                type="number"
                min={0}
                step={0.5}
                className="w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-sm text-white"
                value={exercise.weightKg}
                onChange={(event) =>
                  props.onChange(
                    "weightKg",
                    event.currentTarget.value === ""
                      ? ""
                      : Number(event.currentTarget.value),
                  )
                }
              />
            ) : (
              <span>{exercise.weightKg} kg</span>
            )}
            {mode === "edit" && props.errors?.weightKg && (
              <span className="text-xs text-rose-300">
                {props.errors.weightKg}
              </span>
            )}
            {mode === "training" && formState.errors.weightKg && (
              <span className="text-xs text-rose-300">
                Informe uma carga válida.
              </span>
            )}
          </ExerciseValue>

          <ExerciseValue
            label="Repetições"
            required={mode === "edit"}
            hasValue={Boolean(exercise.reps.trim())}
          >
            {mode === "training" ? (
              <select
                className="w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-sm text-white"
                disabled={props.isSaving}
                {...register("reps")}
              >
                {repetitionOptions.map((repetitions) => (
                  <option key={repetitions} value={repetitions}>
                    {repetitions}
                  </option>
                ))}
              </select>
            ) : mode === "edit" ? (
              <select
                className="w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-sm text-white"
                value={exercise.reps}
                onChange={(event) =>
                  props.onChange("reps", event.currentTarget.value)
                }
              >
                {!exercise.reps && <option value="">Selecione</option>}
                {optionsWithCurrent(plannedRepetitionOptions, exercise.reps).map((repetitions) => (
                  <option key={repetitions} value={repetitions}>{repetitions}</option>
                ))}
              </select>
            ) : (
              <span>{exercise.reps}</span>
            )}
            {mode === "edit" && props.errors?.reps && (
              <span className="text-xs text-rose-300">{props.errors.reps}</span>
            )}
            {mode === "training" && formState.errors.reps && (
              <span className="text-xs text-rose-300">
                Informe as repetições antes de salvar.
              </span>
            )}
          </ExerciseValue>

          <ExerciseValue
            label="Séries"
            required={mode === "edit"}
            hasValue={Number.isFinite(exercise.sets) && exercise.sets > 0}
          >
            {mode === "edit" ? (
              <select
                className="w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-sm text-white"
                value={exercise.sets}
                onChange={(event) =>
                  props.onChange("sets", Number(event.currentTarget.value))
                }
              >
                {optionsWithCurrent(plannedSetOptions, exercise.sets).map((sets) => (
                  <option key={sets} value={sets}>{sets}</option>
                ))}
              </select>
            ) : (
              <span>{exercise.sets}</span>
            )}
            {mode === "edit" && props.errors?.sets && (
              <span className="text-xs text-rose-300">{props.errors.sets}</span>
            )}
          </ExerciseValue>

          {mode !== "view" && (
            <span className="text-xs text-slate-400 lg:hidden">
              {exercise.muscleGroup.replaceAll("_", " ")}
            </span>
          )}
        </div>
      </div>

      {mode === "edit" && (
        <Dialog
          open={isDeleteOpen}
          onClose={() => setDeleteOpen(false)}
          title={`Remover ${exercise.name}?`}
          icon={<Trash2 className="text-rose-300" />}
        >
          <p className="text-sm text-slate-300">
            O exercício será removido desta lista da ficha. Os registros de
            atividades já concluídas não serão alterados.
          </p>
          <div className="mt-5 flex justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setDeleteOpen(false)}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant="danger"
              onClick={() => {
                props.onRemove();
                setDeleteOpen(false);
                props.onAfterRemove();
              }}
            >
              Remover exercício
            </Button>
          </div>
        </Dialog>
      )}
    </article>
  );
}

function ExerciseValue({
  label,
  required = false,
  hasValue = true,
  children,
}: {
  label: string;
  required?: boolean;
  hasValue?: boolean;
  children: ReactNode;
}) {
  return (
    <label className="flex min-w-0 flex-col gap-1 text-xs text-slate-400">
      {label}
      {children}
      {required && !hasValue && (
        <span role="alert" className="text-xs text-rose-300">
          Campo obrigatório.
        </span>
      )}
    </label>
  );
}

function optionsWithCurrent<T extends string | number>(
  options: readonly T[],
  current: T,
): readonly T[] {
  return options.some((option) => String(option) === String(current))
    ? options
    : [...options, current];
}

function MuscleTags({ tags }: { tags: MuscleGroup[] }) {
  return (
    <div className="flex flex-wrap gap-2" aria-label="Regiões musculares">
      {tags.map((tag) => (
        <span
          key={tag}
          className="rounded-full bg-emerald-400/10 px-2.5 py-1 text-xs text-emerald-200"
        >
          {tag.replaceAll("_", " ")}
        </span>
      ))}
    </div>
  );
}

function MuscleTagSelector({
  selectedTags,
  error,
  onToggle,
}: {
  selectedTags: MuscleGroup[];
  error?: string;
  onToggle: (tag: MuscleGroup) => void;
}) {
  const orderedTags = [...MuscleGroupEnum.options]
    .sort((left, right) => left.localeCompare(right))
    .sort(
      (left, right) =>
        Number(selectedTags.includes(right)) -
        Number(selectedTags.includes(left)),
    );

  return (
    <fieldset className="space-y-2">
      <legend className="text-sm text-slate-300">Regiões musculares</legend>
      <div className="flex flex-wrap gap-2">
        {orderedTags.map((tag) => (
          <label
            key={tag}
            className="cursor-pointer rounded-full border border-white/10 px-3 py-1.5 text-xs text-slate-300 focus-within:ring-2 focus-within:ring-emerald-400 has-checked:border-emerald-300/50 has-checked:bg-emerald-400/10 has-checked:text-emerald-200"
          >
            <input
              className="sr-only"
              type="checkbox"
              checked={selectedTags.includes(tag)}
              onChange={() => onToggle(tag)}
            />
            {tag.replaceAll("_", " ")}
          </label>
        ))}
      </div>
      {error && (
        <p role="alert" className="text-xs text-rose-300">
          {error}
        </p>
      )}
    </fieldset>
  );
}

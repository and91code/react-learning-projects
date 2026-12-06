import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ClipboardList,
  Dumbbell,
  Edit3,
  ListChecks,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import {
  useFieldArray,
  useForm,
  useWatch,
  type Control,
  type FieldErrors,
  type UseFormRegister,
  type UseFormSetValue,
} from "react-hook-form";
import { useNavigate, useParams } from "react-router-dom";
import { z } from "zod";
import { toast } from "sonner";
import { Button } from "../../components/ui/button";
import { Badge } from "../../components/ui/badge";
import { Dialog } from "../../components/ui/dialog";
import { getFirebaseServices } from "../../config/firebase";
import {
  exerciseCatalog,
  type ExerciseCatalogEntry,
} from "../../data/exercise-catalog";
import {
  deleteWorkoutSheet,
  getWorkoutSheet,
  listWorkoutSheets,
  createWorkoutSheet,
  updateWorkoutSheet,
} from "../../repositories/workout-sheet.repository";
import { getActiveWorkout } from "../../repositories/active-workout.repository";
import { activateWorkoutSheet } from "../../services/workout.service";
import {
  MuscleGroupEnum,
  WorkoutSheetSchema,
  type WorkoutSheet,
} from "../../schemas/fitness.schemas";
import { useAuthStore } from "../../stores/useAuthStore";

const WorkoutSheetFormSchema = WorkoutSheetSchema.omit({
  id: true,
  userId: true,
  createdAt: true,
  updatedAt: true,
});
type WorkoutSheetFormInput = z.input<typeof WorkoutSheetFormSchema>;
type WorkoutSheetFormValues = z.output<typeof WorkoutSheetFormSchema>;

const muscleGroups = MuscleGroupEnum.options;
const createList = () => ({
  id: crypto.randomUUID(),
  title: "",
  muscleTags: [] as (typeof muscleGroups)[number][],
  exercises: [],
});

export function WorkoutSheetsView() {
  const {
    sheets,
    isLoading,
    error,
    canCreate,
    activatingSheetId,
    openCreateForm,
    openEditForm,
    removeSheet,
    activateSheet,
  } = useWorkoutSheetsPage();

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-[0.2em] text-emerald-300">
            TREINOS PERSONALIZADOS
          </p>
          <h1 className="mt-2 flex items-center gap-3 text-3xl font-bold text-white"><ClipboardList className="text-emerald-300" />Minhas fichas</h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-400">
            Organize listas de exercícios e ajuste as metas de cada movimento.
          </p>
        </div>
        <Button icon={<Plus size={16} />} onClick={openCreateForm} disabled={!canCreate || isLoading}>
          Criar ficha ({sheets.length}/5)
        </Button>
      </div>

      {error && (
        <p role="alert" className="rounded-xl border border-rose-400/30 bg-rose-400/10 p-4 text-sm text-rose-200">
          {error}
        </p>
      )}

      {isLoading ? (
        <p role="status" className="text-sm text-slate-400">
          Carregando suas fichas...
        </p>
      ) : sheets.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/15 p-8 text-center">
          <h2 className="flex items-center justify-center gap-2 font-semibold text-white"><ClipboardList className="text-emerald-300" />Você ainda não criou fichas</h2>
          <p className="mt-2 text-sm text-slate-400">
            Comece criando uma ficha personalizada.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {sheets.map((sheet) => (
            <article
              className="flex flex-col rounded-2xl border border-white/10 bg-white/[0.03] p-5"
              key={sheet.id}
            >
              <h2 className="flex items-center gap-2 text-lg font-semibold text-white"><ClipboardList size={18} className="shrink-0 text-emerald-300" />{sheet.title}</h2>
              {sheet.description && (
                <p className="mt-2 text-sm text-slate-400">{sheet.description}</p>
              )}
              <p className="mt-3 text-xs text-slate-500">
                {sheet.lists.length} listas ·{" "}
                {sheet.lists.reduce((count, list) => count + list.exercises.length, 0)}{" "}
                exercícios
              </p>
              <div className="mt-auto flex justify-end gap-2 pt-4">
                <Button
                  type="button"
                  size="sm"
                  className="[&>span]:!hidden"
                  icon={<Check size={14} />}
                  disabled={activatingSheetId === sheet.id}
                  aria-label={activatingSheetId === sheet.id ? "Ativando ficha" : "Usar essa ficha"}
                  title={activatingSheetId === sheet.id ? "Ativando ficha" : "Usar essa ficha"}
                  onClick={() => void activateSheet(sheet)}
                >
                  {activatingSheetId === sheet.id ? "Ativando..." : "Usar essa ficha"}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  className="[&>span]:!hidden"
                  icon={<Edit3 size={14} />}
                  aria-label="Editar ficha"
                  title="Editar ficha"
                  onClick={() => openEditForm(sheet)}
                >
                  Editar
                </Button>
                <Button
                  type="button"
                  variant="danger"
                  size="sm"
                  className="[&>span]:!hidden"
                  icon={<Trash2 size={14} />}
                  onClick={() => void removeSheet(sheet)}
                  aria-label={`Excluir ${sheet.title}`}
                  title={`Excluir ${sheet.title}`}
                >
                  Excluir
                </Button>
              </div>
            </article>
          ))}
        </div>
      )}
      {!canCreate && (
        <p className="text-sm text-slate-400">
          Limite de 5 fichas atingido. Exclua uma ficha para criar outra.
        </p>
      )}
    </section>
  );
}

export function WorkoutSheetEditorView() {
  const { sheetId } = useParams();
  const user = useAuthStore((state) => state.user);
  const navigate = useNavigate();
  const [initialSheet, setInitialSheet] = useState<WorkoutSheet | null>(null);
  const [isLoading, setLoading] = useState(Boolean(sheetId));
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    if (!sheetId) return;
    if (!user) {
      setError("Sua sessão expirou. Entre novamente para editar a ficha.");
      setLoading(false);
      return;
    }
    void (async () => {
      try {
        const { db } = getFirebaseServices();
        const sheet = await getWorkoutSheet(db, user.uid, sheetId);
        if (!active) return;
        if (!sheet) throw new Error("A ficha solicitada não existe.");
        setInitialSheet(sheet);
      } catch (reason) {
        if (active) setError(reason instanceof Error ? reason.message : "Não foi possível carregar a ficha.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [sheetId, user]);

  const save = async (values: WorkoutSheetFormValues): Promise<boolean> => {
    try {
      if (!user) throw new Error("Sua sessão expirou. Entre novamente para salvar.");
      const { db } = getFirebaseServices();
      let savedSheet: WorkoutSheet;
      if (initialSheet?.id) {
        savedSheet = await updateWorkoutSheet(db, user.uid, initialSheet.id, values);
      } else {
        const now = new Date().toISOString();
        savedSheet = await createWorkoutSheet(db, { ...values, userId: user.uid, createdAt: now, updatedAt: now });
      }
      setInitialSheet(savedSheet);
      toast.success(initialSheet?.id ? "Ficha atualizada" : "Ficha criada");
      return true;
    } catch (reason) {
      toast.error("Não foi possível salvar a ficha", {
        description: reason instanceof Error ? reason.message : "Tente novamente.",
      });
      return false;
    }
  };

  const remove = async (): Promise<boolean> => {
    if (!user || !initialSheet?.id) {
      toast.error("Não foi possível excluir a ficha", {
        description: "Sua sessão expirou. Entre novamente para continuar.",
      });
      return false;
    }

    try {
      await deleteWorkoutSheet(getFirebaseServices().db, user.uid, initialSheet.id);
      toast.success("Ficha excluída");
      navigate("/fichas");
      return true;
    } catch (reason) {
      toast.error("Não foi possível excluir a ficha", {
        description: reason instanceof Error ? reason.message : "Tente novamente.",
      });
      return false;
    }
  };

  if (isLoading) return <p role="status">Carregando ficha...</p>;
  if (error) return <p role="alert" className="text-rose-300">{error}</p>;
  return (
    <WorkoutSheetForm
      key={initialSheet?.id ?? "new"}
      initialSheet={initialSheet}
      onCancel={() => navigate("/fichas")}
      onSave={save}
      onDelete={initialSheet?.id ? remove : undefined}
    />
  );
}

function WorkoutSheetForm({
  initialSheet,
  onCancel,
  onSave,
  onDelete,
}: {
  initialSheet: WorkoutSheet | null;
  onCancel: () => void;
  onSave: (values: WorkoutSheetFormValues) => Promise<boolean>;
  onDelete?: () => Promise<boolean>;
}) {
  const [activeTab, setActiveTab] = useState<"sheet" | "lists">("sheet");
  const [isDeleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [isDeleting, setDeleting] = useState(false);
  const initialValues: WorkoutSheetFormInput = initialSheet
    ? {
        title: initialSheet.title,
        description: initialSheet.description,
        lists: initialSheet.lists,
      }
    : { title: "", description: "", lists: [createList()] };
  const {
    control,
    register,
    setValue,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<
    WorkoutSheetFormInput,
    undefined,
    WorkoutSheetFormValues
  >({
    resolver: zodResolver(WorkoutSheetFormSchema),
    defaultValues: initialValues,
  });
  const { fields, append, remove } = useFieldArray({ control, name: "lists" });
  const watchedLists = useWatch({ control, name: "lists" }) ?? [];

  return (
    <form
      className="space-y-5 rounded-2xl border border-emerald-300/20 bg-emerald-300/[0.04] p-5"
      onSubmit={(event) => {
        void handleSubmit(async (values) => {
          if (await onSave(values)) reset(values);
        }, (formErrors) => {
          setActiveTab(formErrors.lists ? "lists" : "sheet");
        })(event);
      }}
      noValidate
    >
      <div className="flex items-center justify-between gap-3">
        <h1 className="flex items-center gap-2 text-xl font-semibold text-white">
          <ClipboardList size={20} className="text-emerald-300" />
          {initialSheet ? "Editar ficha" : "Nova ficha"}
        </h1>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="[&>span]:!hidden"
            icon={<ArrowLeft size={16} />}
            aria-label="Voltar para fichas"
            title="Voltar para fichas"
            onClick={onCancel}
          >
            Voltar
          </Button>
          {onDelete && (
            <Button
              type="button"
              variant="danger"
              size="icon"
              className="[&>span]:!hidden"
              icon={<Trash2 size={16} />}
              aria-label="Excluir ficha"
              title="Excluir ficha"
              onClick={() => setDeleteDialogOpen(true)}
            >
              Excluir ficha
            </Button>
          )}
        </div>
      </div>

      <div role="tablist" aria-label="Seções da ficha" className="flex gap-2 border-b border-white/10">
        <button id="sheet-tab" type="button" role="tab" aria-controls="sheet-panel" aria-selected={activeTab === "sheet"} onClick={() => setActiveTab("sheet")} className={`flex items-center gap-2 px-4 py-2 text-sm ${activeTab === "sheet" ? "border-b-2 border-emerald-300 text-white" : "text-slate-400"}`}>
          <ClipboardList size={15} aria-hidden="true" /><span className="sr-only sm:not-sr-only">Ficha</span>
        </button>
        <button id="lists-tab" type="button" role="tab" aria-controls="lists-panel" aria-selected={activeTab === "lists"} onClick={() => setActiveTab("lists")} className={`flex items-center gap-2 px-4 py-2 text-sm ${activeTab === "lists" ? "border-b-2 border-emerald-300 text-white" : "text-slate-400"}`}>
          <ListChecks size={15} aria-hidden="true" /><span className="sr-only sm:not-sr-only">Listas ({fields.length})</span>
        </button>
      </div>

      {activeTab === "sheet" ? (
        <div id="sheet-panel" role="tabpanel" aria-labelledby="sheet-tab" className="space-y-4">
          <label className="block space-y-1 text-sm text-slate-300">
            <span>Nome da ficha</span>
            <input className="w-full rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-white" {...register("title")} />
            {errors.title && <span role="alert" className="text-xs text-rose-300">{errors.title.message}</span>}
          </label>
          <label className="block space-y-1 text-sm text-slate-300">
            <span>Descrição (opcional)</span>
            <textarea className="w-full rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-white" rows={2} {...register("description")} />
            {errors.description && <span role="alert" className="text-xs text-rose-300">{errors.description.message}</span>}
          </label>
        </div>
      ) : (
        <div id="lists-panel" role="tabpanel" aria-labelledby="lists-tab" className="space-y-4">
          {fields.map((field, index) => (
            <details key={field.id} open={index === 0} className="rounded-xl border border-white/10 bg-slate-950/40">
              <summary className="flex cursor-pointer items-center justify-between gap-3 p-4 text-sm font-semibold text-white">
                <span className="flex items-center gap-2"><ListChecks size={16} className="text-emerald-300" />Lista {index + 1}: {watchedLists[index]?.title || "Sem título"}</span>
                <ChevronDown size={16} aria-hidden="true" />
              </summary>
              <div className="px-4 pb-4">
                <WorkoutListEditor
                  control={control}
                  register={register}
                  setValue={setValue}
                  errors={errors}
                  listIndex={index}
                  onRemove={() => remove(index)}
                  canRemove={fields.length > 1}
                />
              </div>
            </details>
          ))}
          <div className="flex justify-end">
            <Button
              type="button"
              variant="secondary"
              icon={<Plus size={15} />}
              onClick={() => append(createList())}
              disabled={fields.length >= 5}
            >
              Adicionar lista ({fields.length}/5)
            </Button>
          </div>
        </div>
      )}

      <div className="flex justify-end">
        <Button type="submit" icon={<Check size={15} />} disabled={isSubmitting}>
          {isSubmitting ? "Salvando..." : "Salvar ficha"}
        </Button>
      </div>
      <Dialog
        open={isDeleteDialogOpen}
        onClose={() => setDeleteDialogOpen(false)}
        title="Excluir ficha?"
        icon={<Trash2 className="text-rose-300" />}
      >
        <p className="text-sm text-slate-300">
          Esta ação excluirá permanentemente a ficha e não poderá ser desfeita.
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <Button
            type="button"
            variant="secondary"
            icon={<X size={15} />}
            onClick={() => setDeleteDialogOpen(false)}
            disabled={isDeleting}
          >
            Manter ficha
          </Button>
          <Button
            type="button"
            variant="danger"
            icon={<Trash2 size={15} />}
            disabled={isDeleting}
            onClick={() => {
              if (!onDelete) return;
              setDeleting(true);
              void onDelete().then((deleted) => {
                if (deleted) setDeleteDialogOpen(false);
              }).finally(() => setDeleting(false));
            }}
          >
            {isDeleting ? "Excluindo..." : "Confirmar exclusão"}
          </Button>
        </div>
      </Dialog>
    </form>
  );
}

function WorkoutListEditor({
  control,
  register,
  setValue,
  errors,
  listIndex,
  onRemove,
  canRemove,
}: {
  control: Control<
    WorkoutSheetFormInput,
    undefined,
    WorkoutSheetFormValues
  >;
  register: UseFormRegister<WorkoutSheetFormInput>;
  setValue: UseFormSetValue<WorkoutSheetFormInput>;
  errors: FieldErrors<WorkoutSheetFormInput>;
  listIndex: number;
  onRemove: () => void;
  canRemove: boolean;
}) {
  const [isPickerOpen, setPickerOpen] = useState(false);
  const exercisesName = `lists.${listIndex}.exercises` as const;
  const muscleTagsName = `lists.${listIndex}.muscleTags` as const;
  const { fields, append, remove } = useFieldArray({
    control,
    name: exercisesName,
  });
  const selectedMuscleTags = useWatch({ control, name: muscleTagsName }) ?? [];
  const selectedExercises = useWatch({ control, name: exercisesName }) ?? [];
  const listErrors = errors.lists?.[listIndex];

  const addCatalogExercise = (entry: ExerciseCatalogEntry) => {
    append({
      id: entry.id,
      name: entry.name,
      muscleGroup: entry.primaryMuscleTag,
      sets: entry.defaultSets,
      reps: entry.defaultReps,
      weightKg: entry.suggestedWeightKg,
    });
    if (!selectedMuscleTags.includes(entry.primaryMuscleTag)) {
      setValue(muscleTagsName, [...selectedMuscleTags, entry.primaryMuscleTag], {
        shouldValidate: true,
      });
    }
  };

  return (
    <fieldset className="space-y-4">
      <div className="flex items-end justify-between gap-3">
        <label className="w-full max-w-[220px] space-y-1 text-sm text-slate-300">
          <span>Nome da lista</span>
          <input
            className="w-full rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-white"
            {...register(`lists.${listIndex}.title`)}
          />
        </label>
        {canRemove && (
          <Button
            type="button"
            variant="danger"
            size="icon"
            className="[&>span]:!hidden"
            icon={<Trash2 size={15} />}
            onClick={onRemove}
            aria-label={`Remover lista ${listIndex + 1}`}
            title={`Remover lista ${listIndex + 1}`}
          >
            Remover
          </Button>
        )}
      </div>
      {listErrors?.title?.message && (
        <p className="text-xs text-rose-300">{listErrors.title.message}</p>
      )}

      <fieldset className="space-y-2">
        <legend className="text-sm text-slate-300">Regiões musculares</legend>
        <div className="flex flex-wrap gap-2">
          {[...muscleGroups]
            .sort((left, right) => left.localeCompare(right))
            .sort((left, right) => Number(selectedMuscleTags.includes(right)) - Number(selectedMuscleTags.includes(left)))
            .map((muscleGroup) => (
            <label
              className="cursor-pointer"
              key={muscleGroup}
            >
              <Badge variant={selectedMuscleTags.includes(muscleGroup) ? "default" : "secondary"}>
                <input className="sr-only" type="checkbox" value={muscleGroup} {...register(muscleTagsName)} />
                {muscleGroup.replaceAll("_", " ")}
              </Badge>
            </label>
          ))}
        </div>
        {listErrors?.muscleTags?.message ? (
          <p className="text-xs text-rose-300">
            {listErrors.muscleTags.message}
          </p>
        ) : selectedMuscleTags.length === 0 ? (
          <p className="text-xs text-slate-500">
            Selecione ao menos uma região muscular.
          </p>
        ) : null}
      </fieldset>

      <div className="space-y-3">
        {fields.map((field, exerciseIndex) => (
          <div
            className="grid gap-3 rounded-lg bg-slate-950/70 p-3 sm:grid-cols-4"
            key={field.id}
          >
            <div className="sm:col-span-4 flex items-center justify-between gap-3">
              <p className="text-sm font-medium text-white">{field.name}</p>
              <Button
                type="button"
                variant="danger"
                size="icon"
                className="[&>span]:!hidden"
                icon={<Trash2 size={14} />}
                onClick={() => remove(exerciseIndex)}
                aria-label={`Remover ${field.name}`}
                title={`Remover ${field.name}`}
              >
                Remover exercício
              </Button>
            </div>
            <label className="space-y-1 text-xs text-slate-400">
              <span>Séries sugeridas</span>
              <input
                className="w-full rounded-md border border-white/10 bg-slate-900 px-2 py-1.5 text-white"
                type="number"
                min={1}
                max={20}
                {...register(
                  `lists.${listIndex}.exercises.${exerciseIndex}.sets`,
                  { valueAsNumber: true },
                )}
              />
              {listErrors?.exercises?.[exerciseIndex]?.sets?.message && (
                <span className="block text-rose-300">
                  {listErrors.exercises[exerciseIndex]?.sets?.message}
                </span>
              )}
            </label>
            <label className="space-y-1 text-xs text-slate-400">
              <span>Repetições sugeridas</span>
              <input
                className="w-full rounded-md border border-white/10 bg-slate-900 px-2 py-1.5 text-white"
                {...register(
                  `lists.${listIndex}.exercises.${exerciseIndex}.reps`,
                )}
              />
              {listErrors?.exercises?.[exerciseIndex]?.reps?.message && (
                <span className="block text-rose-300">
                  {listErrors.exercises[exerciseIndex]?.reps?.message}
                </span>
              )}
            </label>
            <label className="space-y-1 text-xs text-slate-400">
              <span>Carga planejada (kg)</span>
              <input
                className="w-full rounded-md border border-white/10 bg-slate-900 px-2 py-1.5 text-white"
                type="number"
                min={0}
                step={0.5}
                {...register(
                  `lists.${listIndex}.exercises.${exerciseIndex}.weightKg`,
                  { valueAsNumber: true },
                )}
              />
              {listErrors?.exercises?.[exerciseIndex]?.weightKg?.message && (
                <span className="block text-rose-300">
                  {listErrors.exercises[exerciseIndex]?.weightKg?.message}
                </span>
              )}
            </label>
            <p className="self-end text-xs text-slate-500">
              {field.muscleGroup.replaceAll("_", " ")}
            </p>
          </div>
        ))}
        {fields.length >= 20 && (
          <p className="text-xs text-slate-400">Limite de 20 exercícios atingido.</p>
        )}
        {listErrors?.exercises?.message && (
          <p className="text-xs text-rose-300">
            {listErrors.exercises.message}
          </p>
        )}
        <Button
          type="button"
          variant="secondary"
          size="sm"
          icon={<Plus size={14} />}
          onClick={() => setPickerOpen(true)}
          disabled={fields.length >= 20 || selectedMuscleTags.length === 0}
        >
          Adicionar exercício ({fields.length}/20)
        </Button>
        {selectedMuscleTags.length === 0 && (
          <p className="text-xs text-slate-400">Selecione uma região muscular antes de adicionar exercícios.</p>
        )}
      </div>

      {isPickerOpen && (
        <ExerciseCatalogPicker
          onClose={() => setPickerOpen(false)}
          onSelect={addCatalogExercise}
          filterGroups={selectedMuscleTags}
          selectedExerciseIds={selectedExercises.map((exercise) => exercise.id)}
        />
      )}
    </fieldset>
  );
}

export function ExerciseCatalogPicker({
  onClose,
  onSelect,
  filterGroups,
  selectedExerciseIds,
}: {
  onClose: () => void;
  onSelect: (entry: ExerciseCatalogEntry) => void;
  filterGroups: (typeof muscleGroups)[number][];
  selectedExerciseIds: string[];
}) {
  const [search, setSearch] = useState("");
  const [muscleGroup, setMuscleGroup] = useState<string>("ALL");
  const dialogRef = useRef<HTMLElement>(null);
  const matchingExercises = exerciseCatalog.filter((entry) => {
    const matchesGroup = filterGroups.includes(entry.primaryMuscleTag)
      && (muscleGroup === "ALL" || entry.primaryMuscleTag === muscleGroup);
    const matchesSearch = `${entry.name} ${entry.equipment}`
      .toLocaleLowerCase()
      .includes(search.trim().toLocaleLowerCase());
    return matchesGroup && matchesSearch;
  });
  const handleDialogKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      onClose();
      return;
    }
    if (event.key !== "Tab") return;

    const focusable = dialogRef.current?.querySelectorAll<HTMLElement>(
      'button:not([disabled]), input:not([disabled]), select:not([disabled])',
    );
    if (!focusable?.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-3 sm:items-center">
      <section
        ref={dialogRef}
        className="max-h-[90vh] w-full max-w-3xl overflow-hidden rounded-2xl border border-white/10 bg-slate-900 shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="exercise-picker-title"
        onKeyDown={handleDialogKeyDown}
      >
        <div className="flex items-center justify-between border-b border-white/10 p-4">
          <h2 id="exercise-picker-title" className="flex items-center gap-2 text-lg font-semibold text-white">
            <Dumbbell size={18} className="text-emerald-300" />
            Selecionar exercício
          </h2>
          <Button type="button" variant="ghost" size="sm" icon={<X size={15} />} onClick={onClose}>
            Fechar
          </Button>
        </div>
        <div className="flex flex-wrap justify-end gap-3 p-4">
          <label className="order-1 w-full max-w-[224px] text-sm text-slate-300">
            <span className="sr-only">Filtrar por região muscular</span>
            <select
              className="w-full rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-white"
              value={muscleGroup}
              onChange={(event) => setMuscleGroup(event.target.value)}
            >
              <option value="ALL">Todas as regiões</option>
              {filterGroups.map((group) => (
                <option key={group} value={group}>{group.replaceAll("_", " ")}</option>
              ))}
            </select>
          </label>
          <label className="relative order-2 w-full max-w-[224px]">
            <span className="sr-only">Buscar exercício ou equipamento</span>
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
            />
            <input
              autoFocus
              className="w-full rounded-lg border border-white/10 bg-slate-950 py-2 pl-9 pr-3 text-sm text-white"
              placeholder="Buscar exercício ou equipamento"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </label>
        </div>
        <ul className="max-h-[60vh] space-y-2 overflow-y-auto px-4 pb-4">
          {matchingExercises.map((entry) => (
            <li
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 p-3"
              key={entry.id}
            >
              <div className="min-w-0">
                <p className="font-medium text-white">{entry.name}</p>
                <p className="mt-1 text-xs text-slate-400">
                  {entry.primaryMuscleTag.replaceAll("_", " ")} · {entry.equipment}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Sugestão: {entry.defaultSets} séries, {entry.defaultReps} reps,{" "}
                  {entry.suggestedWeightKg} kg
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                icon={selectedExerciseIds.includes(entry.id) ? <Check size={14} /> : <Plus size={14} />}
                disabled={selectedExerciseIds.includes(entry.id)}
                onClick={() => onSelect(entry)}
                aria-label={selectedExerciseIds.includes(entry.id) ? `${entry.name} já adicionado` : `Adicionar ${entry.name}`}
              >
                {selectedExerciseIds.includes(entry.id) ? "Adicionado" : "Adicionar"}
              </Button>
            </li>
          ))}
          {matchingExercises.length === 0 && (
            <li className="py-8 text-center text-sm text-slate-400">
              Nenhum exercício encontrado para esses filtros.
            </li>
          )}
        </ul>
      </section>
    </div>
  );
}

function useWorkoutSheetsPage() {
  const user = useAuthStore((state) => state.user);
  const navigate = useNavigate();
  const loadRequestId = useRef(0);
  const [sheets, setSheets] = useState<WorkoutSheet[]>([]);
  const [isLoading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activatingSheetId, setActivatingSheetId] = useState<string | null>(
    null,
  );
  const canCreate = sheets.length < 5;

  const refresh = useCallback(async () => {
    const requestId = ++loadRequestId.current;
    if (!user) {
      setError("Sua sessão não está disponível. Entre novamente para carregar as fichas.");
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const { db } = getFirebaseServices();
      const loadedSheets = await listWorkoutSheets(db, user.uid);
      if (requestId === loadRequestId.current) setSheets(loadedSheets);
    } catch (reason) {
      if (requestId === loadRequestId.current) {
        setError(
          reason instanceof Error
            ? reason.message
            : "Não foi possível carregar as fichas.",
        );
      }
    } finally {
      if (requestId === loadRequestId.current) setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void refresh();
    return () => {
      loadRequestId.current += 1;
    };
  }, [refresh]);

  const openCreateForm = () => navigate("/fichas/nova");
  const openEditForm = (sheet: WorkoutSheet) => {
    if (sheet.id) navigate(`/fichas/${sheet.id}/editar`);
  };

  const removeSheet = async (sheet: WorkoutSheet) => {
    if (!sheet.id || !user) {
      setError("Não foi possível identificar a ficha ou sua sessão.");
      return;
    }
    if (!window.confirm(`Excluir a ficha "${sheet.title}"?`)) return;

    setError("");
    try {
      const { db } = getFirebaseServices();
      await deleteWorkoutSheet(db, user.uid, sheet.id);
      setSheets((current) => current.filter((item) => item.id !== sheet.id));
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "Não foi possível excluir a ficha.",
      );
    }
  };

  const activateSheet = async (sheet: WorkoutSheet) => {
    if (!sheet.id || !user) {
      setError("Não foi possível identificar a ficha ou sua sessão.");
      return;
    }

    setError("");
    setActivatingSheetId(sheet.id);
    try {
      const { db } = getFirebaseServices();
      const currentWorkout = await getActiveWorkout(db, user.uid);
      if (
        currentWorkout &&
        !window.confirm(
          `Substituir "${currentWorkout.title}" por "${sheet.title}"? O progresso atual será descartado.`,
        )
      ) {
        return;
      }

      await activateWorkoutSheet(db, user.uid, sheet);
      navigate("/treino-ativo");
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "Não foi possível ativar a ficha.",
      );
    } finally {
      setActivatingSheetId(null);
    }
  };

  return {
    sheets,
    isLoading,
    error,
    canCreate,
    activatingSheetId,
    openCreateForm,
    openEditForm,
    removeSheet,
    activateSheet,
  };
}

import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowLeft,
  Check,
  ClipboardList,
  Dumbbell,
  Edit3,
  Eye,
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
  type UseFormSetValue,
} from "react-hook-form";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { z } from "zod";
import {
  CatalogCard,
  CatalogTable,
  CatalogViewControls,
  type CatalogTableRow,
  type CatalogViewMode,
} from "../../components/catalog-presentation";
import { Button } from "../../components/ui/button";
import { Dialog } from "../../components/ui/dialog";
import { PageEyebrow } from "../../components/ui/page-eyebrow";
import { WorkoutList } from "../../components/workout-list";
import { getFirebaseServices } from "../../config/firebase";
import { exerciseCatalog } from "../../data/exercise-catalog";
import { useCatalogFilters } from "../../hooks/use-catalog-filters";
import { getActiveWorkout } from "../../repositories/active-workout.repository";
import {
  listPersonalExercises,
  type PersonalExercise,
} from "../../repositories/personal-exercise.repository";
import {
  createWorkoutSheet,
  deleteWorkoutSheet,
  getWorkoutSheet,
  listWorkoutSheets,
  updateWorkoutSheet,
} from "../../repositories/workout-sheet.repository";
import {
  DifficultyEnum,
  ExerciseSchema,
  MuscleGroupEnum,
  WorkoutSheetSchema,
  type Exercise,
  type WorkoutSheet,
} from "../../schemas/fitness.schemas";
import { activateWorkoutSheet } from "../../services/workout.service";
import { useAuthStore } from "../../stores/useAuthStore";
import { levelLabel } from "../../utils/catalog";

const WorkoutSheetFormSchema = WorkoutSheetSchema.omit({
  id: true,
  userId: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  level: z.preprocess(
    (value) => (value === "" ? undefined : value),
    DifficultyEnum,
  ),
});
type WorkoutSheetFormInput = z.input<typeof WorkoutSheetFormSchema>;
type WorkoutSheetFormValues = z.output<typeof WorkoutSheetFormSchema>;
type MuscleGroup = z.infer<typeof MuscleGroupEnum>;

const createList = () => ({
  id: crypto.randomUUID(),
  title: "",
  muscleTags: [] as MuscleGroup[],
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
    activateSheet,
  } = useWorkoutSheetsPage();
  const {
    filters: { search, selectedGroups, level },
    toggleGroup,
    setLevel,
    setSearch,
    clearGroups,
    storageError,
  } = useCatalogFilters("treino-abc-pro:catalog-filters:workout-sheets");
  const [view, setView] = useState<CatalogViewMode>("cards");
  const [viewingSheet, setViewingSheet] = useState<WorkoutSheet | null>(null);
  const filteredSheets = sheets.filter((sheet) => {
    const tags = [...new Set(sheet.lists.flatMap((list) => list.muscleTags))];
    const matchesGroups =
      selectedGroups.length === 0 ||
      selectedGroups.some((group) => tags.includes(group));
    const matchesLevel = level === "ALL" || sheet.level === level;
    const searchableText = [
      sheet.title,
      sheet.description ?? "",
      ...tags,
      ...sheet.lists.map((list) => list.title),
      ...sheet.lists.flatMap((list) =>
        list.exercises.map((exercise) => exercise.name),
      ),
    ]
      .join(" ")
      .toLocaleLowerCase("pt-BR");
    return (
      matchesGroups &&
      matchesLevel &&
      searchableText.includes(search.trim().toLocaleLowerCase("pt-BR"))
    );
  });
  const sheetRows: CatalogTableRow[] = filteredSheets.map((sheet) => ({
    id: sheet.id ?? `${sheet.userId}-${sheet.title}`,
    name: sheet.title,
    tags: [...new Set(sheet.lists.flatMap((list) => list.muscleTags))],
    exerciseCount: sheet.lists.reduce(
      (count, list) => count + list.exercises.length,
      0,
    ),
    level: sheet.level,
    actions: (
      <WorkoutSheetActions
        isActivating={activatingSheetId === sheet.id}
        onUse={() => void activateSheet(sheet)}
        onView={() => setViewingSheet(sheet)}
        onEdit={() => openEditForm(sheet)}
      />
    ),
  }));

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <PageEyebrow>TREINOS PERSONALIZADOS</PageEyebrow>
          <h1 className="mt-2 flex items-center gap-3 text-3xl font-bold text-white">
            <ClipboardList className="text-emerald-300" />
            Minhas fichas
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-400">
            Organize listas de exercícios e ajuste as metas de cada movimento.
          </p>
        </div>
        <Button
          icon={<Plus size={16} />}
          onClick={openCreateForm}
          disabled={!canCreate || isLoading}
        >
          Criar ficha ({sheets.length}/5)
        </Button>
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-xl border border-rose-400/30 bg-rose-400/10 p-4 text-sm text-rose-200"
        >
          {error}
        </p>
      )}

      <CatalogViewControls
        selectedGroups={selectedGroups}
        onToggleGroup={toggleGroup}
        onClearGroups={clearGroups}
        level={level}
        onLevelChange={setLevel}
        search={search}
        onSearchChange={setSearch}
        searchLabel="Buscar fichas"
        searchPlaceholder="Nome, descrição ou exercício"
        view={view}
        onViewChange={setView}
        storageError={storageError}
      />

      {isLoading ? (
        <p role="status" className="text-sm text-slate-400">
          Carregando suas fichas...
        </p>
      ) : sheets.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/15 p-8 text-center">
          <h2 className="flex items-center justify-center gap-2 font-semibold text-white">
            <ClipboardList className="text-emerald-300" />
            Você ainda não criou fichas
          </h2>
          <p className="mt-2 text-sm text-slate-400">
            Comece criando uma ficha personalizada.
          </p>
        </div>
      ) : filteredSheets.length === 0 ? (
        <p className="rounded-xl border border-dashed border-white/15 p-6 text-sm text-slate-400">
          Nenhuma ficha corresponde aos filtros.
        </p>
      ) : view === "table" ? (
        <CatalogTable rows={sheetRows} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {filteredSheets.map((sheet) => (
            <CatalogCard
              key={sheet.id}
              eyebrow={`Nível ${levelLabel(sheet.level)}`}
              icon={
                <ClipboardList
                  size={18}
                  className="shrink-0 text-emerald-300"
                />
              }
              title={sheet.title}
              details={
                <>
                  <p>{sheet.description}</p>
                  <p>
                    {[
                      sheet.lists.length + " listas",
                      sheet.lists.reduce(
                        (count, list) => count + list.exercises.length,
                        0,
                      ) + " exercícios",
                    ].join(", ")}
                  </p>
                </>
              }
              actions={
                <WorkoutSheetActions
                  isActivating={activatingSheetId === sheet.id}
                  onUse={() => void activateSheet(sheet)}
                  onView={() => setViewingSheet(sheet)}
                  onEdit={() => openEditForm(sheet)}
                />
              }
            />
          ))}
        </div>
      )}
      <Dialog
        open={Boolean(viewingSheet)}
        onClose={() => setViewingSheet(null)}
        title={viewingSheet?.title ?? "Visualizar ficha"}
        icon={<Eye className="text-emerald-300" />}
      >
        {viewingSheet && (
          <div className="space-y-4">
            {viewingSheet.description && (
              <p className="text-sm text-slate-300">
                {viewingSheet.description}
              </p>
            )}
            <p className="text-sm text-emerald-300">
              {levelLabel(viewingSheet.level)} ·{" "}
              {viewingSheet.lists.reduce(
                (count, list) => count + list.exercises.length,
                0,
              )}{" "}
              exercícios
            </p>
            {viewingSheet.lists.map((list) => (
              <WorkoutList key={list.id} mode="view" list={list} />
            ))}
          </div>
        )}
      </Dialog>
      {!canCreate && (
        <p className="text-sm text-slate-400">
          Limite de 5 fichas atingido. Exclua uma ficha para criar outra.
        </p>
      )}
    </section>
  );
}

function WorkoutSheetActions({
  isActivating,
  onUse,
  onView,
  onEdit,
}: {
  isActivating: boolean;
  onUse: () => void;
  onView: () => void;
  onEdit: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      <Button
        type="button"
        size="sm"
        icon={<Check size={14} />}
        disabled={isActivating}
        aria-label={isActivating ? "Ativando ficha" : "Usar ficha"}
        onClick={onUse}
      >
        {isActivating ? "Ativando..." : "Usar"}
      </Button>
      <span
        aria-hidden="true"
        className="mx-1 h-9 w-0.5 self-center bg-white/20"
      />
      <Button
        type="button"
        variant="secondary"
        size="sm"
        icon={<Eye size={14} />}
        aria-label="Visualizar ficha"
        onClick={onView}
      >
        Visualizar
      </Button>
      <Button
        type="button"
        variant="secondary"
        size="sm"
        icon={<Edit3 size={14} />}
        aria-label="Editar ficha"
        onClick={onEdit}
      >
        Editar
      </Button>
    </div>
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
        if (active)
          setError(
            reason instanceof Error
              ? reason.message
              : "Não foi possível carregar a ficha.",
          );
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [sheetId, user]);

  const save = async (values: WorkoutSheetFormValues): Promise<boolean> => {
    try {
      if (!user)
        throw new Error("Sua sessão expirou. Entre novamente para salvar.");
      const { db } = getFirebaseServices();
      let savedSheet: WorkoutSheet;
      if (initialSheet?.id) {
        savedSheet = await updateWorkoutSheet(
          db,
          user.uid,
          initialSheet.id,
          values,
        );
      } else {
        const now = new Date().toISOString();
        savedSheet = await createWorkoutSheet(db, {
          ...values,
          userId: user.uid,
          createdAt: now,
          updatedAt: now,
        });
      }
      setInitialSheet(savedSheet);
      toast.success(initialSheet?.id ? "Ficha atualizada" : "Ficha criada");
      return true;
    } catch (reason) {
      toast.error("Não foi possível salvar a ficha", {
        description:
          reason instanceof Error ? reason.message : "Tente novamente.",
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
      await deleteWorkoutSheet(
        getFirebaseServices().db,
        user.uid,
        initialSheet.id,
      );
      toast.success("Ficha excluída");
      navigate("/fichas");
      return true;
    } catch (reason) {
      toast.error("Não foi possível excluir a ficha", {
        description:
          reason instanceof Error ? reason.message : "Tente novamente.",
      });
      return false;
    }
  };

  if (isLoading) return <p role="status">Carregando ficha...</p>;
  if (error)
    return (
      <p role="alert" className="text-rose-300">
        {error}
      </p>
    );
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
        level: initialSheet.level ?? "",
        lists: initialSheet.lists,
      }
    : { title: "", description: "", level: "", lists: [createList()] };
  const {
    control,
    register,
    setValue,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<WorkoutSheetFormInput, undefined, WorkoutSheetFormValues>({
    resolver: zodResolver(WorkoutSheetFormSchema),
    defaultValues: initialValues,
  });
  const { fields, append, remove, move } = useFieldArray({
    control,
    name: "lists",
  });

  return (
    <form
      className="space-y-5 rounded-2xl border border-emerald-300/20 bg-emerald-300/[0.04] p-5"
      onSubmit={(event) => {
        void handleSubmit(
          async (values) => {
            if (await onSave(values)) reset(values);
          },
          (formErrors) => {
            setActiveTab(formErrors.lists ? "lists" : "sheet");
          },
        )(event);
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

      <div
        role="tablist"
        aria-label="Seções da ficha"
        className="flex gap-2 border-b border-white/10"
      >
        <button
          id="sheet-tab"
          type="button"
          role="tab"
          aria-controls="sheet-panel"
          aria-selected={activeTab === "sheet"}
          onClick={() => setActiveTab("sheet")}
          className={`flex items-center gap-2 px-4 py-2 text-sm ${activeTab === "sheet" ? "border-b-2 border-emerald-300 text-white" : "text-slate-400"}`}
        >
          <ClipboardList size={15} aria-hidden="true" />
          <span className="sr-only sm:not-sr-only">Ficha</span>
        </button>
        <button
          id="lists-tab"
          type="button"
          role="tab"
          aria-controls="lists-panel"
          aria-selected={activeTab === "lists"}
          onClick={() => setActiveTab("lists")}
          className={`flex items-center gap-2 px-4 py-2 text-sm ${activeTab === "lists" ? "border-b-2 border-emerald-300 text-white" : "text-slate-400"}`}
        >
          <ListChecks size={15} aria-hidden="true" />
          <span className="sr-only sm:not-sr-only">
            Listas ({fields.length})
          </span>
        </button>
      </div>

      {activeTab === "sheet" ? (
        <div
          id="sheet-panel"
          role="tabpanel"
          aria-labelledby="sheet-tab"
          className="space-y-4"
        >
          <label className="block space-y-1 text-sm text-slate-300">
            <span>Nome da ficha</span>
            <input
              className="w-full rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-white"
              {...register("title")}
            />
            {errors.title && (
              <span role="alert" className="text-xs text-rose-300">
                {errors.title.message}
              </span>
            )}
          </label>
          <label className="block space-y-1 text-sm text-slate-300">
            <span>Descrição (opcional)</span>
            <textarea
              className="w-full rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-white"
              rows={2}
              {...register("description")}
            />
            {errors.description && (
              <span role="alert" className="text-xs text-rose-300">
                {errors.description.message}
              </span>
            )}
          </label>
          <label className="block space-y-1 text-sm text-slate-300">
            <span>Nível</span>
            <select
              className="w-full rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-white"
              {...register("level")}
            >
              <option value="" disabled>
                Escolha um nível
              </option>
              <option value="BAIXO">Baixo</option>
              <option value="MEDIO">Médio</option>
              <option value="ALTO">Alto</option>
            </select>
            {errors.level && (
              <span role="alert" className="text-xs text-rose-300">
                Escolha um nível antes de salvar a ficha.
              </span>
            )}
          </label>
        </div>
      ) : (
        <div
          id="lists-panel"
          role="tabpanel"
          aria-labelledby="lists-tab"
          className="space-y-4"
        >
          {fields.map((field, index) => (
            <WorkoutListEditor
              key={field.id}
              control={control}
              setValue={setValue}
              errors={errors}
              listIndex={index}
              listPosition={index + 1}
              listCount={fields.length}
              onMoveList={(direction) =>
                move(index, index + (direction === "up" ? -1 : 1))
              }
              onRemove={() => remove(index)}
              canRemove={fields.length > 1}
            />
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
        <Button
          type="submit"
          icon={<Check size={15} />}
          disabled={isSubmitting}
        >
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
              void onDelete()
                .then((deleted) => {
                  if (deleted) setDeleteDialogOpen(false);
                })
                .finally(() => setDeleting(false));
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
  setValue,
  errors,
  listIndex,
  listPosition,
  listCount,
  onMoveList,
  onRemove,
  canRemove,
}: {
  control: Control<WorkoutSheetFormInput, undefined, WorkoutSheetFormValues>;
  setValue: UseFormSetValue<WorkoutSheetFormInput>;
  errors: FieldErrors<WorkoutSheetFormInput>;
  listIndex: number;
  listPosition: number;
  listCount: number;
  onMoveList: (direction: "up" | "down") => void;
  onRemove: () => void;
  canRemove: boolean;
}) {
  const [isPickerOpen, setPickerOpen] = useState(false);
  const exercisesName = `lists.${listIndex}.exercises` as const;
  const muscleTagsName = `lists.${listIndex}.muscleTags` as const;
  const { fields, append, remove, move } = useFieldArray({
    control,
    name: exercisesName,
  });
  const currentList = useWatch({ control, name: `lists.${listIndex}` });
  const selectedMuscleTags = useWatch({ control, name: muscleTagsName }) ?? [];
  const selectedExercises = useWatch({ control, name: exercisesName }) ?? [];
  const listErrors = errors.lists?.[listIndex];

  const addCatalogExercise = (entry: Exercise) => {
    const snapshot = ExerciseSchema.parse(entry);
    append(snapshot);
    const primaryMuscleTag = snapshot.primaryMuscleTag ?? snapshot.muscleGroup;
    if (!selectedMuscleTags.includes(primaryMuscleTag)) {
      setValue(muscleTagsName, [...selectedMuscleTags, primaryMuscleTag], {
        shouldValidate: true,
      });
    }
  };

  const componentErrors = {
    title: listErrors?.title?.message,
    muscleTags: listErrors?.muscleTags?.message,
    exercises: Object.fromEntries(
      selectedExercises.map((exercise, exerciseIndex) => {
        const exerciseErrors = listErrors?.exercises?.[exerciseIndex];
        return [
          exercise.id,
          {
            sets: exerciseErrors?.sets?.message,
            reps: exerciseErrors?.reps?.message,
            weightKg: exerciseErrors?.weightKg?.message,
          },
        ];
      }),
    ),
  };

  const updateExercise = (
    exerciseId: string,
    field: "sets" | "reps" | "weightKg",
    value: number | string,
  ) => {
    const exerciseIndex = selectedExercises.findIndex(
      (exercise) => exercise.id === exerciseId,
    );
    if (exerciseIndex < 0) return;

    switch (field) {
      case "sets":
        setValue(
          `lists.${listIndex}.exercises.${exerciseIndex}.sets`,
          value === "" ? Number.NaN : Number(value),
          { shouldDirty: true, shouldValidate: true },
        );
        break;
      case "reps":
        setValue(
          `lists.${listIndex}.exercises.${exerciseIndex}.reps`,
          String(value),
          { shouldDirty: true, shouldValidate: true },
        );
        break;
      case "weightKg":
        setValue(
          `lists.${listIndex}.exercises.${exerciseIndex}.weightKg`,
          value === "" ? Number.NaN : Number(value),
          { shouldDirty: true, shouldValidate: true },
        );
        break;
    }
  };

  return (
    <fieldset className="space-y-4">
      <WorkoutList
        mode="edit"
        list={currentList}
        initiallyExpanded
        errors={componentErrors}
        listPosition={listPosition}
        listCount={listCount}
        onMoveList={onMoveList}
        canRemoveList={canRemove}
        onListTitleChange={(title) =>
          setValue(`lists.${listIndex}.title`, title, {
            shouldDirty: true,
            shouldValidate: true,
          })
        }
        onMuscleTagToggle={(tag) =>
          setValue(
            muscleTagsName,
            selectedMuscleTags.includes(tag)
              ? selectedMuscleTags.filter((selected) => selected !== tag)
              : [...selectedMuscleTags, tag],
            { shouldDirty: true, shouldValidate: true },
          )
        }
        onExerciseChange={updateExercise}
        onMoveExercise={(exerciseId, direction) => {
          const index = selectedExercises.findIndex(
            (exercise) => exercise.id === exerciseId,
          );
          if (index >= 0) {
            move(index, index + (direction === "up" ? -1 : 1));
          }
        }}
        onAddExercise={() => setPickerOpen(true)}
        onRemoveExercise={(exerciseId) => {
          const index = selectedExercises.findIndex(
            (exercise) => exercise.id === exerciseId,
          );
          if (index >= 0) remove(index);
        }}
        onRemoveList={onRemove}
      />
      {fields.length >= 20 && (
        <p className="text-xs text-slate-400">
          Limite de 20 exercícios atingido.
        </p>
      )}
      {listErrors?.exercises?.message && (
        <p className="text-xs text-rose-300">{listErrors.exercises.message}</p>
      )}
      {selectedMuscleTags.length === 0 && (
        <p className="text-xs text-slate-400">
          Selecione uma região muscular antes de adicionar exercícios.
        </p>
      )}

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
  onSelect: (entry: Exercise) => void;
  filterGroups: MuscleGroup[];
  selectedExerciseIds: string[];
}) {
  const [search, setSearch] = useState("");
  const [muscleGroup, setMuscleGroup] = useState<string>("ALL");
  const [personalExercises, setPersonalExercises] = useState<
    PersonalExercise[]
  >([]);
  const [isLoadingPersonal, setLoadingPersonal] = useState(true);
  const [personalLoadError, setPersonalLoadError] = useState("");
  const user = useAuthStore((state) => state.user);
  const dialogRef = useRef<HTMLElement>(null);
  const loadPersonal = useCallback(async () => {
    if (!user) {
      setPersonalLoadError(
        "Sua sessão não está disponível. Entre novamente para carregar os exercícios.",
      );
      setLoadingPersonal(false);
      return;
    }
    setLoadingPersonal(true);
    setPersonalLoadError("");
    try {
      const { db } = getFirebaseServices();
      setPersonalExercises(await listPersonalExercises(db, user.uid));
    } catch (reason) {
      setPersonalLoadError(
        reason instanceof Error
          ? reason.message
          : "Não foi possível carregar seus exercícios.",
      );
    } finally {
      setLoadingPersonal(false);
    }
  }, [user]);
  useEffect(() => {
    void loadPersonal();
  }, [loadPersonal]);
  const combinedExercises = [
    ...exerciseCatalog.map((exercise) => ({
      exercise,
      origin: "ready" as const,
    })),
    ...personalExercises.map((exercise) => ({
      exercise,
      origin: "personal" as const,
    })),
  ].sort((left, right) =>
    left.exercise.name.localeCompare(right.exercise.name, "pt-BR", {
      sensitivity: "base",
    }),
  );
  const matchingExercises = combinedExercises.filter(({ exercise }) => {
    const primaryMuscleTag = exercise.primaryMuscleTag ?? exercise.muscleGroup;
    const matchesGroup =
      filterGroups.includes(primaryMuscleTag) &&
      (muscleGroup === "ALL" || primaryMuscleTag === muscleGroup);
    const matchesSearch = `${exercise.name} ${exercise.equipment ?? ""}`
      .toLocaleLowerCase("pt-BR")
      .includes(search.trim().toLocaleLowerCase("pt-BR"));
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
      "button:not([disabled]), input:not([disabled]), select:not([disabled])",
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
          <h2
            id="exercise-picker-title"
            className="flex items-center gap-2 text-lg font-semibold text-white"
          >
            <Dumbbell size={18} className="text-emerald-300" />
            Selecionar exercício
          </h2>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Fechar seleção de exercícios"
            title="Fechar seleção de exercícios"
            icon={<X size={16} />}
            onClick={onClose}
          >
            <span className="sr-only">Fechar seleção de exercícios</span>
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
                <option key={group} value={group}>
                  {group.replaceAll("_", " ")}
                </option>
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
        {isLoadingPersonal ? (
          <p role="status" className="px-4 pb-4 text-sm text-slate-400">
            Carregando exercícios pessoais...
          </p>
        ) : personalLoadError ? (
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 pb-4">
            <p role="alert" className="text-sm text-rose-300">
              {personalLoadError}
            </p>
            <Button
              type="button"
              variant="secondary"
              onClick={() => void loadPersonal()}
            >
              Tentar novamente
            </Button>
          </div>
        ) : (
          <ul className="max-h-[60vh] space-y-2 overflow-y-auto px-4 pb-4">
            {matchingExercises.map(({ exercise: entry, origin }) => (
              <li
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 p-3"
                key={entry.id}
              >
                <div className="min-w-0">
                  <p className="font-medium text-white">{entry.name}</p>
                  <p className="mt-1 text-xs text-slate-400">
                    {(entry.primaryMuscleTag ?? entry.muscleGroup).replaceAll(
                      "_",
                      " ",
                    )}{" "}
                    · {entry.equipment}
                    {" · "}
                    {origin === "ready" ? "Exercício pronto" : "Meu exercício"}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Prescrição: {entry.sets} séries, {entry.reps} reps,{" "}
                    {entry.weightKg} kg
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  icon={
                    selectedExerciseIds.includes(entry.id) ? (
                      <Check size={14} />
                    ) : (
                      <Plus size={14} />
                    )
                  }
                  disabled={selectedExerciseIds.includes(entry.id)}
                  onClick={() => onSelect(entry)}
                  aria-label={
                    selectedExerciseIds.includes(entry.id)
                      ? `${entry.name} já adicionado`
                      : `Adicionar ${entry.name}`
                  }
                >
                  {selectedExerciseIds.includes(entry.id)
                    ? "Adicionado"
                    : "Adicionar"}
                </Button>
              </li>
            ))}
            {matchingExercises.length === 0 && (
              <li className="py-8 text-center text-sm text-slate-400">
                Nenhum exercício encontrado para esses filtros.
              </li>
            )}
          </ul>
        )}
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
      setError(
        "Sua sessão não está disponível. Entre novamente para carregar as fichas.",
      );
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
        reason instanceof Error
          ? reason.message
          : "Não foi possível ativar a ficha.",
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
    activateSheet,
  };
}

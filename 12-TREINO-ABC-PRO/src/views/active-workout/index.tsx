import { zodResolver } from "@hookform/resolvers/zod";
import { Check, Dumbbell, ListChecks, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "../../components/ui/button";
import { getFirebaseServices } from "../../config/firebase";
import {
  deleteActiveWorkout,
  getActiveWorkout,
  saveActiveWorkout,
} from "../../repositories/active-workout.repository";
import {
  ExerciseExecutionOverrideSchema,
  type ActiveWorkout,
  type ExerciseExecutionOverride,
  type ListExecutionProgress,
  type WorkoutList,
} from "../../schemas/fitness.schemas";
import { completeWorkoutSession } from "../../services/activity.service";
import { useAuthStore } from "../../stores/useAuthStore";

type OverrideInput = z.input<typeof ExerciseExecutionOverrideSchema>;
const repetitionOptions = ["6", "8", "10", "12"] as const;

export function ActiveWorkoutView() {
  const {
    workout,
    isLoading,
    isSaving,
    error,
    setCurrentList,
    toggleExercise,
    saveExerciseOverride,
    cancelWorkout,
    completeCurrentList,
  } = useActiveWorkoutPage();

  if (isLoading) {
    return <p role="status">Carregando treino em andamento...</p>;
  }
  if (error && !workout) {
    return (
      <p
        role="alert"
        className="rounded-xl border border-rose-400/30 p-4 text-rose-200"
      >
        {error}
      </p>
    );
  }
  if (!workout) {
    return (
      <section className="space-y-4 text-center">
        <h1 className="flex items-center justify-center gap-3 text-2xl font-bold text-white">
          <Dumbbell className="text-emerald-300" />
          Nenhum treino ativo
        </h1>
        <p className="text-sm text-slate-400">
          Escolha uma ficha para iniciar sua sessão.
        </p>
        <Button asChild icon={<Dumbbell size={16} />}>
          <Link to="/fichas">
            <span className="sr-only sm:not-sr-only">Ver minhas fichas</span>
          </Link>
        </Button>
      </section>
    );
  }

  const currentList = workout.lists[workout.currentListIndex];
  if (!currentList) {
    return (
      <p role="alert" className="text-rose-200">
        A ficha ativa não contém uma lista selecionável.
      </p>
    );
  }

  const listProgress = workout.executionProgress[currentList.id];
  const completedExerciseIds = new Set(
    listProgress?.completedExerciseIds ?? [],
  );
  const completedCount = currentList.exercises.filter((exercise) =>
    completedExerciseIds.has(exercise.id),
  ).length;
  const exercisesByMuscleGroup = currentList.exercises.reduce<
    Map<string, typeof currentList.exercises>
  >((groups, exercise) => {
    const group = groups.get(exercise.muscleGroup) ?? [];
    group.push(exercise);
    groups.set(exercise.muscleGroup, group);
    return groups;
  }, new Map());

  return (
    <section className="space-y-6">
      <header className="space-y-2">
        <p className="text-xs font-semibold tracking-[0.2em] text-emerald-300">
          TREINO EM ANDAMENTO
        </p>
        <h1 className="flex items-center gap-3 text-3xl font-bold text-white">
          <Dumbbell className="text-emerald-300" />
          {workout.title}
        </h1>
        <p className="text-sm text-slate-400">
          As alterações são confirmadas pelo Firestore. É necessária uma conexão
          com a internet para continuar.
        </p>
      </header>

      {error && (
        <p
          role="alert"
          className="rounded-xl border border-rose-400/30 bg-rose-400/10 p-4 text-sm text-rose-200"
        >
          {error}
        </p>
      )}
      <nav className="flex flex-wrap gap-2" aria-label="Listas do treino ativo">
        {workout.lists.map((list, index) => (
          <Button
            type="button"
            key={list.id}
            icon={<ListChecks size={15} />}
            variant={
              index === workout.currentListIndex ? "default" : "secondary"
            }
            aria-current={
              index === workout.currentListIndex ? "step" : undefined
            }
            disabled={isSaving}
            onClick={() => void setCurrentList(index)}
          >
            {list.title}
          </Button>
        ))}
      </nav>

      <hr className="border-white/10" />

      <div className="flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-xl font-semibold text-white">
          <ListChecks className="text-emerald-300" />
          {currentList.title}
        </h2>
        <span className="text-sm text-slate-400">
          {completedCount}/{currentList.exercises.length} concluídos
        </span>
      </div>

      <div className="space-y-3">
        {[...exercisesByMuscleGroup].map(([muscleGroup, exercises]) => {
          const groupCompletedCount = exercises.filter((exercise) =>
            completedExerciseIds.has(exercise.id),
          ).length;
          const isGroupComplete = groupCompletedCount === exercises.length;

          return (
            <details
              key={muscleGroup}
              open
              className="rounded-2xl border border-white/10 bg-white/[0.02]"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-2xl p-4 text-sm font-semibold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400">
                <span className="flex items-center gap-2">
                  <ListChecks
                    size={16}
                    className="text-emerald-300"
                    aria-hidden="true"
                  />
                  {muscleGroup.replaceAll("_", " ")}
                </span>
                {isGroupComplete ? (
                  <span className="flex items-center gap-1.5 text-xs font-medium text-emerald-300">
                    <Check size={15} aria-hidden="true" />
                    Todos concluídos
                  </span>
                ) : (
                  <span className="text-xs font-normal text-slate-400">
                    {groupCompletedCount}/{exercises.length} concluídos
                  </span>
                )}
              </summary>
              <div className="space-y-3 px-3 pb-3">
                {exercises.map((exercise) => (
                  <ExerciseExecutionRow
                    key={exercise.id}
                    exercise={exercise}
                    isCompleted={completedExerciseIds.has(exercise.id)}
                    override={listProgress?.sessionOverrides[exercise.id]}
                    isSaving={isSaving}
                    onToggle={(completed) =>
                      toggleExercise(currentList, exercise.id, completed)
                    }
                    onSave={(values) =>
                      saveExerciseOverride(currentList, exercise.id, values)
                    }
                  />
                ))}
              </div>
            </details>
          );
        })}
        {currentList.exercises.length === 0 && (
          <p className="rounded-xl border border-white/10 p-5 text-sm text-slate-400">
            Esta lista não possui exercícios.
          </p>
        )}
      </div>

      <div className="flex justify-end gap-2">
        <Button
          type="button"
          variant="secondary"
          icon={<X size={16} />}
          disabled={isSaving}
          onClick={() => void cancelWorkout()}
        >
          Cancelar treino
        </Button>
        <Button
          type="button"
          icon={<Check size={16} />}
          disabled={isSaving}
          onClick={() => void completeCurrentList()}
        >
          {isSaving ? "Salvando..." : "Concluir Treino"}
        </Button>
      </div>
    </section>
  );
}

function ExerciseExecutionRow({
  exercise,
  isCompleted,
  override,
  isSaving,
  onToggle,
  onSave,
}: {
  exercise: WorkoutList["exercises"][number];
  isCompleted: boolean;
  override: ExerciseExecutionOverride | undefined;
  isSaving: boolean;
  onToggle: (completed: boolean) => Promise<boolean>;
  onSave: (values: OverrideInput) => Promise<boolean>;
}) {
  const [checked, setChecked] = useState(isCompleted);
  const initialWeight = override?.weightKg ?? exercise.weightKg;
  const storedReps = override?.reps ?? exercise.reps;
  const initialReps =
    repetitionOptions.find((reps) => reps === storedReps) ?? "10";
  const initialValues: OverrideInput = {
    weightKg: initialWeight,
    reps: initialReps,
  };
  const { register, handleSubmit, reset, formState } = useForm<OverrideInput>({
    resolver: zodResolver(ExerciseExecutionOverrideSchema),
    defaultValues: initialValues,
  });

  useEffect(() => {
    setChecked(isCompleted);
    reset({ weightKg: initialWeight, reps: initialReps });
  }, [initialReps, initialWeight, isCompleted, reset]);

  const handleToggle = async (completed: boolean) => {
    setChecked(completed);
    if (!(await onToggle(completed))) setChecked(isCompleted);
  };

  const submitOverride = handleSubmit(async (values) => {
    if (values.weightKg === initialWeight && values.reps === initialReps)
      return;
    if (!(await onSave(values))) reset(initialValues);
  });
  const weightField = register("weightKg", { valueAsNumber: true });
  const repsField = register("reps");

  return (
    <article
      className="rounded-2xl border border-white/10 bg-white/[0.03] p-4"
      onBlurCapture={(event) => {
        const nextFocused = event.relatedTarget;
        if (
          nextFocused instanceof Node &&
          event.currentTarget.contains(nextFocused)
        )
          return;
        void submitOverride();
      }}
    >
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <input
            id={`complete-${exercise.id}`}
            className="size-4 shrink-0 accent-emerald-400"
            type="checkbox"
            checked={checked}
            disabled={isSaving}
            onChange={(event) => void handleToggle(event.target.checked)}
            aria-label={`Marcar ${exercise.name} como concluído`}
          />
          <label
            htmlFor={`complete-${exercise.id}`}
            className="min-w-0 flex-1 cursor-pointer font-semibold text-white"
          >
            {exercise.name}
          </label>
          <div className="basis-full text-xs text-slate-500 lg:basis-auto lg:text-right">
            {exercise.muscleGroup.replaceAll("_", " ")} · {exercise.sets} séries
            planejadas
          </div>
        </div>
        <div className="flex flex-col gap-2 lg:flex-row lg:gap-3">
          <label className="w-full space-y-1 text-xs text-slate-400 lg:max-w-[220px]">
            <span className="block">Carga (kg)</span>
            <input
              className="w-full rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-sm text-white"
              type="number"
              min={0}
              step={0.5}
              disabled={isSaving}
              {...weightField}
            />
          </label>
          <label className="w-full space-y-1 text-xs text-slate-400 lg:max-w-[220px]">
            <span className="block">Repetições</span>
            <select
              className="w-full rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-sm text-white"
              disabled={isSaving}
              {...repsField}
            >
              {repetitionOptions.map((reps) => (
                <option key={reps} value={reps}>
                  {reps}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>
      {(formState.errors.weightKg || formState.errors.reps) && (
        <p role="alert" className="mt-2 text-xs text-rose-300">
          Informe uma carga válida e as repetições antes de salvar.
        </p>
      )}
    </article>
  );
}

function useActiveWorkoutPage() {
  const user = useAuthStore((state) => state.user);
  const [workout, setWorkout] = useState<ActiveWorkout | null>(null);
  const [isLoading, setLoading] = useState(true);
  const [isSaving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const loadRequestId = useRef(0);
  const savingRef = useRef(false);

  const refresh = useCallback(async () => {
    const requestId = ++loadRequestId.current;
    if (!user) {
      setError(
        "Sua sessão não está disponível. Entre novamente para carregar o treino.",
      );
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");
    try {
      const activeWorkout = await getActiveWorkout(
        getFirebaseServices().db,
        user.uid,
      );
      if (requestId === loadRequestId.current) setWorkout(activeWorkout);
    } catch (reason) {
      if (requestId === loadRequestId.current) {
        setError(
          reason instanceof Error
            ? reason.message
            : "Não foi possível carregar o treino ativo.",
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

  const persistWorkout = useCallback(
    async (candidate: ActiveWorkout): Promise<boolean> => {
      if (savingRef.current) return false;
      if (!user) {
        setError("Sua sessão expirou. Entre novamente para salvar alterações.");
        return false;
      }

      savingRef.current = true;
      setSaving(true);
      setError("");
      const savingToast = toast.loading("Salvando treino...");
      try {
        const updatedWorkout = {
          ...candidate,
          updatedAt: new Date().toISOString(),
        };
        await saveActiveWorkout(getFirebaseServices().db, updatedWorkout);
        setWorkout(updatedWorkout);
        return true;
      } catch (reason) {
        const message =
          reason instanceof Error
            ? reason.message
            : "Não foi possível salvar o treino.";
        setError(message);
        toast.error("Não foi possível salvar a alteração", {
          description: message,
        });
        return false;
      } finally {
        toast.dismiss(savingToast);
        savingRef.current = false;
        setSaving(false);
      }
    },
    [user],
  );

  const setCurrentList = async (index: number) => {
    if (!workout || index === workout.currentListIndex) return;
    await persistWorkout({ ...workout, currentListIndex: index });
  };

  const toggleExercise = async (
    list: WorkoutList,
    exerciseId: string,
    completed: boolean,
  ) => {
    if (!workout) return false;
    const previousProgress = workout.executionProgress[list.id];
    const progress: ListExecutionProgress = {
      completedExerciseIds: previousProgress?.completedExerciseIds ?? [],
      sessionOverrides: previousProgress?.sessionOverrides ?? {},
      startedAt: previousProgress?.startedAt ?? new Date().toISOString(),
    };
    const completedExerciseIds = new Set(progress.completedExerciseIds);
    if (completed) completedExerciseIds.add(exerciseId);
    else completedExerciseIds.delete(exerciseId);

    return persistWorkout({
      ...workout,
      executionProgress: {
        ...workout.executionProgress,
        [list.id]: {
          ...progress,
          completedExerciseIds: [...completedExerciseIds],
        },
      },
    });
  };

  const saveExerciseOverride = async (
    list: WorkoutList,
    exerciseId: string,
    values: OverrideInput,
  ) => {
    if (!workout) return false;
    const previousProgress = workout.executionProgress[list.id];
    const progress: ListExecutionProgress = {
      completedExerciseIds: previousProgress?.completedExerciseIds ?? [],
      sessionOverrides: previousProgress?.sessionOverrides ?? {},
      startedAt: previousProgress?.startedAt ?? new Date().toISOString(),
    };
    const override = ExerciseExecutionOverrideSchema.parse(values);
    return persistWorkout({
      ...workout,
      executionProgress: {
        ...workout.executionProgress,
        [list.id]: {
          ...progress,
          sessionOverrides: {
            ...progress.sessionOverrides,
            [exerciseId]: override,
          },
        },
      },
    });
  };

  const completeCurrentList = async (): Promise<boolean> => {
    if (savingRef.current) return false;
    if (!user) {
      setError("Sua sessão expirou. Entre novamente para concluir o treino.");
      return false;
    }

    savingRef.current = true;
    setSaving(true);
    setError("");
    try {
      const completion = await completeWorkoutSession(
        getFirebaseServices().db,
        user.uid,
      );
      setWorkout(completion.activeWorkout);
      const nextList =
        completion.activeWorkout.lists[
          completion.activeWorkout.currentListIndex
        ];
      toast.success("Treino concluído", {
        description: `Próximo treino: ${nextList.title}`,
      });
      return true;
    } catch (reason) {
      const message =
        reason instanceof Error
          ? reason.message
          : "Não foi possível concluir o treino.";
      setError(message);
      toast.error("Não foi possível concluir o treino", {
        description: message,
      });
      return false;
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  const cancelWorkout = async (): Promise<boolean> => {
    if (savingRef.current) return false;
    if (!user || !workout) {
      setError("Sua sessão expirou. Entre novamente para cancelar o treino.");
      return false;
    }

    savingRef.current = true;
    setSaving(true);
    setError("");
    const savingToast = toast.loading("Cancelando treino...");
    try {
      await deleteActiveWorkout(getFirebaseServices().db, user.uid);
      setWorkout(null);
      toast.success("Treino cancelado");
      return true;
    } catch (reason) {
      const message =
        reason instanceof Error
          ? reason.message
          : "Não foi possível cancelar o treino.";
      setError(message);
      toast.error("Não foi possível cancelar o treino", {
        description: message,
      });
      return false;
    } finally {
      toast.dismiss(savingToast);
      savingRef.current = false;
      setSaving(false);
    }
  };

  return {
    workout,
    isLoading,
    isSaving,
    error,
    setCurrentList,
    toggleExercise,
    saveExerciseOverride,
    cancelWorkout,
    completeCurrentList,
  };
}

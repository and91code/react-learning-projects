import { Check, Dumbbell, ListChecks, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "../../components/ui/button";
import { PageEyebrow } from "../../components/ui/page-eyebrow";
import { WorkoutList as WorkoutListComponent } from "../../components/workout-list";
import { getFirebaseServices } from "../../config/firebase";
import {
  deleteActiveWorkout,
  getActiveWorkout,
  saveActiveWorkout,
} from "../../repositories/active-workout.repository";
import {
  ExerciseExecutionOverrideSchema,
  type ActiveWorkout,
  type ListExecutionProgress,
  type WorkoutList as WorkoutListData,
} from "../../schemas/fitness.schemas";
import { completeWorkoutSession } from "../../services/activity.service";
import { useAuthStore } from "../../stores/useAuthStore";

type OverrideInput = z.input<typeof ExerciseExecutionOverrideSchema>;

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
  const remainingLists = [
    ...workout.lists.slice(workout.currentListIndex + 1),
    ...workout.lists.slice(0, workout.currentListIndex),
  ];

  return (
    <section className="space-y-6">
      <header className="space-y-2">
        <PageEyebrow>TREINO EM ANDAMENTO</PageEyebrow>
        <h1 className="flex items-center gap-3 text-3xl font-bold text-white">
          <Dumbbell className="text-emerald-300" />
          Ficha: {workout.title}
        </h1>
        <p className="text-sm text-slate-400">
          As alterações são confirmadas pelo Firestore. É necessária uma conexão
          com a internet para continuar.
        </p>
        {workout.sourceType === "CUSTOM_SHEET" && workout.sourceId && (
          <Link
            className="inline-flex text-sm font-medium text-emerald-300 underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
            to={`/fichas/${encodeURIComponent(workout.sourceId)}/editar`}
          >
            Consultar ficha
          </Link>
        )}
      </header>

      {error && (
        <p
          role="alert"
          className="rounded-xl border border-rose-400/30 bg-rose-400/10 p-4 text-sm text-rose-200"
        >
          {error}
        </p>
      )}
      <nav
        className="flex flex-wrap gap-2 hidden"
        aria-label="Listas do treino ativo"
      >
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

      <section
        className="space-y-3 rounded-2xl border border-emerald-300/30 p-3 sm:p-4"
        aria-label={`Lista ativa: ${currentList.title}`}
      >
        <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-emerald-300">
          <span
            className="size-2 rounded-full bg-emerald-300"
            aria-hidden="true"
          />
          Em andamento
        </p>
        <WorkoutListComponent
          mode="training"
          list={currentList}
          completedExerciseIds={[...completedExerciseIds]}
          executionOverrides={listProgress?.sessionOverrides ?? {}}
          isSaving={isSaving}
          onExerciseCompletionChange={(exerciseId, completed) =>
            toggleExercise(currentList, exerciseId, completed)
          }
          onExecutionOverrideChange={(exerciseId, values) =>
            saveExerciseOverride(currentList, exerciseId, values)
          }
        />
      </section>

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
          {isSaving ? "Salvando..." : "          Concluir lista"}
        </Button>
      </div>

      <hr className="border-white/10" />

      {remainingLists.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-white">
            Outras listas da ficha
          </h2>
          {remainingLists.map((list) => (
            <WorkoutListComponent
              key={list.id}
              mode="view"
              list={list}
              initiallyExpanded={false}
            />
          ))}
        </section>
      )}
    </section>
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
    list: WorkoutListData,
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
    list: WorkoutListData,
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
      toast.success("Lista concluída", {
        description: `Próxima lista: ${nextList.title}`,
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

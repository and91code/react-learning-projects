import { Copy, Dumbbell, Eye, Pencil, Plus, Trash2 } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "../../components/ui/button";
import { Dialog } from "../../components/ui/dialog";
import { PageEyebrow } from "../../components/ui/page-eyebrow";
import { getFirebaseServices } from "../../config/firebase";
import { exerciseCatalog } from "../../data/exercise-catalog";
import {
  createPersonalExercise,
  deletePersonalExercise,
  listPersonalExercises,
  type PersonalExercise,
} from "../../repositories/personal-exercise.repository";
import type { Exercise } from "../../schemas/fitness.schemas";
import { useAuthStore } from "../../stores/useAuthStore";

type CatalogTab = "personal" | "ready";

export function ExerciseCatalogView() {
  const {
    activeTab,
    setActiveTab,
    exercises,
    isLoading,
    error,
    selectedExercise,
    setSelectedExercise,
    exerciseToDelete,
    setExerciseToDelete,
    refresh,
    copyExercise,
    confirmDelete,
    actionMessage,
    actionError,
  } = useExerciseCatalogPage();

  const entries: Exercise[] =
    activeTab === "personal" ? exercises : exerciseCatalog;
  const hasPersonalLoadError = activeTab === "personal" && Boolean(error);

  return (
    <section className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <PageEyebrow>CATÁLOGO DE MOVIMENTOS</PageEyebrow>
          <h1 className="mt-2 flex items-center gap-3 text-3xl font-bold text-white">
            <Dumbbell className="text-emerald-300" aria-hidden="true" />
            Exercícios
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-400">
            Consulte o catálogo pronto ou gerencie seus exercícios pessoais.
          </p>
        </div>
        {activeTab === "personal" && (
          <Button asChild icon={<Plus size={16} aria-hidden="true" />}>
            <Link to="/exercicios/novo">Criar exercício</Link>
          </Button>
        )}
      </header>

      <div className="flex gap-2 border-b border-white/10" role="tablist" aria-label="Catálogo de exercícios">
        {([
          ["personal", "Meus exercícios"],
          ["ready", "Exercícios prontos"],
        ] as const).map(([tab, label]) => (
          <button
            key={tab}
            id={`exercise-tab-${tab}`}
            type="button"
            role="tab"
            aria-selected={activeTab === tab}
            aria-controls="exercise-list-panel"
            className={`border-b-2 px-4 py-3 text-sm font-medium ${
              activeTab === tab
                ? "border-emerald-300 text-emerald-200"
                : "border-transparent text-slate-400 hover:text-white"
            }`}
            onClick={() => setActiveTab(tab)}
          >
            {label}
          </button>
        ))}
      </div>

      {actionMessage && <p role="status" className="text-sm text-emerald-300">{actionMessage}</p>}
      {actionError && <p role="alert" className="text-sm text-rose-300">{actionError}</p>}

      <section
        id="exercise-list-panel"
        role="tabpanel"
        aria-labelledby={`exercise-tab-${activeTab}`}
        className="space-y-4"
      >
        {activeTab === "personal" && error && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-400/30 p-4 text-rose-200">
            <p role="alert">{error}</p>
            <Button type="button" variant="secondary" onClick={() => void refresh()}>
              Tentar novamente
            </Button>
          </div>
        )}

        {isLoading && activeTab === "personal" ? (
          <p role="status">Carregando seus exercícios...</p>
        ) : hasPersonalLoadError ? null : entries.length === 0 ? (
          <p className="rounded-xl border border-dashed border-white/15 p-6 text-sm text-slate-400">
            {activeTab === "personal"
              ? "Você ainda não criou exercícios pessoais."
              : "Nenhum exercício pronto está disponível."}
          </p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {entries.map((exercise) => (
              <li key={`${activeTab}-${exercise.id}`} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="font-semibold text-white">{exercise.name}</h2>
                    <p className="mt-1 text-sm text-slate-400">
                      {(exercise.primaryMuscleTag ?? exercise.muscleGroup).replaceAll("_", " ")}
                      {exercise.equipment ? ` · ${exercise.equipment}` : ""}
                    </p>
                    <p className="mt-2 text-xs text-slate-500">
                      {exercise.sets} séries · {exercise.reps} reps ·{" "}
                      {exercise.weightKg} kg
                    </p>
                  </div>
                  <Dumbbell size={18} className="shrink-0 text-emerald-300" aria-hidden="true" />
                </div>
                <div className="mt-4 flex flex-wrap justify-end gap-2 border-t border-white/10 pt-3">
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    icon={<Eye size={14} aria-hidden="true" />}
                    onClick={() => setSelectedExercise(exercise)}
                  >
                    Visualizar
                  </Button>
                  {activeTab === "personal" ? (
                    <>
                      <Button asChild type="button" size="sm" variant="ghost" icon={<Pencil size={14} aria-hidden="true" />}>
                        <Link to={`/exercicios/${encodeURIComponent(exercise.id)}/editar`}>Editar</Link>
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        icon={<Copy size={14} aria-hidden="true" />}
                        disabled={isLoading}
                        onClick={() => void copyExercise(exercise)}
                      >
                        Copiar
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        icon={<Trash2 size={14} aria-hidden="true" />}
                        onClick={() =>
                          setExerciseToDelete(
                            exercises.find((personal) => personal.id === exercise.id) ?? null,
                          )
                        }
                      >
                        Excluir
                      </Button>
                    </>
                  ) : (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      icon={<Copy size={14} aria-hidden="true" />}
                      disabled={isLoading}
                      onClick={() => void copyExercise(exercise)}
                    >
                      Copiar
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Dialog
        open={Boolean(selectedExercise)}
        onClose={() => setSelectedExercise(null)}
        title={selectedExercise?.name ?? "Exercício"}
        icon={<Dumbbell className="text-emerald-300" aria-hidden="true" />}
      >
        {selectedExercise && <ExerciseDetails exercise={selectedExercise} />}
      </Dialog>

      <Dialog
        open={Boolean(exerciseToDelete)}
        onClose={() => setExerciseToDelete(null)}
        title="Excluir exercício"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-300">
            Excluir “{exerciseToDelete?.name}”? Esta ação não pode ser desfeita.
          </p>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setExerciseToDelete(null)}>
              Cancelar
            </Button>
            <Button
              type="button"
              variant="danger"
              disabled={isLoading}
              onClick={() => void confirmDelete()}
            >
              {isLoading ? "Excluindo..." : "Excluir"}
            </Button>
          </div>
        </div>
      </Dialog>
    </section>
  );
}

function ExerciseDetails({ exercise }: { exercise: Exercise }) {
  const rows = [
    ["Grupo muscular", (exercise.primaryMuscleTag ?? exercise.muscleGroup).replaceAll("_", " ")],
    ["Músculos secundários", exercise.secondaryMuscleTags?.join(", ") || "—"],
    ["Dificuldade", exercise.difficulty ?? "—"],
    ["Equipamento", exercise.equipment || "—"],
    ["Mecânica", exercise.mechanicType ?? "—"],
    ["Séries", String(exercise.sets)],
    ["Repetições", exercise.reps],
    ["Carga", `${exercise.weightKg} kg`],
    ["Descanso padrão", `${exercise.defaultRestSeconds ?? 0} segundos`],
    ["Observações", exercise.notes || "—"],
    ["Instruções", exercise.instructions || "—"],
  ];

  return (
    <dl className="grid gap-4 sm:grid-cols-2">
      {rows.map(([label, value]) => (
        <div key={label} className="rounded-xl bg-white/[0.04] p-3">
          <dt className="text-xs text-slate-400">{label}</dt>
          <dd className="mt-1 whitespace-pre-wrap text-sm text-white">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function useExerciseCatalogPage() {
  const user = useAuthStore((state) => state.user);
  const requestId = useRef(0);
  const [activeTab, setActiveTab] = useState<CatalogTab>("personal");
  const [exercises, setExercises] = useState<PersonalExercise[]>([]);
  const [isLoading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedExercise, setSelectedExercise] = useState<Exercise | null>(null);
  const [exerciseToDelete, setExerciseToDelete] = useState<PersonalExercise | null>(null);
  const [actionMessage, setActionMessage] = useState("");
  const [actionError, setActionError] = useState("");

  const refresh = useCallback(async () => {
    const request = ++requestId.current;
    if (!user) {
      setError("Sua sessão não está disponível. Entre novamente para carregar os exercícios.");
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const loaded = await listPersonalExercises(getFirebaseServices().db, user.uid);
      if (request === requestId.current) setExercises(loaded);
    } catch (reason) {
      if (request === requestId.current) {
        setError(reason instanceof Error ? reason.message : "Não foi possível carregar os exercícios.");
      }
    } finally {
      if (request === requestId.current) setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void refresh();
    return () => {
      requestId.current += 1;
    };
  }, [refresh]);

  const copyExercise = useCallback(async (exercise: Exercise) => {
    if (!user) {
      setActionError("Sua sessão não está disponível. Entre novamente para copiar exercícios.");
      return;
    }
    setActionError("");
    setActionMessage("");
    setLoading(true);
    try {
      const {
        id: sourceId,
        ...exerciseFields
      } = exercise;
      void sourceId;
      const fields = {
        ...exerciseFields,
        primaryMuscleTag: exercise.primaryMuscleTag ?? exercise.muscleGroup,
        secondaryMuscleTags: exercise.secondaryMuscleTags ?? [],
        equipment: exercise.equipment ?? "",
        defaultRestSeconds: exercise.defaultRestSeconds ?? 0,
        instructions: exercise.instructions ?? "",
      };
      const created = await createPersonalExercise(getFirebaseServices().db, user.uid, fields);
      setExercises((current) => [...current, created]);
      setActionMessage(`“${created.name}” foi copiado para Meus exercícios.`);
      setActiveTab("personal");
      setSelectedExercise(null);
    } catch (reason) {
      setActionError(reason instanceof Error ? reason.message : "Não foi possível copiar o exercício.");
    } finally {
      setLoading(false);
    }
  }, [user]);

  const confirmDelete = useCallback(async () => {
    if (!user || !exerciseToDelete) return;
    setActionError("");
    setActionMessage("");
    setLoading(true);
    try {
      await deletePersonalExercise(getFirebaseServices().db, user.uid, exerciseToDelete.id);
      setExercises((current) => current.filter((exercise) => exercise.id !== exerciseToDelete.id));
      setExerciseToDelete(null);
      setActionMessage(`“${exerciseToDelete.name}” foi excluído.`);
    } catch (reason) {
      setActionError(reason instanceof Error ? reason.message : "Não foi possível excluir o exercício.");
    } finally {
      setLoading(false);
    }
  }, [exerciseToDelete, user]);

  useEffect(() => {
    if (actionMessage) {
      const timeout = window.setTimeout(() => setActionMessage(""), 5000);
      return () => window.clearTimeout(timeout);
    }
  }, [actionMessage]);

  return {
    activeTab,
    setActiveTab,
    exercises,
    isLoading,
    error,
    selectedExercise,
    setSelectedExercise,
    exerciseToDelete,
    setExerciseToDelete,
    refresh,
    copyExercise,
    confirmDelete,
    actionMessage,
    actionError,
  };
}

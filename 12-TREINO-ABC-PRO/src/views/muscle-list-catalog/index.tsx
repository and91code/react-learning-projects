import { zodResolver } from "@hookform/resolvers/zod";
import { Check, Dumbbell, Eye, ListChecks, Plus, Search, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "../../components/ui/button";
import { Dialog } from "../../components/ui/dialog";
import { getFirebaseServices } from "../../config/firebase";
import { listMuscleLists } from "../../repositories/catalog.repository";
import { createWorkoutSheet } from "../../repositories/workout-sheet.repository";
import {
  DifficultyEnum,
  MuscleGroupEnum,
  type MuscleListCatalog,
} from "../../schemas/fitness.schemas";
import { useAuthStore } from "../../stores/useAuthStore";

const SelectionSchema = z.object({
  title: z.string().trim().min(3, "O nome da ficha deve ter ao menos 3 caracteres."),
});
const GroupFilterSchema = z.union([
  z.literal("ALL"),
  MuscleGroupEnum,
]);
const LevelFilterSchema = z.union([
  z.literal("ALL"),
  DifficultyEnum,
]);
type SelectionInput = z.input<typeof SelectionSchema>;
type GroupFilter = z.infer<typeof GroupFilterSchema>;
type LevelFilter = z.infer<typeof LevelFilterSchema>;

export function MuscleListCatalogView() {
  const {
    muscleLists,
    isLoading,
    error,
    selectedIds,
    toggleSelection,
    isSaving,
    saveError,
    saveSelectedLists,
    registerTitle,
    titleError,
    discardSelection,
  } = useMuscleListCatalogPage();
  const [isSelecting, setSelecting] = useState(false);
  const [isNaming, setNaming] = useState(false);
  const [previewingList, setPreviewingList] = useState<MuscleListCatalog | null>(null);
  const [search, setSearch] = useState("");
  const [group, setGroup] = useState<GroupFilter>("ALL");
  const [level, setLevel] = useState<LevelFilter>("ALL");
  const filteredLists = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase("pt-BR");
    return muscleLists.filter((list) => {
      const matchesGroup = group === "ALL" || list.muscleGroup === group;
      const matchesLevel = level === "ALL" || list.level === level;
      const searchableText = [
        list.title,
        list.description,
        list.muscleGroup,
        ...list.muscleTags,
      ]
        .join(" ")
        .toLocaleLowerCase("pt-BR");
      return (
        matchesGroup &&
        matchesLevel &&
        searchableText.includes(normalizedSearch)
      );
    });
  }, [group, level, muscleLists, search]);

  if (isLoading) {
    return <p role="status">Carregando listas musculares...</p>;
  }

  return (
    <section className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-[0.2em] text-emerald-300">
            CATÁLOGO APROVADO
          </p>
          <h1 className="mt-2 flex items-center gap-3 text-3xl font-bold text-white">
            <Dumbbell className="text-emerald-300" />
            Listas musculares
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-400">
            Escolha até cinco listas para criar uma ficha personalizada.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {isSelecting && (
            <span className="text-sm text-slate-400">{selectedIds.length}/5</span>
          )}
          <Button
            type="button"
            variant={isSelecting ? "secondary" : "default"}
            size="icon"
            className="[&>span]:!hidden"
            icon={isSelecting ? <X size={16} /> : <ListChecks size={16} />}
            aria-label={isSelecting ? "Cancelar seleção de listas" : "Selecionar listas"}
            title={isSelecting ? "Cancelar seleção de listas" : "Selecionar listas"}
            aria-pressed={isSelecting}
            onClick={() => {
              if (isSelecting) {
                discardSelection();
                setNaming(false);
                setSelecting(false);
              } else {
                setSelecting(true);
              }
            }}
          >
            {isSelecting ? "Cancelar seleção" : "Selecionar listas"}
          </Button>
          {isSelecting && (
            <Button
              type="button"
              icon={<Check size={15} />}
              disabled={selectedIds.length === 0}
              onClick={() => setNaming(true)}
            >
              Definir
            </Button>
          )}
        </div>
      </header>

      <div className="flex flex-wrap items-end justify-end gap-3">
        <label className="w-full max-w-[224px] space-y-2 text-sm text-slate-300">
          <span>Grupo muscular</span>
          <select
            value={group}
            onChange={(event) =>
              setGroup(GroupFilterSchema.parse(event.currentTarget.value))
            }
            className="w-full rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-white"
          >
            <option value="ALL">Todos os grupos</option>
            {MuscleGroupEnum.options.map((muscleGroup) => (
              <option key={muscleGroup} value={muscleGroup}>
                {muscleGroup.replaceAll("_", " ")}
              </option>
            ))}
          </select>
        </label>
        <label className="w-full max-w-[224px] space-y-2 text-sm text-slate-300">
          <span>Nível</span>
          <select
            value={level}
            onChange={(event) =>
              setLevel(LevelFilterSchema.parse(event.currentTarget.value))
            }
            className="w-full rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-white"
          >
            <option value="ALL">Todos os níveis</option>
            <option value="BAIXO">Baixo</option>
            <option value="MEDIO">Médio</option>
            <option value="ALTO">Alto</option>
          </select>
        </label>
        <label className="w-full max-w-[224px] space-y-2 text-sm text-slate-300">
          <span>Buscar listas</span>
          <span className="relative block">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" aria-hidden="true" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.currentTarget.value)}
              placeholder="Nome ou descrição"
              className="w-full rounded-lg border border-white/10 bg-slate-950 py-2 pl-9 pr-3 text-white"
            />
          </span>
        </label>
      </div>

      {error && (
        <p role="alert" className="rounded-xl border border-rose-400/30 p-4 text-rose-200">
          {error}
        </p>
      )}

      {filteredLists.length === 0 ? (
          <p className="rounded-xl border border-dashed border-white/15 p-6 text-sm text-slate-400">
            Nenhuma lista corresponde aos filtros.
          </p>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {filteredLists.map((list) => (
              <MuscleListCard
                key={list.id}
                list={list}
                isSelecting={isSelecting}
                isSelected={selectedIds.includes(list.id)}
                isDisabled={
                  (!selectedIds.includes(list.id) && selectedIds.length >= 5)
                }
                onToggle={() => toggleSelection(list.id)}
                onPreview={setPreviewingList}
              />
            ))}
          </div>
        )}

      <Dialog
        open={Boolean(previewingList)}
        onClose={() => setPreviewingList(null)}
        title={`Prévia dos exercícios: ${previewingList?.title ?? ""}`}
        icon={<Eye className="text-emerald-300" />}
      >
        {previewingList && (
          <div className="space-y-4">
            <p className="text-sm text-slate-400">{previewingList.description}</p>
            <ul className="space-y-2">
              {previewingList.exercises.map((exercise) => (
                <li key={exercise.id} className="rounded-xl border border-white/10 p-3 text-sm text-slate-200">
                  <span className="font-medium text-white">{exercise.name}</span>
                  <span className="ml-2 text-slate-400">{exercise.sets} séries · {exercise.reps}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </Dialog>

      {isNaming && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" role="dialog" aria-modal="true" aria-labelledby="create-sheet-title">
          <form className="w-full max-w-lg space-y-4 rounded-2xl border border-white/10 bg-slate-900 p-5" onSubmit={(event) => void saveSelectedLists(event)}>
            <h2 id="create-sheet-title" className="flex items-center gap-2 text-xl font-semibold text-white"><Dumbbell className="text-emerald-300" /> Nome da nova ficha</h2>
            <p className="text-sm text-slate-400">{selectedIds.length} listas selecionadas</p>
            <label className="block space-y-2 text-sm text-slate-200">
              <span>Nome</span>
              <input autoFocus className="w-full rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-white" placeholder="Ex.: Minha divisão semanal" {...registerTitle} />
              {titleError && <span role="alert" className="block text-rose-300">{titleError}</span>}
            </label>
            {saveError && <p role="alert" className="text-sm text-rose-300">{saveError}</p>}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="secondary" icon={<X size={15} />} onClick={() => { setNaming(false); setSelecting(false); discardSelection(); }}>Cancelar</Button>
              <Button type="submit" icon={<Plus size={15} />} disabled={isSaving}>{isSaving ? "Salvando..." : "Criar ficha"}</Button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}

function MuscleListCard({
  list,
  isSelecting,
  isSelected,
  isDisabled,
  onToggle,
  onPreview,
}: {
  list: MuscleListCatalog;
  isSelecting: boolean;
  isSelected: boolean;
  isDisabled: boolean;
  onToggle: () => void;
  onPreview: (list: MuscleListCatalog) => void;
}) {
  return (
    <article
      className={`rounded-2xl border bg-white/[0.03] p-5 ${
        isSelected ? "border-emerald-300/60" : "border-white/10"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-emerald-300">
            {list.muscleGroup.replaceAll("_", " ")} · Nível{" "}
            {list.level.toLocaleLowerCase("pt-BR")}
          </p>
          <h2 className="mt-2 flex items-center gap-2 text-lg font-semibold text-white"><Dumbbell size={17} className="text-emerald-300" />{list.title}</h2>
        </div>
        {isSelecting && (
          <Button
            type="button"
            size="icon"
            className="[&>span]:!hidden"
            variant={isSelected ? "secondary" : "default"}
            icon={isSelected ? <Check size={15} /> : <Plus size={15} />}
            disabled={isDisabled}
            aria-label={isSelected ? `Remover ${list.title}` : `Selecionar ${list.title}`}
            title={isSelected ? "Remover da seleção" : "Selecionar lista"}
            aria-pressed={isSelected}
            onClick={onToggle}
          >
            {isSelected ? "Remover" : "Selecionar"}
          </Button>
        )}
      </div>
      <p className="mt-3 text-sm text-slate-400">{list.description}</p>
      <div className="mt-4 flex justify-end border-t border-white/10 pt-3">
        <Button type="button" variant="secondary" size="sm" icon={<Eye size={14} />} onClick={() => onPreview(list)}>
          Prévia dos exercícios
        </Button>
      </div>
    </article>
  );
}

function useMuscleListCatalogPage() {
  const user = useAuthStore((state) => state.user);
  const navigate = useNavigate();
  const [muscleLists, setMuscleLists] = useState<MuscleListCatalog[]>([]);
  const [isLoading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isSaving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const savingRef = useRef(false);
  const loadRequestId = useRef(0);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<SelectionInput>({
    resolver: zodResolver(SelectionSchema),
    defaultValues: { title: "" },
  });

  useEffect(() => {
    const requestId = ++loadRequestId.current;
    if (!user) {
      setError("Sua sessão expirou. Entre novamente para carregar as listas.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");
    void (async () => {
      try {
        const catalog = await listMuscleLists(getFirebaseServices().db);
        if (requestId === loadRequestId.current) setMuscleLists(catalog);
      } catch (reason) {
        if (requestId === loadRequestId.current) {
          setError(
            reason instanceof Error
              ? reason.message
              : "Não foi possível carregar as listas musculares.",
          );
        }
      } finally {
        if (requestId === loadRequestId.current) setLoading(false);
      }
    })();

    return () => {
      loadRequestId.current += 1;
    };
  }, [user]);

  const toggleSelection = useCallback((listId: string) => {
    setSelectedIds((current) => {
      if (current.includes(listId)) {
        return current.filter((id) => id !== listId);
      }
      if (current.length >= 5) return current;
      return [...current, listId];
    });
  }, []);
  const discardSelection = useCallback(() => {
    setSelectedIds([]);
    reset({ title: "" });
    setSaveError("");
  }, [reset]);

  const saveSelectedLists = handleSubmit(async ({ title }) => {
    if (savingRef.current) return;
    if (!user) {
      setSaveError("Sua sessão expirou. Entre novamente para criar a ficha.");
      return;
    }
    if (selectedIds.length === 0) {
      setSaveError("Selecione ao menos uma lista muscular.");
      return;
    }

    savingRef.current = true;
    setSaving(true);
    setSaveError("");
    try {
      const selectedLists = selectedIds.map((id) => {
        const selected = muscleLists.find((list) => list.id === id);
        if (!selected) {
          throw new Error("Uma das listas selecionadas não está disponível.");
        }
        return {
          id: selected.id,
          title: selected.title,
          muscleTags: selected.muscleTags,
          exercises: selected.exercises,
        };
      });
      const now = new Date().toISOString();
      await createWorkoutSheet(getFirebaseServices().db, {
        userId: user.uid,
        title,
        lists: selectedLists,
        createdAt: now,
        updatedAt: now,
      });
      toast.success("Ficha criada", {
        description: `${selectedLists.length} listas musculares foram adicionadas.`,
      });
      reset({ title: "" });
      setSelectedIds([]);
      setSaveError("");
      navigate("/fichas");
    } catch (reason) {
      setSaveError(
        reason instanceof Error
          ? reason.message
          : "Não foi possível criar a ficha.",
      );
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  });

  return {
    muscleLists,
    isLoading,
    error,
    selectedIds,
    toggleSelection,
    discardSelection,
    isSaving,
    saveError,
    saveSelectedLists,
    registerTitle: register("title"),
    titleError: errors.title?.message,
  };
}

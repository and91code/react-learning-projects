import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Dumbbell, Eye, ListFilter, Search } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { z } from "zod";
import { Button } from "../../components/ui/button";
import { Dialog } from "../../components/ui/dialog";
import { getFirebaseServices } from "../../config/firebase";
import { listPresetSheets } from "../../repositories/catalog.repository";
import { getActiveWorkout } from "../../repositories/active-workout.repository";
import {
  DifficultyEnum,
  MuscleGroupEnum,
  type PresetSheet,
} from "../../schemas/fitness.schemas";
import { activatePresetSheet } from "../../services/workout.service";
import { useAuthStore } from "../../stores/useAuthStore";

const LevelFilterSchema = z.union([z.literal("ALL"), DifficultyEnum]);
type LevelFilter = z.infer<typeof LevelFilterSchema>;

export function PresetCatalogView() {
  const { presets, isLoading, error, activatingPresetId, activatePreset } =
    usePresetCatalogPage();
  const [search, setSearch] = useState("");
  const [level, setLevel] = useState<LevelFilter>("ALL");
  const [selectedGroups, setSelectedGroups] = useState<(typeof MuscleGroupEnum.options)[number][]>([]);
  const [viewingPreset, setViewingPreset] = useState<PresetSheet | null>(null);
  const [previewingLists, setPreviewingLists] = useState<PresetSheet | null>(null);
  const filteredPresets = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase("pt-BR");
    return presets.filter((preset) => {
      const matchesLevel = level === "ALL" || preset.level === level;
      const matchesGroups =
        selectedGroups.length === 0 ||
        selectedGroups.some((group) => preset.muscleTags.includes(group));
      const searchText = [
        preset.title,
        preset.description,
        ...preset.muscleTags,
      ]
        .join(" ")
        .toLocaleLowerCase("pt-BR");
      return matchesLevel && matchesGroups && searchText.includes(normalizedSearch);
    });
  }, [level, presets, search, selectedGroups]);

  if (isLoading) {
    return <p role="status">Carregando fichas prontas...</p>;
  }

  return (
    <section className="space-y-6">
      <header>
        <p className="text-xs font-semibold tracking-[0.2em] text-emerald-300">
          CATÁLOGO APROVADO
        </p>
        <h1 className="mt-2 flex items-center gap-3 text-3xl font-bold text-white"><Dumbbell className="text-emerald-300" />Fichas prontas</h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-400">
          Explore fichas por nível e grupos musculares. A ficha selecionada é
          copiada para seu treino ativo.
        </p>
        <Link
          className="mt-3 inline-block text-sm font-medium text-emerald-300 underline underline-offset-4"
          to="/listas-musculares"
        >
          Criar ficha com listas musculares
        </Link>
      </header>

      <div className="flex flex-wrap items-end justify-end gap-3">
        <label className="w-full max-w-[224px] space-y-2 text-sm text-slate-300">
          <span>Grupos musculares</span>
          <details className="relative">
            <summary className="cursor-pointer rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-white">
              {selectedGroups.length ? `${selectedGroups.length} selecionados` : "Todos os grupos"}
            </summary>
            <div className="absolute right-0 z-10 mt-1 max-h-60 w-56 overflow-y-auto rounded-lg border border-white/10 bg-slate-900 p-3 shadow-xl">
              {MuscleGroupEnum.options.map((group) => (
                <label key={group} className="flex items-center gap-2 py-1 text-xs text-slate-300">
                  <input
                    type="checkbox"
                    checked={selectedGroups.includes(group)}
                    onChange={() => setSelectedGroups((current) =>
                      current.includes(group)
                        ? current.filter((item) => item !== group)
                        : [...current, group],
                    )}
                  />
                  {group.replaceAll("_", " ")}
                </label>
              ))}
            </div>
          </details>
        </label>
        <label className="w-full max-w-[224px] space-y-2 text-sm text-slate-300">
          <span>Filtrar por nível</span>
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
          <span>Buscar fichas</span>
          <span className="relative block">
            <Search size={16} aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input type="search" value={search} onChange={(event) => setSearch(event.currentTarget.value)} placeholder="Nome ou grupo muscular" className="w-full rounded-lg border border-white/10 bg-slate-950 py-2 pl-9 pr-3 text-white" />
          </span>
        </label>
      </div>

      {error && (
        <p role="alert" className="rounded-xl border border-rose-400/30 p-4 text-rose-200">
          {error}
        </p>
      )}

      {filteredPresets.length === 0 ? (
        <p className="rounded-xl border border-dashed border-white/15 p-6 text-sm text-slate-400">
          Nenhuma ficha corresponde aos filtros.
        </p>
      ) : (
        <div className="grid gap-4 lg:grid-cols-4">
          {filteredPresets.map((preset) => (
            <PresetDetails
              key={preset.id}
              preset={preset}
              isActivating={activatingPresetId === preset.id}
              onActivate={() => void activatePreset(preset)}
              onView={() => setViewingPreset(preset)}
              onPreview={() => setPreviewingLists(preset)}
            />
          ))}
        </div>
      )}
      <Dialog
        open={Boolean(viewingPreset)}
        onClose={() => setViewingPreset(null)}
        title={viewingPreset?.title ?? "Ficha pronta"}
        icon={<Dumbbell className="text-emerald-300" />}
      >
        {viewingPreset && (
          <PresetContent preset={viewingPreset} />
        )}
      </Dialog>
      <Dialog
        open={Boolean(previewingLists)}
        onClose={() => setPreviewingLists(null)}
        title={`Prévia das listas: ${previewingLists?.title ?? ""}`}
        icon={<ListFilter className="text-emerald-300" />}
      >
        {previewingLists && (
          <div className="space-y-4">
            {previewingLists.lists.map((list) => (
              <section key={list.id} className="rounded-xl border border-white/10 p-4">
                <h3 className="flex items-center gap-2 font-semibold text-white"><Dumbbell size={16} className="text-emerald-300" />{list.title}</h3>
                <ul className="mt-2 space-y-1 text-sm text-slate-300">
                  {list.exercises.map((exercise) => <li key={exercise.id}>{exercise.name} · {exercise.sets} séries · {exercise.reps}</li>)}
                </ul>
              </section>
            ))}
          </div>
        )}
      </Dialog>
    </section>
  );
}

function PresetDetails({
  preset,
  isActivating,
  onActivate,
  onView,
  onPreview,
}: {
  preset: PresetSheet;
  isActivating: boolean;
  onActivate: () => void;
  onView: () => void;
  onPreview: () => void;
}) {
  return (
    <article className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-emerald-300">
            Nível {preset.level.toLocaleLowerCase("pt-BR")}
          </p>
          <h2 className="mt-2 flex items-center gap-2 text-xl font-semibold text-white">
            <Dumbbell size={18} className="shrink-0 text-emerald-300" />
            {preset.title}
          </h2>
        </div>
      </div>
      {preset.description && (
        <p className="mt-3 text-sm text-slate-400">{preset.description}</p>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        {preset.muscleTags.map((tag) => (
          <span
            key={tag}
            className="rounded-full bg-white/[0.06] px-2.5 py-1 text-xs text-slate-300"
          >
            {tag.replaceAll("_", " ")}
          </span>
        ))}
      </div>
      <footer className="mt-auto flex justify-end gap-2 pt-5">
        <Button
          type="button"
          size="sm"
          className="[&>span]:!hidden"
          disabled={isActivating}
          icon={<Check size={15} />}
          aria-label={isActivating ? "Ativando ficha" : "Iniciar ficha"}
          title={isActivating ? "Ativando ficha" : "Iniciar ficha"}
          onClick={onActivate}
        >
          {isActivating ? "Ativando..." : "Iniciar ficha"}
        </Button>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          className="[&>span]:!hidden"
          icon={<Eye size={14} />}
          aria-label="Visualizar ficha"
          title="Visualizar ficha"
          onClick={onView}
        >
          Visualizar ficha
        </Button>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          className="[&>span]:!hidden"
          icon={<ListFilter size={14} />}
          aria-label="Prévia das listas"
          title="Prévia das listas"
          onClick={onPreview}
        >
          Prévia das listas
        </Button>
      </footer>
    </article>
  );
}

function PresetContent({ preset }: { preset: PresetSheet }) {
  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-300">{preset.description}</p>
      <div className="flex flex-wrap gap-2">
        {preset.muscleTags.map((tag) => <span key={tag} className="rounded-full bg-white/[0.06] px-3 py-1 text-xs text-slate-300">{tag.replaceAll("_", " ")}</span>)}
      </div>
      {preset.lists.map((list) => (
        <section key={list.id} className="rounded-xl border border-white/10 p-4">
          <h3 className="flex items-center gap-2 font-semibold text-white"><Dumbbell size={16} className="text-emerald-300" />{list.title}</h3>
          <ul className="mt-2 space-y-1 text-sm text-slate-300">
            {list.exercises.map((exercise) => <li key={exercise.id}>{exercise.name} · {exercise.sets} séries · {exercise.reps}</li>)}
          </ul>
        </section>
      ))}
    </div>
  );
}

function usePresetCatalogPage() {
  const user = useAuthStore((state) => state.user);
  const navigate = useNavigate();
  const [presets, setPresets] = useState<PresetSheet[]>([]);
  const [isLoading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activatingPresetId, setActivatingPresetId] = useState("");
  const loadRequestId = useRef(0);

  useEffect(() => {
    const requestId = ++loadRequestId.current;
    if (!user) {
      setError("Sua sessão expirou. Entre novamente para carregar as fichas.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");
    void (async () => {
      try {
        const catalog = await listPresetSheets(getFirebaseServices().db);
        if (requestId === loadRequestId.current) setPresets(catalog);
      } catch (reason) {
        if (requestId === loadRequestId.current) {
          setError(
            reason instanceof Error
              ? reason.message
              : "Não foi possível carregar as fichas prontas.",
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

  const activatePreset = async (preset: PresetSheet) => {
    if (!user || activatingPresetId) return;
    setError("");
    setActivatingPresetId(preset.id);
    try {
      const { db } = getFirebaseServices();
      const currentWorkout = await getActiveWorkout(db, user.uid);
      if (
        currentWorkout &&
        !window.confirm(
          `Substituir "${currentWorkout.title}" por "${preset.title}"? O progresso atual será descartado.`,
        )
      ) {
        return;
      }

      await activatePresetSheet(db, user.uid, preset);
      navigate("/treino-ativo");
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Não foi possível ativar a ficha pronta.",
      );
    } finally {
      setActivatingPresetId("");
    }
  };

  return { presets, isLoading, error, activatingPresetId, activatePreset };
}

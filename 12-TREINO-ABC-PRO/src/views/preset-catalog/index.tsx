import { useEffect, useMemo, useRef, useState } from "react";
import { Dumbbell, Eye } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "../../components/ui/button";
import { Dialog } from "../../components/ui/dialog";
import { PageEyebrow } from "../../components/ui/page-eyebrow";
import {
  CatalogCard,
  CatalogTable,
  CatalogViewControls,
  type CatalogTableRow,
  type CatalogViewMode,
} from "../../components/catalog-presentation";
import { WorkoutList } from "../../components/workout-list";
import { getFirebaseServices } from "../../config/firebase";
import { listPresetSheets } from "../../repositories/catalog.repository";
import { getActiveWorkout } from "../../repositories/active-workout.repository";
import {
  type PresetSheet,
} from "../../schemas/fitness.schemas";
import { activatePresetSheet } from "../../services/workout.service";
import { useAuthStore } from "../../stores/useAuthStore";
import { levelLabel } from "../../utils/catalog";
import { useCatalogFilters } from "../../hooks/use-catalog-filters";

export function PresetCatalogView() {
  const { presets, isLoading, error, activatingPresetId, activatePreset } =
    usePresetCatalogPage();
  const {
    filters: { search, level, selectedGroups },
    toggleGroup,
    setLevel,
    setSearch,
    clearGroups,
    storageError,
  } = useCatalogFilters("treino-abc-pro:catalog-filters:preset-sheets");
  const [view, setView] = useState<CatalogViewMode>("cards");
  const [viewingPreset, setViewingPreset] = useState<PresetSheet | null>(null);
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
        ...preset.lists.map((list) => list.title),
        ...preset.lists.flatMap((list) =>
          list.exercises.map((exercise) => exercise.name),
        ),
      ]
        .join(" ")
        .toLocaleLowerCase("pt-BR");
      return matchesLevel && matchesGroups && searchText.includes(normalizedSearch);
    });
  }, [level, presets, search, selectedGroups]);

  const tableRows: CatalogTableRow[] = filteredPresets.map((preset) => ({
    id: preset.id,
    name: preset.title,
    tags: preset.muscleTags,
    exerciseCount: preset.lists.reduce(
      (count, list) => count + list.exercises.length,
      0,
    ),
    level: preset.level,
    actions: (
      <Button
        type="button"
        size="sm"
        variant="secondary"
        aria-label={`Visualizar ${preset.title}`}
        onClick={() => setViewingPreset(preset)}
      >
        Visualizar
      </Button>
    ),
  }));

  if (isLoading) {
    return <p role="status">Carregando fichas prontas...</p>;
  }

  return (
    <section className="space-y-6">
      <header>
        <PageEyebrow>CATÁLOGO APROVADO</PageEyebrow>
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

      <CatalogViewControls
        selectedGroups={selectedGroups}
        onToggleGroup={toggleGroup}
        onClearGroups={clearGroups}
        level={level}
        onLevelChange={setLevel}
        search={search}
        onSearchChange={setSearch}
        searchLabel="Buscar fichas"
        searchPlaceholder="Nome, descrição ou grupo"
        view={view}
        onViewChange={setView}
        storageError={storageError}
      />

      {error && (
        <p role="alert" className="rounded-xl border border-rose-400/30 p-4 text-rose-200">
          {error}
        </p>
      )}

      {filteredPresets.length === 0 ? (
        <p className="rounded-xl border border-dashed border-white/15 p-6 text-sm text-slate-400">
          Nenhuma ficha corresponde aos filtros.
        </p>
      ) : view === "table" ? (
        <CatalogTable rows={tableRows} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {filteredPresets.map((preset) => (
            <PresetDetails
              key={preset.id}
              preset={preset}
              onView={() => setViewingPreset(preset)}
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
          <PresetContent
            preset={viewingPreset}
            isActivating={activatingPresetId === viewingPreset.id}
            onActivate={() => void activatePreset(viewingPreset)}
          />
        )}
      </Dialog>
    </section>
  );
}

function PresetDetails({
  preset,
  onView,
}: {
  preset: PresetSheet;
  onView: () => void;
}) {
  return (
    <CatalogCard
      eyebrow={`Nível ${levelLabel(preset.level)}`}
      icon={<Dumbbell size={18} className="shrink-0 text-emerald-300" />}
      title={preset.title}
      details={
        <>
          {preset.description && <p>{preset.description}</p>}
          <p>
            {preset.lists.reduce(
              (count, list) => count + list.exercises.length,
              0,
            )}{" "}
            exercícios
          </p>
        </>
      }
      actions={
        <Button
          type="button"
          variant="secondary"
          size="sm"
          icon={<Eye size={14} />}
          aria-label={`Visualizar ${preset.title}`}
          title="Visualizar"
          onClick={onView}
        >
          Visualizar
        </Button>
      }
    />
  );
}

function PresetContent({
  preset,
  isActivating,
  onActivate,
}: {
  preset: PresetSheet;
  isActivating: boolean;
  onActivate: () => void;
}) {
  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-300">{preset.description}</p>
      <div className="flex flex-wrap gap-2">
        {preset.muscleTags.map((tag) => <span key={tag} className="rounded-full bg-white/[0.06] px-3 py-1 text-xs text-slate-300">{tag.replaceAll("_", " ")}</span>)}
      </div>
      {preset.lists.map((list) => (
        <WorkoutList key={list.id} mode="view" list={list} />
      ))}
      <div className="flex justify-end border-t border-white/10 pt-4">
        <Button
          type="button"
          disabled={isActivating}
          icon={<Dumbbell size={15} />}
          aria-label={isActivating ? "Ativando ficha" : "Usar ficha"}
          onClick={onActivate}
        >
          {isActivating ? "Ativando..." : "Usar ficha"}
        </Button>
      </div>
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

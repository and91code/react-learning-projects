import { useEffect, useState } from "react";
import { z } from "zod";
import {
  DifficultyEnum,
  MuscleGroupEnum,
  type MuscleGroup,
} from "../schemas/fitness.schemas";
import type { CatalogLevelFilter } from "../components/catalog-presentation";

const CatalogFilterStateSchema = z.object({
  selectedGroups: z.array(MuscleGroupEnum),
  level: z.union([z.literal("ALL"), DifficultyEnum]),
  search: z.string(),
});

type CatalogFilterState = z.infer<typeof CatalogFilterStateSchema>;

const defaultFilters: CatalogFilterState = {
  selectedGroups: [],
  level: "ALL",
  search: "",
};

function readCatalogFilters(storageKey: string) {
  try {
    const stored = window.sessionStorage.getItem(storageKey);
    if (!stored) return { filters: defaultFilters, error: "" };

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(stored);
    } catch {
      return {
        filters: defaultFilters,
        error: "Os filtros salvos estão inválidos e foram redefinidos.",
      };
    }

    const parsedFilters = CatalogFilterStateSchema.safeParse(parsedJson);
    if (!parsedFilters.success) {
      return {
        filters: defaultFilters,
        error: "Os filtros salvos estão inválidos e foram redefinidos.",
      };
    }

    return { filters: parsedFilters.data, error: "" };
  } catch (reason) {
    return {
      filters: defaultFilters,
      error:
        reason instanceof Error
          ? reason.message
          : "Não foi possível carregar os filtros salvos.",
    };
  }
}

export function useCatalogFilters(storageKey: string) {
  const [initialState] = useState(() => readCatalogFilters(storageKey));
  const [filters, setFilters] = useState(initialState.filters);
  const [storageError, setStorageError] = useState(initialState.error);

  useEffect(() => {
    try {
      window.sessionStorage.setItem(storageKey, JSON.stringify(filters));
      setStorageError("");
    } catch (reason) {
      setStorageError(
        reason instanceof Error
          ? reason.message
          : "Não foi possível salvar os filtros.",
      );
    }
  }, [filters, storageKey]);

  const toggleGroup = (group: MuscleGroup) => {
    setFilters((current) => ({
      ...current,
      selectedGroups: current.selectedGroups.includes(group)
        ? current.selectedGroups.filter((item) => item !== group)
        : [...current.selectedGroups, group],
    }));
  };
  const setLevel = (level: CatalogLevelFilter) => {
    setFilters((current) => ({ ...current, level }));
  };
  const setSearch = (search: string) => {
    setFilters((current) => ({ ...current, search }));
  };
  const clearGroups = () => {
    setFilters((current) => ({ ...current, selectedGroups: [] }));
  };

  return {
    filters,
    toggleGroup,
    setLevel,
    setSearch,
    clearGroups,
    storageError,
  };
}

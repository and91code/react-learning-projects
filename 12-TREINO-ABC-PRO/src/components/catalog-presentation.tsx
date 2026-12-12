import { LayoutGrid, Search, Table2 } from "lucide-react";
import type { ReactNode } from "react";
import {
  DifficultyEnum,
  MuscleGroupEnum,
  type MuscleGroup,
} from "../schemas/fitness.schemas";
import { MultiSelect } from "./ui/multi-select";
import { levelLabel } from "../utils/catalog";
import { z } from "zod";

export type CatalogLevelFilter = "ALL" | (typeof DifficultyEnum.options)[number];
export type CatalogViewMode = "cards" | "table";
const CatalogLevelFilterSchema = z.union([
  z.literal("ALL"),
  DifficultyEnum,
]);

export function CatalogCard({
  eyebrow,
  icon,
  title,
  details,
  actions,
  selected = false,
}: {
  eyebrow: ReactNode;
  icon: ReactNode;
  title: string;
  details: ReactNode;
  actions: ReactNode;
  selected?: boolean;
}) {
  return (
    <article
      className={`flex min-w-0 flex-col rounded-2xl border bg-white/[0.03] p-5 ${
        selected ? "border-emerald-300/60" : "border-white/10"
      }`}
    >
      <p className="text-xs font-semibold text-emerald-300">{eyebrow}</p>
      <h2 className="mt-2 flex items-center gap-2 text-lg font-semibold text-white">
        {icon}
        <span className="min-w-0">{title}</span>
      </h2>
      <div className="mt-3 space-y-1 text-sm text-slate-400">{details}</div>
      <footer className="mt-4 flex justify-end border-t border-white/10 pt-3">
        {actions}
      </footer>
    </article>
  );
}

export function CatalogViewControls({
  selectedGroups,
  onToggleGroup,
  onClearGroups,
  level,
  onLevelChange,
  search,
  onSearchChange,
  searchLabel,
  searchPlaceholder,
  view,
  onViewChange,
  storageError,
}: {
  selectedGroups: MuscleGroup[];
  onToggleGroup: (group: MuscleGroup) => void;
  onClearGroups: () => void;
  level: CatalogLevelFilter;
  onLevelChange: (level: CatalogLevelFilter) => void;
  search: string;
  onSearchChange: (search: string) => void;
  searchLabel: string;
  searchPlaceholder: string;
  view: CatalogViewMode;
  onViewChange: (view: CatalogViewMode) => void;
  storageError?: string;
}) {
  return (
    <div className="grid grid-cols-2 items-end gap-3 lg:flex lg:flex-wrap lg:items-end lg:justify-end">
      <fieldset className="w-full max-w-[224px] space-y-2 text-sm text-slate-300">
        <legend className="mb-2">Grupo muscular</legend>
        <MultiSelect
          ariaLabel="Grupo muscular"
          emptyLabel="Todos os grupos"
          options={MuscleGroupEnum.options.map((group) => ({
            value: group,
            label: group.replaceAll("_", " "),
          }))}
          value={selectedGroups}
          onChange={(groups) => {
            const changedGroup = MuscleGroupEnum.options.find(
              (group) => selectedGroups.includes(group) !== groups.includes(group),
            );
            if (changedGroup) onToggleGroup(changedGroup);
          }}
          onClear={onClearGroups}
        />
      </fieldset>
      <label className="w-full max-w-[224px] space-y-2 text-sm text-slate-300">
        <span>Nível</span>
        <select
          value={level}
          onChange={(event) =>
            onLevelChange(CatalogLevelFilterSchema.parse(event.currentTarget.value))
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
        <span>{searchLabel}</span>
        <span className="relative block">
          <Search
            size={16}
            aria-hidden="true"
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
          />
          <input
            type="search"
            value={search}
            onChange={(event) => onSearchChange(event.currentTarget.value)}
            placeholder={searchPlaceholder}
            className="w-full rounded-lg border border-white/10 bg-slate-950 py-2 pl-9 pr-3 text-white"
          />
        </span>
      </label>
      <button
        type="button"
        aria-label={
          view === "cards"
            ? "Visualização em cards; alternar para tabela"
            : "Visualização em tabela; alternar para cards"
        }
        title={view === "cards" ? "Visualização em cards" : "Visualização em tabela"}
        aria-pressed={view === "cards"}
        onClick={() => onViewChange(view === "cards" ? "table" : "cards")}
        className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-slate-950 text-white hover:bg-white/10"
      >
        {view === "cards" ? (
          <LayoutGrid size={18} aria-hidden="true" />
        ) : (
          <Table2 size={18} aria-hidden="true" />
        )}
      </button>
      {storageError && (
        <p role="alert" className="w-full text-right text-xs text-rose-300">
          Não foi possível memorizar os filtros: {storageError}
        </p>
      )}
    </div>
  );
}

export type CatalogTableRow = {
  id: string;
  name: string;
  tags: MuscleGroup[];
  exerciseCount: number;
  level?: (typeof DifficultyEnum.options)[number];
  actions: ReactNode;
};

export function CatalogTable({ rows }: { rows: CatalogTableRow[] }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-white/10">
      <table className="w-full min-w-[760px] divide-y divide-white/10 text-left text-sm">
        <thead className="bg-white/[0.04] text-xs uppercase text-slate-400">
          <tr>
            <th scope="col" className="px-4 py-3">Nome</th>
            <th scope="col" className="px-4 py-3">Tags</th>
            <th scope="col" className="px-4 py-3">Quantidade de exercícios</th>
            <th scope="col" className="px-4 py-3">Nível</th>
            <th scope="col" className="px-4 py-3">
              <span className="sr-only">Ações</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/10 text-slate-200">
          {rows.map((row) => (
            <tr key={row.id}>
              <th scope="row" className="px-4 py-3 font-medium text-white">
                {row.name}
              </th>
              <td className="px-4 py-3">
                <div className="flex flex-wrap gap-1">
                  {row.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full bg-white/[0.06] px-2 py-1 text-xs"
                    >
                      {tag.replaceAll("_", " ")}
                    </span>
                  ))}
                </div>
              </td>
              <td className="px-4 py-3">{row.exerciseCount}</td>
              <td className="px-4 py-3">
                {row.level ? levelLabel(row.level) : "Pendente"}
              </td>
              <td className="px-4 py-3">{row.actions}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}


import { cn } from "@/utils";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Activity,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Dumbbell,
  Eye,
  Flame,
  Footprints,
  Library,
  Timer,
  X,
} from "lucide-react";
import type { KeyboardEvent, ReactNode } from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { Link } from "react-router-dom";
import { z } from "zod";
import { Button } from "../../components/ui/button";
import { PageEyebrow } from "../../components/ui/page-eyebrow";
import { getFirebaseServices } from "../../config/firebase";
import { listActivityLogsForDate } from "../../repositories/activity.repository";
import type {
  ActivityLog,
  ActivityType,
  DailyCheckin,
  PresetSheet,
} from "../../schemas/fitness.schemas";
import { getLocalDateKey } from "../../services/activity.service";
import {
  calculateHomeMetrics,
  getDaysInMonth,
  loadHomeData,
} from "../../services/home.service";
import { updateWeeklyGoal } from "../../services/profile.service";
import { useAuthStore } from "../../stores/useAuthStore";
import { QuickActivityDialog } from "../quick-activity";

const WeeklyGoalSchema = z.object({
  weeklyGoal: z.number().int().min(1).max(7),
});
type WeeklyGoalInput = z.infer<typeof WeeklyGoalSchema>;

const activityLabels: Record<ActivityType, string> = {
  MUSCULACAO: "Musculação",
  CARDIO: "Cardio",
  AVULSA: "Avulsa",
};

const activityColors: Record<ActivityType, string> = {
  MUSCULACAO: "bg-orange-400",
  CARDIO: "bg-sky-400",
  AVULSA: "bg-emerald-400",
};

const metricLabels: Record<string, string> = {
  durationMinutes: "Duração (min)",
  calories: "Calorias",
  distanceKm: "Distância (km)",
  avgHeartRate: "FC média",
  steps: "Passos",
  completedExercises: "Exercícios concluídos",
  totalExercises: "Exercícios planejados",
  notes: "Observações",
};

function getMonthTitle(date: Date): string {
  return new Intl.DateTimeFormat("pt-BR", {
    month: "long",
    year: "numeric",
  }).format(date);
}

function formatDateKey(dateKey: string): string {
  const [year, month, day] = dateKey.split("-").map(Number);
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "long",
  }).format(new Date(year, month - 1, day));
}

export function HomeView() {
  const {
    activeWorkout,
    checkins,
    presetSheets,
    isLoading,
    error,
    selectedDate,
    selectedDayLogs,
    isLoadingDay,
    selectedDayError,
    loadSelectedDay,
    closeSelectedDay,
  } = useHomePage();
  const profile = useAuthStore((state) => state.profile);
  const user = useAuthStore((state) => state.user);
  const setAuthenticated = useAuthStore((state) => state.setAuthenticated);
  const [displayedMonth, setDisplayedMonth] = useState(
    () => new Date(new Date().getFullYear(), new Date().getMonth(), 1),
  );
  const [isSavingGoal, setIsSavingGoal] = useState(false);
  const [goalError, setGoalError] = useState("");
  const [isActivityOpen, setActivityOpen] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors: goalErrors, isDirty },
  } = useForm<WeeklyGoalInput>({
    resolver: zodResolver(WeeklyGoalSchema),
    defaultValues: { weeklyGoal: profile?.weeklyGoal ?? 4 },
  });

  useEffect(() => {
    reset({ weeklyGoal: profile?.weeklyGoal ?? 4 });
  }, [profile?.weeklyGoal, reset]);

  const metrics = calculateHomeMetrics(checkins, new Date());
  const checkinsByDate = useMemo(
    () => new Map(checkins.map((checkin) => [checkin.dateKey, checkin])),
    [checkins],
  );
  const days = getDaysInMonth(
    displayedMonth.getFullYear(),
    displayedMonth.getMonth(),
  );
  const firstWeekday = new Date(
    displayedMonth.getFullYear(),
    displayedMonth.getMonth(),
    1,
  ).getDay();
  const presetShowcase = presetSheets.slice(0, 4);

  const saveGoal = handleSubmit(async ({ weeklyGoal }) => {
    if (!user) {
      setGoalError("Sua sessão expirou. Entre novamente para alterar a meta.");
      return;
    }

    setGoalError("");
    setIsSavingGoal(true);
    try {
      const updatedProfile = await updateWeeklyGoal(
        getFirebaseServices().db,
        user.uid,
        weeklyGoal,
      );
      setAuthenticated(user, updatedProfile);
    } catch (reason) {
      setGoalError(
        reason instanceof Error
          ? reason.message
          : "Não foi possível atualizar sua meta semanal.",
      );
    } finally {
      setIsSavingGoal(false);
    }
  });

  if (isLoading) {
    return <p role="status">Carregando sua Home...</p>;
  }
  if (error) {
    return (
      <p
        role="alert"
        className="rounded-xl border border-rose-400/30 p-4 text-rose-200"
      >
        {error}
      </p>
    );
  }

  return (
    <section className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <PageEyebrow>VISÃO GERAL</PageEyebrow>
          <h1 className="mt-2 flex items-center gap-3 text-2xl lg:text-3xl font-bold text-white">
            Olá, {profile?.name ?? "atleta"}
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            Acompanhe seus treinos e atividades.
          </p>
        </div>
        <Button
          icon={<Footprints size={16} />}
          onClick={() => setActivityOpen(true)}
        >
          Registrar atividade
        </Button>
      </header>

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
          <div className="flex items-start gap-4">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-emerald-400/10 text-emerald-300">
              <Dumbbell size={21} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold tracking-wide text-emerald-300">
                TREINO ATIVO
              </p>
              {activeWorkout ? (
                <>
                  <h2 className="mt-2 flex items-center gap-2 truncate text-xl font-semibold text-white">
                    <Dumbbell size={17} className="shrink-0 text-emerald-300" />
                    {activeWorkout.title}
                  </h2>
                  <p className="mt-1 text-sm text-slate-400">
                    Próxima lista:{" "}
                    {activeWorkout.lists[activeWorkout.currentListIndex]?.title}
                  </p>
                </>
              ) : (
                <>
                  <h2 className="mt-2 flex items-center gap-2 text-xl font-semibold text-white">
                    <Dumbbell size={17} className="text-emerald-300" />
                    Nenhum treino ativo
                  </h2>
                  <p className="mt-1 text-sm text-slate-400">
                    Escolha uma ficha para iniciar.
                  </p>
                </>
              )}
            </div>
            <Button asChild variant="secondary" icon={<Dumbbell size={15} />}>
              <Link to={activeWorkout ? "/treino-ativo" : "/fichas"}>
                <span className="sr-only sm:not-sr-only">
                  {activeWorkout ? "Continuar" : "Ver fichas"}
                </span>
              </Link>
            </Button>
          </div>
        </section>

        <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
          <div className="flex items-center gap-3">
            <Timer size={20} className="text-emerald-300" />
            <div>
              <h2 className="flex items-center gap-2 font-semibold text-white">
                <Timer size={16} className="text-emerald-300" />
                Meta semanal
              </h2>
              <p className="text-sm text-slate-400">
                {metrics.activeDaysThisWeek} / {profile?.weeklyGoal ?? 4} dias
                ativos nesta semana
              </p>
            </div>
          </div>
          <div
            className="mt-4 h-2 overflow-hidden rounded-full bg-white/10"
            role="progressbar"
            aria-label="Progresso da meta semanal"
            aria-valuemin={0}
            aria-valuemax={profile?.weeklyGoal ?? 4}
            aria-valuenow={metrics.activeDaysThisWeek}
          >
            <div
              className="h-full rounded-full bg-emerald-400"
              style={{
                width: `${Math.min(
                  100,
                  (metrics.activeDaysThisWeek / (profile?.weeklyGoal ?? 4)) *
                    100,
                )}%`,
              }}
            />
          </div>
          <form
            className="mt-4 flex flex-wrap items-end gap-3"
            onSubmit={(event) => void saveGoal(event)}
          >
            <label className="space-y-1 text-xs text-slate-400">
              <span>Meta (dias por semana)</span>
              <input
                type="number"
                min={1}
                max={7}
                step={1}
                className="block w-24 rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-sm text-white"
                {...register("weeklyGoal", { valueAsNumber: true })}
              />
            </label>
            <Button
              type="submit"
              variant="secondary"
              icon={<Check size={15} />}
              disabled={isSavingGoal || !isDirty}
            >
              {isSavingGoal ? "Salvando..." : "Atualizar"}
            </Button>
            {goalErrors.weeklyGoal && (
              <p role="alert" className="w-full text-xs text-rose-300">
                Informe uma meta inteira entre 1 e 7 dias.
              </p>
            )}
            {goalError && (
              <p role="alert" className="w-full text-xs text-rose-300">
                {goalError}
              </p>
            )}
          </form>
        </section>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          title="Dias ativos no mês"
          value={String(metrics.activeDaysThisMonth)}
          detail="Mês até hoje"
          icon={<CalendarDays size={18} />}
        />
        <MetricCard
          title="Presença no mês"
          value={`${metrics.attendancePercent}%`}
          detail="Dias ativos / dias transcorridos"
          icon={<Footprints size={18} />}
        />
        <MetricCard
          title="Média semanal"
          value={metrics.averageActiveDaysPerWeek.toFixed(1)}
          detail="Dias ativos por semana no mês"
          icon={<Timer size={18} />}
        />
        <MetricCard
          title="Sequência atual"
          value={`${metrics.currentStreak} dias`}
          detail="Dias consecutivos com atividade"
          icon={<Flame size={18} />}
        />
      </div>

      <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
        <div
          className={cn(
            "gird gap-2 space-y-2",
            "md:flex md:flex-wrap md:items-center md:justify-between",
          )}
        >
          <div>
            <h2 className="flex items-center gap-2 text-xl font-semibold text-white">
              <CalendarDays className="text-emerald-300" />
              Calendário de atividades
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Selecione um dia para consultar as atividades registradas.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              icon={<ChevronLeft size={17} />}
              aria-label="Mês anterior"
              onClick={() =>
                setDisplayedMonth(
                  (month) =>
                    new Date(month.getFullYear(), month.getMonth() - 1, 1),
                )
              }
            >
              Mês anterior
            </Button>
            <h3 className="min-w-0 text-center font-medium capitalize text-white w-full lg:w-fit">
              {getMonthTitle(displayedMonth)}
            </h3>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              icon={<ChevronRight size={17} />}
              aria-label="Próximo mês"
              onClick={() =>
                setDisplayedMonth(
                  (month) =>
                    new Date(month.getFullYear(), month.getMonth() + 1, 1),
                )
              }
            >
              Próximo mês
            </Button>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-7 gap-1 text-center text-xs text-slate-500">
          {["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"].map((day) => (
            <span key={day} className="py-2">
              {day}
            </span>
          ))}
          {Array.from({ length: firstWeekday }, (_, index) => (
            <span key={`blank-${index}`} aria-hidden="true" />
          ))}
          {days.map((day) => {
            const dateKey = getLocalDateKey(day);
            const checkin = checkinsByDate.get(dateKey);
            return (
              <button
                type="button"
                key={dateKey}
                aria-label={getCalendarDayLabel(day, checkin)}
                aria-pressed={selectedDate === dateKey}
                onClick={() => void loadSelectedDay(dateKey)}
                className={`flex min-h-14 flex-col items-center justify-center rounded-lg border text-sm transition-colors ${
                  selectedDate === dateKey
                    ? "border-emerald-300 bg-emerald-400/20 text-white"
                    : checkin
                      ? "border-white/10 bg-white/[0.06] text-white hover:bg-white/10"
                      : "border-transparent text-slate-400 hover:bg-white/[0.05]"
                }`}
              >
                <span>{day.getDate()}</span>
                {checkin && (
                  <span className="mt-1 flex gap-1" aria-hidden="true">
                    {checkin.activityTypes.map((type) => (
                      <span
                        key={type}
                        className={`size-1.5 rounded-full ${activityColors[type]}`}
                      />
                    ))}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="mt-4 flex flex-wrap gap-4 text-xs text-slate-400">
          {(["MUSCULACAO", "CARDIO", "AVULSA"] as const).map((type) => (
            <span key={type} className="flex items-center gap-2">
              <span className={`size-2 rounded-full ${activityColors[type]}`} />
              {activityLabels[type]}
            </span>
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <PageEyebrow>PARA COMEÇAR</PageEyebrow>
            <h2 className="mt-2 flex items-center gap-2 text-2xl font-bold text-white">
              <Library className="text-emerald-300" />
              Fichas prontas
            </h2>
          </div>
          <Link
            className="text-sm font-medium text-emerald-300 underline underline-offset-4"
            to="/fichas-prontas"
          >
            Ver todas as fichas prontas →
          </Link>
        </div>
        {presetShowcase.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {presetShowcase.map((preset) => (
              <PresetCard key={preset.id} preset={preset} />
            ))}
          </div>
        ) : (
          <p className="rounded-xl border border-dashed border-white/15 p-5 text-sm text-slate-400">
            Nenhuma ficha pronta está disponível no momento.
          </p>
        )}
      </section>

      {selectedDate && (
        <ActivityDayDialog
          dateKey={selectedDate}
          logs={selectedDayLogs}
          isLoading={isLoadingDay}
          error={selectedDayError}
          onClose={closeSelectedDay}
        />
      )}
      <QuickActivityDialog
        open={isActivityOpen}
        onClose={() => setActivityOpen(false)}
      />
    </section>
  );
}

// function HomeIcon() {
//   return <CalendarDays aria-hidden="true" className="text-emerald-300" />;
// }

function MetricCard({
  title,
  value,
  detail,
  icon,
}: {
  title: string;
  value: string;
  detail: string;
  icon: ReactNode;
}) {
  return (
    <article className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
      <div className="flex items-center justify-between text-slate-400">
        <span className="flex items-center gap-2 text-sm">
          <span className="text-emerald-300">{icon}</span>
          {title}
        </span>
      </div>
      <p className="mt-3 text-2xl font-bold text-white">{value}</p>
      <p className="mt-1 text-xs text-slate-500">{detail}</p>
    </article>
  );
}

function PresetCard({ preset }: { preset: PresetSheet }) {
  return (
    <article className="flex flex-col rounded-2xl border border-white/10 bg-white/[0.03] p-4">
      <p className="text-xs font-semibold text-emerald-300">{preset.level}</p>
      <h3 className="mt-2 flex items-center gap-2 font-semibold text-white">
        <Dumbbell size={15} className="text-emerald-300" />
        {preset.title}
      </h3>
      <p className="mt-2 line-clamp-2 text-sm text-slate-400">
        {preset.description}
      </p>
      <p className="mt-3 text-xs text-slate-500">
        {preset.lists.length} {preset.lists.length === 1 ? "lista" : "listas"} ·{" "}
        {preset.muscleTags
          .slice(0, 3)
          .map((tag) => tag.replaceAll("_", " "))
          .join(", ")}
      </p>
      <Link
        className="mt-4 text-sm font-medium text-emerald-300 underline underline-offset-4"
        to={`/fichas-prontas?ficha=${encodeURIComponent(preset.id)}`}
      >
        Ver ficha
      </Link>
    </article>
  );
}

function ActivityDayDialog({
  dateKey,
  logs,
  isLoading,
  error,
  onClose,
}: {
  dateKey: string;
  logs: ActivityLog[];
  isLoading: boolean;
  error: string;
  onClose: () => void;
}) {
  const closeButton = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const previousFocus =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButton.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      if (previousFocus?.isConnected) previousFocus.focus();
    };
  }, []);

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      onClose();
      return;
    }
    if (event.key !== "Tab") return;

    const focusableElements = dialogRef.current?.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    );
    if (!focusableElements?.length) return;

    const first = focusableElements[0];
    const last = focusableElements[focusableElements.length - 1];
    const focusIsOutside = !dialogRef.current?.contains(document.activeElement);
    if (
      event.shiftKey &&
      (document.activeElement === first || focusIsOutside)
    ) {
      event.preventDefault();
      last.focus();
    } else if (
      !event.shiftKey &&
      (document.activeElement === last || focusIsOutside)
    ) {
      event.preventDefault();
      first.focus();
    }
  };

  return (
    <div
      ref={dialogRef}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="activity-day-title"
      onKeyDown={handleKeyDown}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section className="max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-white/10 bg-slate-900 p-5 shadow-2xl">
        <header className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold tracking-wide text-emerald-300">
              ATIVIDADES DO DIA
            </p>
            <h2
              id="activity-day-title"
              className="mt-2 flex items-center gap-2 text-xl font-semibold text-white"
            >
              <CalendarDays className="text-emerald-300" />
              {formatDateKey(dateKey)}
            </h2>
          </div>
          <button
            ref={closeButton}
            type="button"
            aria-label="Fechar atividades do dia"
            className="flex size-9 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-slate-200 hover:bg-white/[0.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
            onClick={onClose}
          >
            <X size={17} />
          </button>
        </header>
        {isLoading ? (
          <p role="status" className="mt-5 text-sm text-slate-400">
            Carregando atividades...
          </p>
        ) : error ? (
          <p role="alert" className="mt-5 text-sm text-rose-300">
            {error}
          </p>
        ) : logs.length === 0 ? (
          <p className="mt-5 text-sm text-slate-400">
            Nenhuma atividade registrada neste dia.
          </p>
        ) : (
          <ol className="mt-5 space-y-3">
            {logs.map((log) => (
              <li
                key={log.id}
                className="rounded-xl border border-white/10 bg-white/[0.03] p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="flex items-center gap-2 font-medium text-white">
                    {log.type === "MUSCULACAO" ? (
                      <Dumbbell size={15} className="text-emerald-300" />
                    ) : (
                      <Activity size={15} className="text-emerald-300" />
                    )}
                    {log.title}
                  </h3>
                  <span className="text-xs text-slate-400">
                    {activityLabels[log.type]} ·{" "}
                    {new Date(log.executedAt).toLocaleTimeString("pt-BR", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
                <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
                  {Object.entries(log.summaryMetrics).map(([key, value]) => (
                    <div key={key}>
                      <dt className="text-slate-500">
                        {metricLabels[key] ?? key}
                      </dt>
                      <dd className="mt-1 text-slate-200">{value}</dd>
                    </div>
                  ))}
                </dl>
                {log.id && (
                  <Link
                    className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-emerald-300 hover:text-emerald-200"
                    to={`/atividades/${encodeURIComponent(log.id)}`}
                  >
                    <Eye size={15} aria-hidden="true" />
                    Visualizar registro
                  </Link>
                )}
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}

function getCalendarDayLabel(date: Date, checkin: DailyCheckin | undefined) {
  const dateLabel = new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "full",
  }).format(date);
  if (!checkin) return `${dateLabel}, sem atividades registradas`;
  const activities = checkin.activityTypes
    .map((type) => activityLabels[type])
    .join(", ");
  return `${dateLabel}, ${checkin.activitiesCount} atividades: ${activities}`;
}

function useHomePage() {
  const user = useAuthStore((state) => state.user);
  const [activeWorkout, setActiveWorkout] =
    useState<Awaited<ReturnType<typeof loadHomeData>>["activeWorkout"]>(null);
  const [checkins, setCheckins] = useState<DailyCheckin[]>([]);
  const [presetSheets, setPresetSheets] = useState<PresetSheet[]>([]);
  const [isLoading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedDayLogs, setSelectedDayLogs] = useState<ActivityLog[]>([]);
  const [isLoadingDay, setLoadingDay] = useState(false);
  const [selectedDayError, setSelectedDayError] = useState("");
  const loadRequestId = useRef(0);
  const dayRequestId = useRef(0);

  useEffect(() => {
    const requestId = ++loadRequestId.current;
    if (!user) {
      setError("Sua sessão expirou. Entre novamente para carregar a Home.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");
    void (async () => {
      try {
        const data = await loadHomeData(getFirebaseServices().db, user.uid);
        if (requestId !== loadRequestId.current) return;
        setActiveWorkout(data.activeWorkout);
        setCheckins(data.checkins);
        setPresetSheets(data.presetSheets);
      } catch (reason) {
        if (requestId === loadRequestId.current) {
          setError(
            reason instanceof Error
              ? reason.message
              : "Não foi possível carregar a Home.",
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

  const loadSelectedDay = useCallback(
    async (dateKey: string) => {
      const requestId = ++dayRequestId.current;
      if (!user) return;
      setSelectedDate(dateKey);
      setSelectedDayLogs([]);
      setSelectedDayError("");
      setLoadingDay(true);
      try {
        const logs = await listActivityLogsForDate(
          getFirebaseServices().db,
          user.uid,
          dateKey,
        );
        if (requestId === dayRequestId.current) setSelectedDayLogs(logs);
      } catch (reason) {
        if (requestId === dayRequestId.current) {
          setSelectedDayError(
            reason instanceof Error
              ? reason.message
              : "Não foi possível carregar as atividades desse dia.",
          );
        }
      } finally {
        if (requestId === dayRequestId.current) setLoadingDay(false);
      }
    },
    [user],
  );

  const closeSelectedDay = () => {
    dayRequestId.current += 1;
    setSelectedDate("");
    setSelectedDayLogs([]);
    setSelectedDayError("");
  };

  return {
    activeWorkout,
    checkins,
    presetSheets,
    isLoading,
    error,
    selectedDate,
    selectedDayLogs,
    isLoadingDay,
    selectedDayError,
    loadSelectedDay,
    closeSelectedDay,
  };
}

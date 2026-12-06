import { Activity, ArrowLeft, CalendarDays, Dumbbell, Timer } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getFirebaseServices } from "../../config/firebase";
import { getActivityLog } from "../../repositories/activity.repository";
import type { ActivityLog } from "../../schemas/fitness.schemas";
import { useAuthStore } from "../../stores/useAuthStore";

const activityLabels = {
  MUSCULACAO: "Musculação",
  CARDIO: "Cardio",
  AVULSA: "Atividade avulsa",
} as const;

const metricLabels: Record<string, string> = {
  durationMinutes: "Duração",
  calories: "Calorias",
  distanceKm: "Distância",
  avgHeartRate: "Frequência cardíaca média",
  steps: "Passos",
  completedExercises: "Exercícios concluídos",
  totalExercises: "Exercícios planejados",
  notes: "Observações",
};

const metricUnits: Record<string, string> = {
  durationMinutes: "min",
  calories: "kcal",
  distanceKm: "km",
  avgHeartRate: "bpm",
};

export function ActivityDetailsView() {
  const { activityId } = useParams();
  const user = useAuthStore((state) => state.user);
  const [activity, setActivity] = useState<ActivityLog | null>(null);
  const [isLoading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    if (!user || !activityId) {
      setError("Não foi possível identificar este registro de atividade.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");
    void getActivityLog(getFirebaseServices().db, user.uid, activityId)
      .then((record) => {
        if (!active) return;
        if (!record) {
          setError("O registro de atividade não foi encontrado.");
          return;
        }
        setActivity(record);
      })
      .catch((reason: unknown) => {
        if (active) {
          setError(
            reason instanceof Error
              ? reason.message
              : "Não foi possível carregar o registro de atividade.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [activityId, user]);

  if (isLoading) {
    return <p role="status">Carregando registro de atividade...</p>;
  }
  if (error) {
    return (
      <section className="mx-auto max-w-3xl space-y-5">
        <p role="alert" className="rounded-xl border border-rose-400/30 p-4 text-rose-200">{error}</p>
        <Link className="inline-flex items-center gap-2 text-sm text-emerald-300" to="/">
          <ArrowLeft size={16} aria-hidden="true" /> Voltar à página inicial
        </Link>
      </section>
    );
  }
  if (!activity) return null;

  const ActivityIcon = activity.type === "MUSCULACAO" ? Dumbbell : Activity;
  const metrics = Object.entries(activity.summaryMetrics);

  return (
    <article className="mx-auto max-w-3xl space-y-6">
      <Link className="inline-flex items-center gap-2 text-sm text-emerald-300 hover:text-emerald-200" to="/">
        <ArrowLeft size={16} aria-hidden="true" /> Voltar à página inicial
      </Link>
      <header className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 sm:p-7">
        <p className="text-xs font-semibold tracking-[0.2em] text-emerald-300">
          REGISTRO DE ATIVIDADE
        </p>
        <h1 className="mt-2 flex items-center gap-3 text-2xl font-bold text-white sm:text-3xl">
          <ActivityIcon aria-hidden="true" className="shrink-0 text-emerald-300" />
          {activity.title}
        </h1>
        <p className="mt-2 text-sm text-slate-400">{activityLabels[activity.type]}</p>
        <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-300">
          <p className="flex items-center gap-2">
            <CalendarDays size={16} className="text-emerald-300" aria-hidden="true" />
            {new Date(`${activity.dateKey}T12:00:00`).toLocaleDateString("pt-BR", { dateStyle: "long" })}
          </p>
          <p className="flex items-center gap-2">
            <Timer size={16} className="text-emerald-300" aria-hidden="true" />
            {new Date(activity.executedAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
          </p>
        </div>
      </header>

      <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 sm:p-7" aria-labelledby="activity-summary-title">
        <h2 id="activity-summary-title" className="flex items-center gap-2 text-lg font-semibold text-white">
          <Activity size={18} className="text-emerald-300" aria-hidden="true" />
          Resumo registrado
        </h2>
        {metrics.length ? (
          <dl className="mt-5 grid gap-4 sm:grid-cols-2">
            {metrics.map(([key, value]) => (
              <div key={key} className="rounded-xl border border-white/10 bg-slate-950/50 p-4">
                <dt className="text-xs text-slate-400">{metricLabels[key] ?? key}</dt>
                <dd className="mt-1 whitespace-pre-wrap text-sm text-white">
                  {value}{metricUnits[key] ? ` ${metricUnits[key]}` : ""}
                </dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="mt-4 text-sm text-slate-400">Este registro não possui métricas adicionais.</p>
        )}
        {activity.type === "MUSCULACAO" && (
          <p className="mt-4 text-xs text-slate-500">
            O histórico disponível registra o nome do treino e o resumo dos exercícios; detalhes individuais não foram armazenados neste registro.
          </p>
        )}
      </section>
    </article>
  );
}

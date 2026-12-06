import { zodResolver } from "@hookform/resolvers/zod";
import { Check, Footprints } from "lucide-react";
import { useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { toast } from "sonner";
import { Button } from "../../components/ui/button";
import { Dialog } from "../../components/ui/dialog";
import { getFirebaseServices } from "../../config/firebase";
import { QuickActivityFormSchema } from "../../schemas/fitness.schemas";
import { registerQuickActivity } from "../../services/activity.service";
import { useAuthStore } from "../../stores/useAuthStore";

type QuickActivityInput = z.input<typeof QuickActivityFormSchema>;
type QuickActivityOutput = z.output<typeof QuickActivityFormSchema>;

const optionalNumber = (value: string) =>
  value === "" ? undefined : Number(value);

function getLocalDateTimeInput(date = new Date()): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function QuickActivityView() {
  return <QuickActivityFormContent showHeader />;
}

export function QuickActivityDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  return (
    <Dialog open={open} onClose={onClose} title="Registrar atividade">
      {open && <QuickActivityFormContent onComplete={onClose} />}
    </Dialog>
  );
}

function QuickActivityFormContent({
  showHeader = false,
  onComplete,
}: {
  showHeader?: boolean;
  onComplete?: () => void;
}) {
  const user = useAuthStore((state) => state.user);
  const [isSaving, setIsSaving] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [submitSuccess, setSubmitSuccess] = useState("");
  const submissionLock = useRef(false);
  const {
    control,
    handleSubmit,
    register,
    reset,
    formState: { errors },
  } = useForm<QuickActivityInput, unknown, QuickActivityOutput>({
    resolver: zodResolver(QuickActivityFormSchema),
    shouldUnregister: true,
    defaultValues: {
      category: "CORRIDA",
      executedAt: getLocalDateTimeInput(),
      durationMinutes: 1,
    },
  });
  const category = useWatch({ control, name: "category" });

  const onSubmit = handleSubmit(async (input) => {
    if (submissionLock.current) return;
    if (!user) {
      setSubmitError("Sua sessão expirou. Entre novamente para registrar a atividade.");
      return;
    }

    submissionLock.current = true;
    setIsSaving(true);
    setSubmitError("");
    setSubmitSuccess("");
    try {
      await registerQuickActivity(getFirebaseServices().db, user.uid, input);
      setSubmitSuccess("Atividade registrada e check-in atualizado.");
      toast.success("Atividade registrada", {
        description: "O check-in do dia foi atualizado.",
      });
      onComplete?.();
      reset({
        category: input.category,
        executedAt: getLocalDateTimeInput(),
        durationMinutes: 1,
      });
    } catch (reason) {
      setSubmitError(
        reason instanceof Error
          ? reason.message
          : "Não foi possível registrar a atividade.",
      );
    } finally {
      submissionLock.current = false;
      setIsSaving(false);
    }
  });

  return (
    <section className={showHeader ? "mx-auto max-w-2xl space-y-6" : "space-y-4"}>
      {showHeader && <header className="space-y-2">
        <p className="text-xs font-semibold tracking-[0.2em] text-emerald-300">
          REGISTRO DE ATIVIDADE
        </p>
        <h1 className="flex items-center gap-3 text-3xl font-bold text-white">
          <Footprints className="text-emerald-300" />
          Registrar cardio ou atividade avulsa
        </h1>
        <p className="text-sm text-slate-400">
          O registro e o check-in do dia são salvos juntos. É necessária uma
          conexão com a internet.
        </p>
      </header>}

      <form
        className={showHeader ? "space-y-5 rounded-2xl border border-white/10 bg-white/[0.03] p-5" : "space-y-5"}
        onSubmit={(event) => void onSubmit(event)}
      >
        <label className="block space-y-2 text-sm text-slate-200">
          <span>Tipo de atividade</span>
          <select
            className="w-full rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-white"
            {...register("category")}
          >
            <option value="CORRIDA">Corrida</option>
            <option value="BIKE">Bike</option>
            <option value="AVULSA">Atividade avulsa</option>
          </select>
        </label>

        {category === "AVULSA" && (
          <label className="block space-y-2 text-sm text-slate-200">
            <span>Nome da atividade</span>
            <input
              className="w-full rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-white"
              autoComplete="off"
              {...register("title")}
            />
            {errors.title && (
              <span role="alert" className="block text-rose-300">
                {errors.title.message}
              </span>
            )}
          </label>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block space-y-2 text-sm text-slate-200">
            <span>Data e hora</span>
            <input
              type="datetime-local"
              className="w-full rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-white"
              {...register("executedAt")}
            />
            {errors.executedAt && (
              <span role="alert" className="block text-rose-300">
                {errors.executedAt.message}
              </span>
            )}
          </label>

          <label className="block space-y-2 text-sm text-slate-200">
            <span>Duração (minutos)</span>
            <input
              type="number"
              min={1}
              step={1}
              className="w-full rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-white"
              {...register("durationMinutes", { valueAsNumber: true })}
            />
            {errors.durationMinutes && (
              <span role="alert" className="block text-rose-300">
                {errors.durationMinutes.message}
              </span>
            )}
          </label>

          <label className="block space-y-2 text-sm text-slate-200">
            <span>Calorias (opcional)</span>
            <input
              type="number"
              min={0}
              step={1}
              className="w-full rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-white"
              {...register("calories", { setValueAs: optionalNumber })}
            />
            {errors.calories && (
              <span role="alert" className="block text-rose-300">
                Informe um valor igual ou maior que zero.
              </span>
            )}
          </label>
        </div>

        {category !== "AVULSA" && (
          <div className="grid gap-4 sm:grid-cols-3">
            <label className="block space-y-2 text-sm text-slate-200">
              <span>Distância (km)</span>
              <input
                type="number"
                min={0}
                step="any"
                className="w-full rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-white"
                {...register("distanceKm", { setValueAs: optionalNumber })}
              />
              {errors.distanceKm && (
                <span role="alert" className="block text-rose-300">
                  Informe uma distância igual ou maior que zero.
                </span>
              )}
            </label>

            <label className="block space-y-2 text-sm text-slate-200">
              <span>Frequência cardíaca média</span>
              <input
                type="number"
                min={40}
                max={240}
                step={1}
                className="w-full rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-white"
                {...register("avgHeartRate", { setValueAs: optionalNumber })}
              />
              {errors.avgHeartRate && (
                <span role="alert" className="block text-rose-300">
                  Informe um valor entre 40 e 240.
                </span>
              )}
            </label>

            <label className="block space-y-2 text-sm text-slate-200">
              <span>Passos</span>
              <input
                type="number"
                min={0}
                step={1}
                className="w-full rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-white"
                {...register("steps", { setValueAs: optionalNumber })}
              />
              {errors.steps && (
                <span role="alert" className="block text-rose-300">
                  Informe um número inteiro igual ou maior que zero.
                </span>
              )}
            </label>
          </div>
        )}

        {category === "AVULSA" && (
          <label className="block space-y-2 text-sm text-slate-200">
            <span>Observações (opcional)</span>
            <textarea
              rows={3}
              maxLength={250}
              className="w-full rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-white"
              {...register("notes")}
            />
            {errors.notes && (
              <span role="alert" className="block text-rose-300">
                As observações podem ter até 250 caracteres.
              </span>
            )}
          </label>
        )}

        {submitError && (
          <p role="alert" className="text-sm text-rose-300">
            {submitError}
          </p>
        )}
        {submitSuccess && (
          <p role="status" className="text-sm text-emerald-300">
            {submitSuccess}
          </p>
        )}

        <Button type="submit" icon={<Check size={15} />} disabled={isSaving}>
          {isSaving ? "Salvando..." : "Registrar atividade"}
        </Button>
      </form>
    </section>
  );
}

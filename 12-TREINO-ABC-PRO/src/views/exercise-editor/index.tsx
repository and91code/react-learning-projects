import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, Check, Dumbbell } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useForm, type UseFormRegisterReturn } from "react-hook-form";
import { Link, useNavigate, useParams } from "react-router-dom";
import { z } from "zod";
import { Button } from "../../components/ui/button";
import { FormField } from "../../components/ui/form-field";
import { MultiSelect } from "../../components/ui/multi-select";
import { PageEyebrow } from "../../components/ui/page-eyebrow";
import { getFirebaseServices } from "../../config/firebase";
import { exerciseCatalog } from "../../data/exercise-catalog";
import {
  createPersonalExercise,
  getPersonalExercise,
  updatePersonalExercise,
} from "../../repositories/personal-exercise.repository";
import {
  DifficultyEnum,
  MuscleGroupEnum,
} from "../../schemas/fitness.schemas";
import { useAuthStore } from "../../stores/useAuthStore";

const ExerciseFormSchema = z
  .object({
    name: z.string().trim().min(2, "Informe um nome com pelo menos 2 caracteres."),
    muscleGroup: MuscleGroupEnum,
    secondaryMuscleTags: z.preprocess(
      (value) =>
        typeof value === "string"
          ? value.split(",").map((tag) => tag.trim()).filter(Boolean)
          : value,
      z.array(MuscleGroupEnum),
    ),
    difficulty: z.preprocess(
      (value) => (value === "" ? undefined : value),
      DifficultyEnum.optional(),
    ),
    equipment: z.string().min(1, "Selecione um equipamento."),
    sets: z.coerce.number().int().min(1).max(20),
    reps: z.string().trim().min(1, "Informe a meta de repetições."),
    weightKg: z.coerce.number().min(0),
    notes: z.string().max(200),
    defaultRestSeconds: z.coerce.number().int().min(0),
    mechanicType: z.preprocess(
      (value) => (value === "" ? undefined : value),
      z.enum(["Composto", "Isolado"]).optional(),
    ),
    instructions: z.string(),
  })
  .transform((values) => ({
    ...values,
    primaryMuscleTag: values.muscleGroup,
  }));

type ExerciseFormInput = z.input<typeof ExerciseFormSchema>;
type ExerciseFormValues = z.output<typeof ExerciseFormSchema>;

const setOptions = [3, 4, 5] as const;
const repetitionOptions = ["6", "8", "10", "12", "15", "20", "25"] as const;
const equipmentOptions = [
  ...new Set(exerciseCatalog.map((exercise) => exercise.equipment)),
].sort((left, right) => left.localeCompare(right, "pt-BR"));
const restOptions = [
  ...new Set(exerciseCatalog.map((exercise) => exercise.defaultRestSeconds)),
].sort((left, right) => left - right);

const emptyValues: ExerciseFormInput = {
  name: "",
  muscleGroup: "PEITO",
  secondaryMuscleTags: [],
  difficulty: "",
  equipment: "",
  sets: 3,
  reps: "10",
  weightKg: 0,
  notes: "",
  defaultRestSeconds: 60,
  mechanicType: "",
  instructions: "",
};

export function ExerciseEditorView() {
  const { exerciseId } = useParams();
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<ExerciseFormInput, unknown, ExerciseFormValues>({
    resolver: zodResolver(ExerciseFormSchema),
    defaultValues: emptyValues,
  });
  const {
    isLoading,
    isSaving,
    error,
    isEditing,
    save,
  } = useExerciseEditorPage({ exerciseId, reset });
  const fieldValues = watch();
  const secondaryMuscleTags = Array.isArray(fieldValues.secondaryMuscleTags)
    ? fieldValues.secondaryMuscleTags.filter(
        (tag): tag is (typeof MuscleGroupEnum.options)[number] =>
          MuscleGroupEnum.safeParse(tag).success,
      )
    : [];
  const optionsWithCurrent = <T extends string | number>(
    options: readonly T[],
    current: T,
  ) => options.some((option) => String(option) === String(current))
    ? options
    : [...options, current];

  return (
    <section className="mx-auto max-w-3xl space-y-6">
      <header>
        <Link
          to="/exercicios"
          className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          Voltar para exercícios
        </Link>
        <PageEyebrow>EXERCÍCIOS PESSOAIS</PageEyebrow>
        <h1 className="mt-2 flex items-center gap-3 text-3xl font-bold text-white">
          <Dumbbell className="text-emerald-300" aria-hidden="true" />
          {isEditing ? "Editar exercício" : "Criar exercício"}
        </h1>
      </header>

      {isLoading ? (
        <p role="status">Carregando exercício...</p>
      ) : (
        <form
          className="space-y-5 rounded-2xl border border-white/10 bg-white/[0.03] p-5"
          onSubmit={(event) => void handleSubmit(save)(event)}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Nome" error={errors.name?.message} required hasValue={Boolean(fieldValues.name?.trim())}>
              <input className={inputClass} {...register("name")} />
            </FormField>
            <FormField label="Grupo muscular" error={errors.muscleGroup?.message}>
              <select className={inputClass} {...register("muscleGroup")}>
                {MuscleGroupEnum.options.map((group) => (
                  <option key={group} value={group}>{group.replaceAll("_", " ")}</option>
                ))}
              </select>
            </FormField>
            <fieldset className="space-y-2 text-sm text-slate-200">
              <legend>Músculos secundários</legend>
              <MultiSelect
                ariaLabel="Músculos secundários"
                emptyLabel="Selecione os músculos"
                options={MuscleGroupEnum.options
                  .filter((group) => group !== fieldValues.muscleGroup)
                  .map((group) => ({
                    value: group,
                    label: group.replaceAll("_", " "),
                  }))}
                value={secondaryMuscleTags}
                onChange={(secondaryMuscleTags) =>
                  setValue("secondaryMuscleTags", secondaryMuscleTags, {
                    shouldDirty: true,
                    shouldTouch: true,
                    shouldValidate: true,
                  })
                }
              />
              {errors.secondaryMuscleTags?.message && (
                <span role="alert" className="block text-xs text-rose-300">
                  {errors.secondaryMuscleTags.message}
                </span>
              )}
            </fieldset>
            <FormField label="Dificuldade" error={errors.difficulty?.message}>
              <select className={inputClass} {...register("difficulty")}>
                <option value="">Não definida</option>
                {DifficultyEnum.options.map((level) => <option key={level} value={level}>{level}</option>)}
              </select>
            </FormField>
            <FormField label="Equipamento" error={errors.equipment?.message} required hasValue={Boolean(fieldValues.equipment)}>
              <select className={inputClass} {...register("equipment")}>
                <option value="">Selecione o equipamento</option>
                {optionsWithCurrent(equipmentOptions, fieldValues.equipment ?? "").filter(Boolean).map((equipment) => (
                  <option key={equipment} value={equipment}>{equipment}</option>
                ))}
              </select>
            </FormField>
            <FormField label="Mecânica" error={errors.mechanicType?.message}>
              <select className={inputClass} {...register("mechanicType")}>
                <option value="">Não definida</option>
                <option value="Composto">Composto</option>
                <option value="Isolado">Isolado</option>
              </select>
            </FormField>
            <FormField label="Séries" error={errors.sets?.message} required hasValue={fieldValues.sets !== "" && fieldValues.sets !== undefined && Number.isFinite(Number(fieldValues.sets))}>
              <select className={inputClass} {...register("sets", { valueAsNumber: true })}>
                {optionsWithCurrent(setOptions, Number(fieldValues.sets ?? 3)).map((sets) => (
                  <option key={sets} value={sets}>{sets}</option>
                ))}
              </select>
            </FormField>
            <FormField label="Repetições" error={errors.reps?.message} required hasValue={Boolean(fieldValues.reps?.trim())}>
              <RepetitionSelect
                current={fieldValues.reps ?? ""}
                options={repetitionOptions}
                registration={register("reps")}
              />
            </FormField>
            <FormField label="Carga (kg)" error={errors.weightKg?.message}>
              <input type="number" min="0" step="0.5" className={inputClass} {...register("weightKg")} />
            </FormField>
            <FormField label="Descanso padrão (segundos)" error={errors.defaultRestSeconds?.message} required hasValue={fieldValues.defaultRestSeconds !== "" && fieldValues.defaultRestSeconds !== undefined && Number.isFinite(Number(fieldValues.defaultRestSeconds))}>
              <select className={inputClass} {...register("defaultRestSeconds", { valueAsNumber: true })}>
                {optionsWithCurrent(restOptions, Number(fieldValues.defaultRestSeconds ?? 60)).map((seconds) => (
                  <option key={seconds} value={seconds}>{seconds}</option>
                ))}
              </select>
            </FormField>
          </div>
          <FormField label="Observações" error={errors.notes?.message}>
            <textarea rows={2} className={inputClass} {...register("notes")} />
          </FormField>
          <FormField label="Instruções" error={errors.instructions?.message}>
            <textarea rows={4} className={inputClass} {...register("instructions")} />
          </FormField>
          {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}
          <div className="flex justify-end">
            <Button
              type="submit"
              disabled={isSaving}
              icon={<Check size={16} aria-hidden="true" />}
            >
              {isSaving ? "Salvando..." : isEditing ? "Salvar alterações" : "Criar exercício"}
            </Button>
          </div>
        </form>
      )}
    </section>
  );
}

const inputClass = "w-full rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-sm text-white";

function RepetitionSelect({
  current,
  options,
  registration,
}: {
  current: string;
  options: readonly string[];
  registration: UseFormRegisterReturn;
}) {
  const selectOptions = options.some((option) => option === current)
    ? options
    : current
      ? [...options, current]
      : options;

  return (
    <select className={inputClass} {...registration}>
      {!current && <option value="">Selecione as repetições</option>}
      {selectOptions.map((repetitions) => (
        <option key={repetitions} value={repetitions}>{repetitions}</option>
      ))}
    </select>
  );
}

function useExerciseEditorPage({
  exerciseId,
  reset,
}: {
  exerciseId: string | undefined;
  reset: (values: ExerciseFormInput) => void;
}) {
  const user = useAuthStore((state) => state.user);
  const navigate = useNavigate();
  const loadRequestId = useRef(0);
  const [isLoading, setLoading] = useState(Boolean(exerciseId));
  const [isSaving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!exerciseId) {
      reset(emptyValues);
      setLoading(false);
      return;
    }
    const requestId = ++loadRequestId.current;
    const load = async () => {
      if (!user) {
        setError("Sua sessão não está disponível. Entre novamente para editar o exercício.");
        setLoading(false);
        return;
      }
      setLoading(true);
      setError("");
      try {
        const exercise = await getPersonalExercise(
          getFirebaseServices().db,
          user.uid,
          exerciseId,
        );
        if (!exercise) throw new Error("O exercício solicitado não foi encontrado.");
        reset({
          name: exercise.name,
          muscleGroup: exercise.primaryMuscleTag,
          secondaryMuscleTags: exercise.secondaryMuscleTags,
          difficulty: exercise.difficulty ?? "",
          equipment: exercise.equipment,
          sets: exercise.sets,
          reps: exercise.reps,
          weightKg: exercise.weightKg,
          notes: exercise.notes ?? "",
          defaultRestSeconds: exercise.defaultRestSeconds,
          mechanicType: exercise.mechanicType ?? "",
          instructions: exercise.instructions,
        });
      } catch (reason) {
        if (requestId === loadRequestId.current) {
          setError(reason instanceof Error ? reason.message : "Não foi possível carregar o exercício.");
        }
      } finally {
        if (requestId === loadRequestId.current) setLoading(false);
      }
    };
    void load();
    return () => {
      loadRequestId.current += 1;
    };
  }, [exerciseId, reset, user]);

  const save = useCallback(async (values: ExerciseFormValues) => {
    if (!user) {
      setError("Sua sessão não está disponível. Entre novamente para salvar o exercício.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const { db } = getFirebaseServices();
      if (exerciseId) {
        await updatePersonalExercise(db, user.uid, exerciseId, values);
      } else {
        await createPersonalExercise(db, user.uid, values);
      }
      navigate("/exercicios");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Não foi possível salvar o exercício.");
    } finally {
      setSaving(false);
    }
  }, [exerciseId, navigate, user]);

  return {
    isLoading,
    isSaving,
    error,
    isEditing: Boolean(exerciseId),
    save,
  };
}


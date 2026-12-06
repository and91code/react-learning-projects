import { zodResolver } from "@hookform/resolvers/zod";
import { Check, UserRound } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "../../components/ui/button";
import { getFirebaseServices } from "../../config/firebase";
import { ProfileSetupSchema } from "../../schemas/auth.schemas";
import { updateUserProfile } from "../../services/profile.service";
import { useAuthStore } from "../../stores/useAuthStore";

type ProfileInput = z.input<typeof ProfileSetupSchema>;

export function AccountView() {
  const user = useAuthStore((state) => state.user);
  const profile = useAuthStore((state) => state.profile);
  const setAuthenticated = useAuthStore((state) => state.setAuthenticated);
  const [saveError, setSaveError] = useState("");
  const [saveSuccess, setSaveSuccess] = useState("");
  const [isSaving, setSaving] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isDirty },
  } = useForm<ProfileInput>({
    resolver: zodResolver(ProfileSetupSchema),
    values: {
      name: profile?.name ?? "",
      photoURL: profile?.photoURL ?? "",
    },
  });

  const save = handleSubmit(async (values) => {
    if (!user || !profile) {
      setSaveError("Sua sessão expirou. Entre novamente para editar o perfil.");
      return;
    }
    setSaving(true);
    setSaveError("");
    setSaveSuccess("");
    try {
      const updatedProfile = await updateUserProfile(
        getFirebaseServices().db,
        user.uid,
        { name: values.name.trim(), photoURL: values.photoURL || null },
      );
      setAuthenticated(user, updatedProfile);
      setSaveSuccess("Perfil atualizado.");
    } catch (reason) {
      setSaveError(
        reason instanceof Error ? reason.message : "Não foi possível atualizar o perfil.",
      );
    } finally {
      setSaving(false);
    }
  });

  return (
    <section className="mx-auto max-w-2xl space-y-6">
      <header>
        <p className="text-xs font-semibold tracking-[0.2em] text-emerald-300">
          CONTA
        </p>
        <h1 className="mt-2 flex items-center gap-3 text-3xl font-bold text-white">
          <UserRound aria-hidden="true" className="text-emerald-300" /> Meu perfil
        </h1>
      </header>
      <form
        className="space-y-5 rounded-2xl border border-white/10 bg-white/[0.03] p-5"
        onSubmit={(event) => void save(event)}
      >
        <div className="flex items-center gap-4">
          {user?.photoURL ? (
            <img
              src={user.photoURL}
              alt="Foto do perfil recebida na autenticação"
              className="size-20 rounded-full border border-white/10 object-cover"
            />
          ) : (
            <span className="flex size-20 items-center justify-center rounded-full border border-white/10 bg-slate-950 text-emerald-300">
              <UserRound size={32} aria-hidden="true" />
            </span>
          )}
          <div className="min-w-0">
            <p className="truncate text-sm text-slate-200">{profile?.email}</p>
            <p className="mt-1 text-xs text-slate-500">Foto do perfil fornecida pela autenticação</p>
          </div>
        </div>
        <input type="hidden" {...register("photoURL")} />
        <label className="block space-y-2 text-sm text-slate-200">
          <span>Nome</span>
          <input
            className="w-full rounded-lg border border-white/10 bg-slate-950 px-3 py-2 text-white"
            autoComplete="name"
            {...register("name")}
          />
          {errors.name && <span role="alert">{errors.name.message}</span>}
        </label>
        {saveError && <p role="alert" className="text-sm text-rose-300">{saveError}</p>}
        {saveSuccess && <p role="status" className="text-sm text-emerald-300">{saveSuccess}</p>}
        <div className="flex justify-end">
          <Button type="submit" icon={<Check size={15} />} disabled={isSaving || !isDirty}>
            {isSaving ? "Salvando..." : "Salvar perfil"}
          </Button>
        </div>
      </form>
    </section>
  );
}

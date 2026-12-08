import { zodResolver } from "@hookform/resolvers/zod";
import { Check, Database, RefreshCw, UserRound } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "../../components/ui/button";
import { PageEyebrow } from "../../components/ui/page-eyebrow";
import { ProfileAvatar } from "../../components/ui/profile-avatar";
import { getFirebaseServices } from "../../config/firebase";
import { ProfileSetupSchema } from "../../schemas/auth.schemas";
import {
  refreshGoogleUserProfile,
  updateUserProfile,
} from "../../services/profile.service";
import { useAuthStore } from "../../stores/useAuthStore";

type ProfileInput = z.input<typeof ProfileSetupSchema>;

export function AccountView() {
  const user = useAuthStore((state) => state.user);
  const profile = useAuthStore((state) => state.profile);
  const setAuthenticated = useAuthStore((state) => state.setAuthenticated);
  const resetStore = useAuthStore((state) => state.reset);
  const [saveError, setSaveError] = useState("");
  const [saveSuccess, setSaveSuccess] = useState("");
  const [isSaving, setSaving] = useState(false);
  const [reauthError, setReauthError] = useState("");
  const [reauthSuccess, setReauthSuccess] = useState("");
  const [isReauthenticating, setReauthenticating] = useState(false);
  const [resetError, setResetError] = useState("");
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

  const updateFromGoogle = async () => {
    if (!user || !profile) {
      setReauthError("Sua sessão expirou. Entre novamente para atualizar o perfil.");
      return;
    }

    setReauthenticating(true);
    setReauthError("");
    setReauthSuccess("");
    try {
      const updatedProfile = await refreshGoogleUserProfile(user);
      setAuthenticated(user, updatedProfile);
      setReauthSuccess("Nome e foto atualizados pela conta Google.");
    } catch (reason) {
      setReauthError(
        reason instanceof Error
          ? reason.message
          : "Não foi possível atualizar o perfil pela conta Google.",
      );
    } finally {
      setReauthenticating(false);
    }
  };

  const clearLocalData = () => {
    setResetError("");
    try {
      window.localStorage.clear();
      resetStore();
      window.location.reload();
    } catch (reason) {
      setResetError(
        reason instanceof Error
          ? reason.message
          : "Não foi possível limpar os dados locais.",
      );
    }
  };

  return (
    <section className="mx-auto max-w-2xl space-y-6">
      <header>
        <PageEyebrow>CONTA</PageEyebrow>
        <h1 className="mt-2 flex items-center gap-3 text-3xl font-bold text-white">
          <UserRound aria-hidden="true" className="text-emerald-300" /> Meu perfil
        </h1>
      </header>
      <form
        className="space-y-5 rounded-2xl border border-white/10 bg-white/[0.03] p-5"
        onSubmit={(event) => void save(event)}
      >
        <div className="flex items-center gap-4">
          <ProfileAvatar
            key={user?.photoURL ?? "no-auth-photo"}
            photoURL={user?.photoURL}
            size="lg"
          />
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

      <section className="space-y-4 rounded-2xl border border-white/10 bg-white/[0.03] p-5">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-white">
          <RefreshCw size={18} className="text-emerald-300" aria-hidden="true" />
          Atualizar com a conta Google
        </h2>
        <p className="text-sm text-slate-400">
          Reautentique sua conta Google para atualizar o nome e a foto do perfil
          no Firebase Authentication e no cadastro do aplicativo.
        </p>
        {reauthError && (
          <p role="alert" className="text-sm text-rose-300">
            {reauthError}
          </p>
        )}
        {reauthSuccess && (
          <p role="status" className="text-sm text-emerald-300">
            {reauthSuccess}
          </p>
        )}
        <div className="flex justify-end">
          <Button
            type="button"
            variant="secondary"
            icon={<RefreshCw size={15} aria-hidden="true" />}
            disabled={isReauthenticating}
            onClick={() => void updateFromGoogle()}
          >
            {isReauthenticating ? "Autenticando..." : "Autenticar com Google"}
          </Button>
        </div>
      </section>

      <section className="space-y-4 rounded-2xl border border-white/10 bg-white/[0.03] p-5">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-white">
          <Database size={18} className="text-emerald-300" aria-hidden="true" />
          Recarregar dados do aplicativo
        </h2>
        <p className="text-sm text-slate-400">
          Limpa o armazenamento local e o estado carregado no navegador, mantém
          sua sessão ativa e inicia novamente a leitura dos dados salvos no
          Firebase. Seus registros na base não serão apagados.
        </p>
        {resetError && (
          <p role="alert" className="text-sm text-rose-300">
            {resetError}
          </p>
        )}
        <div className="flex justify-end">
          <Button
            type="button"
            variant="secondary"
            icon={<Database size={15} aria-hidden="true" />}
            onClick={clearLocalData}
          >
            Limpar dados locais e recarregar
          </Button>
        </div>
      </section>
    </section>
  );
}

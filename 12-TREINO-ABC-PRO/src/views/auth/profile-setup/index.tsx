import { zodResolver } from "@hookform/resolvers/zod";
import { Check, LogOut } from "lucide-react";
import { useEffect, useState, type ChangeEvent } from "react";
import { UserRound } from "lucide-react";
import { useForm } from "react-hook-form";
import { Button } from "../../../components/ui/button";
import { ProfileSetupSchema, type ProfileSetupInput } from "../../../schemas/auth.schemas";
import { signOutCurrentUser } from "../../../services/auth.service";
import { completeUserProfile } from "../../../services/profile.service";
import { useAuthStore } from "../../../stores/useAuthStore";

export function ProfileSetupView() {
  const user = useAuthStore((state) => state.user);
  const setAuthenticated = useAuthStore((state) => state.setAuthenticated);
  const [submitError, setSubmitError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [photoPreview, setPhotoPreview] = useState("");
  const [photoError, setPhotoError] = useState("");
  const {
    handleSubmit,
    register,
    formState: { errors },
  } = useForm<ProfileSetupInput>({
    resolver: zodResolver(ProfileSetupSchema),
    defaultValues: {
      name: user?.displayName ?? "",
      photoURL: user?.photoURL ?? "",
    },
  });

  useEffect(() => {
    if (!photoPreview) return;
    return () => URL.revokeObjectURL(photoPreview);
  }, [photoPreview]);

  const handlePhotoChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";

    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setPhotoError("Selecione um arquivo de imagem.");
      return;
    }

    setPhotoError("");
    setPhotoPreview(URL.createObjectURL(file));
  };

  const onSubmit = async (input: ProfileSetupInput) => {
    setSubmitError("");

    if (!user) {
      setSubmitError("Sua sessão expirou. Entre novamente com Google.");
      return;
    }

    setIsSaving(true);
    try {
      const profile = await completeUserProfile(user, input);
      setAuthenticated(user, profile);
    } catch (reason) {
      setSubmitError(
        reason instanceof Error
          ? reason.message
          : "Não foi possível salvar seu perfil.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleSignOut = async () => {
    setSubmitError("");
    try {
      await signOutCurrentUser();
    } catch (reason) {
      setSubmitError(
        reason instanceof Error
          ? reason.message
          : "Não foi possível encerrar a sessão.",
      );
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <form
        onSubmit={(event) => void handleSubmit(onSubmit)(event)}
        className="w-full max-w-md space-y-5 rounded-xl border border-slate-700 bg-slate-900 p-6"
      >
        <div>
          <h1 className="flex items-center gap-3 text-2xl font-semibold text-white">
            <UserRound className="text-emerald-300" />
            Confirme seu perfil
          </h1>
          <p className="mt-2 text-slate-300">
            Confirme seu nome e a foto do perfil antes de continuar.
          </p>
        </div>

        <label className="block space-y-2 text-sm text-slate-200">
          <span>Nome</span>
          <input
            {...register("name")}
            autoComplete="name"
            className="w-full rounded-md border border-slate-600 bg-slate-950 px-3 py-2 text-white"
          />
          {errors.name && (
            <span role="alert" className="block text-red-300">
              {errors.name.message}
            </span>
          )}
        </label>

        <div className="space-y-2 text-sm text-slate-200">
          <span className="block">Foto do perfil</span>
          <label
            htmlFor="profile-photo"
            className="group relative flex size-28 cursor-pointer items-center justify-center overflow-hidden rounded-full border border-slate-600 bg-slate-950 text-slate-400 focus-within:ring-2 focus-within:ring-emerald-400"
          >
            {photoPreview || user?.photoURL ? (
              <img
                src={photoPreview || user?.photoURL || ""}
                alt="Prévia da foto do perfil"
                className="size-full object-cover"
              />
            ) : (
              <UserRound aria-hidden="true" className="size-10" />
            )}
            <span className="absolute inset-0 flex items-center justify-center bg-slate-950/70 text-center text-xs text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
              Escolher imagem
            </span>
          </label>
          <input
            id="profile-photo"
            type="file"
            accept="image/*"
            onChange={handlePhotoChange}
            className="sr-only"
            aria-describedby="profile-photo-help"
          />
          <input {...register("photoURL")} type="hidden" />
          <p id="profile-photo-help" className="text-xs text-slate-400">
            Clique na imagem para escolher outra. A prévia não será salva no perfil.
          </p>
          {photoError && (
            <span role="alert" className="block text-red-300">
              {photoError}
            </span>
          )}
          {errors.photoURL && (
            <span role="alert" className="block text-red-300">
              {errors.photoURL.message}
            </span>
          )}
        </div>

        {submitError && (
          <p role="alert" className="text-sm text-red-300">
            {submitError}
          </p>
        )}

        <div className="flex flex-wrap gap-3">
          <Button type="submit" icon={<Check size={15} />} disabled={isSaving}>
            {isSaving ? "Salvando..." : "Salvar e continuar"}
          </Button>
          <Button type="button" variant="secondary" icon={<LogOut size={15} />} onClick={() => void handleSignOut()}>
            Sair
          </Button>
        </div>
      </form>
    </main>
  );
}

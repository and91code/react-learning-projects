import { useEffect, useState } from "react";
import { Activity, ArrowRight, Dumbbell, Sparkles } from "lucide-react";
import { Button } from "../../../components/ui/button";
import { signInWithGoogle } from "../../../services/auth.service";
import { useAuthStore } from "../../../stores/useAuthStore";

const PREVIOUS_VISIT_KEY = "treino-abc-pro-previous-login-visit";

export function LoginView() {
  const authStatus = useAuthStore((state) => state.status);
  const [error, setError] = useState("");
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [hasPreviousVisit] = useState(() => {
    try {
      return window.localStorage.getItem(PREVIOUS_VISIT_KEY) === "true";
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(PREVIOUS_VISIT_KEY, "true");
    } catch {
      return;
    }
  }, []);

  const handleGoogleSignIn = async () => {
    setError("");
    setIsSigningIn(true);

    try {
      await signInWithGoogle();
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Não foi possível iniciar sessão com Google.",
      );
    } finally {
      setIsSigningIn(false);
    }
  };

  if (authStatus === "loading") {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-950 px-4 text-slate-100">
        <p role="status" className="text-sm text-slate-300">
          Verificando sua sessão...
        </p>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 px-4 py-8 text-slate-100 sm:px-6 lg:px-8">
      <section
        aria-labelledby="login-title"
        className="grid w-full max-w-5xl overflow-hidden rounded-3xl border border-white/10 bg-slate-900 shadow-2xl shadow-black/30 lg:min-h-[560px] lg:grid-cols-[1.05fr_0.95fr]"
      >
        <div className="relative isolate flex min-h-64 flex-col justify-between overflow-hidden bg-gradient-to-br from-emerald-950 via-slate-900 to-slate-950 p-6 sm:p-10 lg:min-h-full lg:p-12">
          <div
            aria-hidden="true"
            className="absolute -right-20 -top-24 -z-10 size-80 rounded-full border border-emerald-300/15 bg-emerald-400/10 blur-2xl"
          />
          <div
            aria-hidden="true"
            className="absolute -bottom-40 -left-20 -z-10 size-80 rounded-full border border-emerald-300/20 bg-emerald-400/10 blur-3xl"
          />
          <div className="flex items-center gap-3">
            <span className="flex size-11 items-center justify-center rounded-2xl bg-emerald-400 text-slate-950 shadow-lg shadow-emerald-950/30">
              <Dumbbell size={22} aria-hidden="true" />
            </span>
            <div>
              <p className="font-bold tracking-wide text-white">
                TREINO<span className="text-emerald-300">ABC</span>
              </p>
              <p className="text-[10px] font-semibold tracking-[0.2em] text-slate-400">
                PRO
              </p>
            </div>
          </div>

          <div className="mt-10 max-w-md lg:mt-0">
            <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-emerald-300/20 bg-emerald-300/10 px-3 py-1.5 text-xs font-medium text-emerald-200">
              <Sparkles size={14} aria-hidden="true" />
              Seu espaço de treino
            </p>
            <h2 className="text-3xl font-bold leading-tight text-white sm:text-4xl lg:text-5xl">
              Consistência.
              <br />
              Força.
              <br />
              <span className="text-emerald-300">Evolução.</span>
            </h2>
            <p className="mt-4 max-w-sm text-sm leading-6 text-slate-300 sm:text-base">
              Organize seus treinos, acompanhe cada conquista e siga avançando
              no seu ritmo.
            </p>
          </div>

          <div className="mt-8 hidden items-center gap-2 text-xs text-slate-400 lg:flex">
            <Activity size={15} className="text-emerald-300" aria-hidden="true" />
            <span>Um passo de cada vez. Um treino de cada vez.</span>
          </div>
        </div>

        <div className="flex flex-col justify-center p-6 sm:p-10 lg:p-12">
          <div className="mx-auto w-full max-w-sm">
            <p className="text-sm font-semibold text-emerald-300">
              {hasPreviousVisit
                ? "Bem-vindo de volta"
                : "Boas-vindas ao Treino ABC Pro"}
            </p>
            <h1 id="login-title" className="mt-2 text-3xl font-bold text-white">
              {hasPreviousVisit
                ? "Vamos treinar?"
                : "Seu próximo treino começa aqui"}
            </h1>
            <p className="mt-3 text-sm leading-6 text-slate-400">
              {hasPreviousVisit
                ? "Entre com sua conta Google para acessar suas fichas e continuar de onde parou."
                : "Monte sua rotina, explore fichas prontas e acompanhe sua evolução. Entre com Google para começar."}
            </p>

            {error && (
              <p
                role="alert"
                className="mt-6 rounded-xl border border-rose-400/30 bg-rose-400/10 p-3 text-sm text-rose-200"
              >
                {error}
              </p>
            )}

            <div className="mt-8">
              <Button
                variant="secondary"
                className="h-14 w-full border-white/15 bg-white text-slate-900 shadow-sm hover:bg-slate-100 focus-visible:ring-emerald-400"
                type="button"
                onClick={() => void handleGoogleSignIn()}
                disabled={isSigningIn}
              >
                <span className="flex items-center justify-center gap-3">
                  <GoogleMark />
                  <span>
                    {isSigningIn ? "Conectando..." : "Continuar com Google"}
                  </span>
                  {!isSigningIn && (
                    <ArrowRight
                      size={16}
                      className="text-slate-500"
                      aria-hidden="true"
                    />
                  )}
                </span>
              </Button>
              <p className="mt-4 text-center text-xs leading-5 text-slate-500">
                Sua conta é usada para manter seus treinos sincronizados com
                segurança.
              </p>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

function GoogleMark() {
  return (
    <svg
      aria-hidden="true"
      className="size-5 shrink-0"
      viewBox="0 0 48 48"
      role="img"
    >
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94a11.05 11.05 0 0 1-4.79 7.24l7.72 5.99c4.5-4.16 7.11-10.29 7.11-17.7Z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59A14.4 14.4 0 0 1 9.75 24c0-1.59.27-3.13.76-4.59l-7.98-6.19A23.9 23.9 0 0 0 0 24c0 3.86.92 7.52 2.56 10.78l7.97-6.19Z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.9-5.76l-7.72-5.99c-2.14 1.44-4.89 2.29-8.18 2.29-6.26 0-11.57-4.22-13.46-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z"
      />
    </svg>
  );
}

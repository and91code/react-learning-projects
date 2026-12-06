import { useState } from "react";
import { LogIn } from "lucide-react";
import { Dumbbell } from "lucide-react";
import { Button } from "../../../components/ui/button";
import { signInWithGoogle } from "../../../services/auth.service";
import { useAuthStore } from "../../../stores/useAuthStore";

export function LoginView() {
  const authStatus = useAuthStore((state) => state.status);
  const [error, setError] = useState("");
  const [isSigningIn, setIsSigningIn] = useState(false);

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
      <main className="flex min-h-screen items-center justify-center">
        <p role="status">Verificando sua sessão...</p>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <section
        aria-labelledby="login-title"
        className="w-full max-w-md space-y-5 rounded-xl border border-slate-700 bg-slate-900 p-6"
      >
        <div>
          <h1 id="login-title" className="flex items-center gap-3 text-2xl font-semibold text-white">
            <Dumbbell className="text-emerald-300" />
            Treino ABC Pro
          </h1>
          <p className="mt-2 text-slate-300">
            Realize login para iniciar.
          </p>
        </div>
        {error && (
          <p role="alert" className="text-sm text-red-300">
            {error}
          </p>
        )}
        <Button
          icon={<LogIn size={16} />}
          type="button"
          onClick={() => void handleGoogleSignIn()}
          disabled={isSigningIn}
        >
          {isSigningIn ? "Entrando..." : "Entrar com Google"}
        </Button>
      </section>
    </main>
  );
}

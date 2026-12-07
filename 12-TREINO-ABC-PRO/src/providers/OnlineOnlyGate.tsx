import { useEffect, useState, type ReactNode } from "react";
import { toast, Toaster } from "sonner";

export function OnlineOnlyGate({ children }: { children: ReactNode }) {
  const [isOnline, setOnline] = useState(
    () => typeof navigator === "undefined" || navigator.onLine,
  );

  useEffect(() => {
    const handleOffline = () => {
      setOnline(false);
      toast.error("Sem conexão com a internet", {
        description: "É necessária uma conexão para usar o aplicativo.",
      });
    };
    const handleOnline = () => {
      setOnline(true);
      toast.success("Conexão restabelecida");
    };

    window.addEventListener("offline", handleOffline);
    window.addEventListener("online", handleOnline);
    if (!navigator.onLine) handleOffline();

    return () => {
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("online", handleOnline);
    };
  }, []);

  return (
    <>
      <Toaster closeButton={false} duration={4000} position="bottom-right" richColors />
      {isOnline ? (
        children
      ) : (
        <main
          className="flex min-h-screen items-center justify-center px-6 text-center"
          role="alert"
        >
          <div className="max-w-md space-y-3">
            <h1 className="text-xl font-semibold text-white">
              Sem conexão com a internet
            </h1>
            <p className="text-sm text-slate-400">
              Conecte-se à internet para continuar. Nenhuma alteração é salva
              enquanto o aplicativo está offline.
            </p>
          </div>
        </main>
      )}
    </>
  );
}

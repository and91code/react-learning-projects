import {
  ClipboardList,
  Dumbbell,
  Home,
  Library,
  ListChecks,
  LogOut,
  Timer,
  UserRound,
} from "lucide-react";
import { Link, NavLink, Outlet } from "react-router-dom";
import { useState } from "react";
import { signOutCurrentUser } from "../../services/auth.service";
import { useAuthStore } from "../../stores/useAuthStore";

export function FirebasePageLayout() {
  const profile = useAuthStore((state) => state.profile);
  const [accountError, setAccountError] = useState("");

  const navClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-2 rounded-lg px-2 py-2 text-sm sm:px-3 ${isActive ? "bg-white/10 text-white" : "text-slate-300 hover:bg-white/5"}`;
  const navLabel = (label: string) => <span className="hidden md:inline">{label}</span>;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-white/10 bg-slate-950/95">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-3 py-3 sm:px-4 sm:py-4">
          <Link
            className="flex items-center gap-3"
            to="/"
            aria-label="Treino ABC Pro, início"
          >
            <span className="flex size-10 items-center justify-center rounded-xl bg-emerald-400 text-slate-950">
              <Dumbbell size={20} />
            </span>
            <span>
              <strong className="block tracking-wide">
                TREINO<span className="text-emerald-400">ABC</span>
              </strong>
              <small className="text-xs text-slate-400">ESPAÇO DE TREINO</small>
            </span>
          </Link>
          <nav
            className="order-3 flex w-full flex-wrap items-center justify-center gap-1 md:order-none md:w-auto md:flex-1"
            aria-label="Navegação principal"
          >
            <NavLink
              to="/"
              end
              className={navClass}
              aria-label="Início"
              title="Início"
            >
              <Home size={17} aria-hidden="true" />{navLabel("Início")}
            </NavLink>
            <NavLink
              to="/fichas"
              className={navClass}
              aria-label="Minhas fichas"
              title="Minhas fichas"
            >
              <ClipboardList size={17} aria-hidden="true" />{navLabel("Minhas fichas")}
            </NavLink>
            <NavLink
              to="/fichas-prontas"
              className={navClass}
              aria-label="Fichas prontas"
              title="Fichas prontas"
            >
              <Library size={17} aria-hidden="true" />{navLabel("Fichas prontas")}
            </NavLink>
            <NavLink
              to="/listas-musculares"
              className={navClass}
              aria-label="Listas musculares"
              title="Listas musculares"
            >
              <ListChecks size={17} aria-hidden="true" />{navLabel("Listas musculares")}
            </NavLink>
            <NavLink
              to="/treino-ativo"
              className={navClass}
              aria-label="Treino ativo"
              title="Treino ativo"
            >
              <Timer size={17} aria-hidden="true" />{navLabel("Treino ativo")}
            </NavLink>
          </nav>
          {profile && (
            <details className="relative order-2 md:order-none">
              <summary
                className="flex cursor-pointer list-none items-center gap-2 rounded-full p-1 text-left hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                aria-label="Abrir opções da conta"
              >
                <span className="hidden text-right sm:block">
                  <strong className="block max-w-36 truncate text-sm text-white">
                    {profile.name}
                  </strong>
                  <small className="block max-w-36 truncate text-xs text-slate-400">
                    {profile.email}
                  </small>
                </span>
                {profile.photoURL ? (
                  <img
                    className="size-10 rounded-full border border-white/10 object-cover"
                    src={profile.photoURL}
                    alt=""
                  />
                ) : (
                  <span className="flex size-10 items-center justify-center rounded-full bg-white/10 text-slate-300">
                    <UserRound size={20} aria-hidden="true" />
                  </span>
                )}
              </summary>
              <div className="absolute right-0 z-20 mt-2 w-52 rounded-xl border border-white/10 bg-slate-900 p-2 shadow-xl">
                <Link
                  className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-200 hover:bg-white/[0.06]"
                  to="/conta"
                  onClick={(event) => {
                    event.currentTarget.closest("details")?.removeAttribute("open");
                  }}
                >
                  <UserRound size={16} aria-hidden="true" /> Meu perfil
                </Link>
                <button
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-slate-200 hover:bg-white/[0.06]"
                  type="button"
                  onClick={() => {
                    setAccountError("");
                    void signOutCurrentUser().catch((reason: unknown) => {
                      setAccountError(
                        reason instanceof Error ? reason.message : "Não foi possível sair da conta.",
                      );
                    });
                  }}
                >
                  <LogOut size={16} aria-hidden="true" />
                  <span className="sr-only sm:not-sr-only">Sair</span>
                </button>
                {accountError && <p role="alert" className="p-2 text-xs text-rose-300">{accountError}</p>}
              </div>
            </details>
          )}
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <Outlet />
      </main>
    </div>
  );
}

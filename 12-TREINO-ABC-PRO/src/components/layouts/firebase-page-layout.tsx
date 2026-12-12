import {
  ClipboardList,
  Dumbbell,
  Ellipsis,
  Home,
  Library,
  ListChecks,
  LogOut,
  Moon,
  Sun,
  Timer,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { signOutCurrentUser } from "../../services/auth.service";
import { useAuthStore } from "../../stores/useAuthStore";
import { Button } from "../ui/button";
import { ProfileAvatar } from "../ui/profile-avatar";

const THEME_STORAGE_KEY = "treino-abc-pro-theme";
type Theme = "dark" | "light";

const navigationItems: {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
}[] = [
  { to: "/", label: "Início", icon: Home, end: true },
  { to: "/fichas", label: "Minhas fichas", icon: ClipboardList },
  { to: "/fichas-prontas", label: "Fichas prontas", icon: Library },
  { to: "/listas-musculares", label: "Listas musculares", icon: ListChecks },
  { to: "/exercicios", label: "Exercícios", icon: Dumbbell },
  { to: "/treino-ativo", label: "Treino ativo", icon: Timer },
];

function NavigationLinks() {
  return (
    <nav
      className="mx-auto hidden w-full max-w-7xl items-center px-4 py-2 lg:flex lg:px-8"
      aria-label="Navegação principal"
    >
      <div className="flex items-center justify-start gap-1">
        {navigationItems.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            aria-label={label}
            title={label}
            className={({ isActive }) =>
              `flex items-center gap-2 rounded-lg px-2 py-2 text-sm sm:px-3 ${
                isActive
                  ? "bg-white/10 text-white"
                  : "text-slate-300 hover:bg-white/5"
              }`
            }
          >
            <Icon size={18} aria-hidden="true" />
            <span>{label}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  );
}

function MobileNavigation() {
  const [isMenuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const location = useLocation();

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!isMenuOpen) return;

    menuRef.current?.querySelector<HTMLElement>("a")?.focus();
    const handlePointerDown = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        !menuRef.current?.contains(event.target) &&
        !menuButtonRef.current?.contains(event.target)
      ) {
        setMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setMenuOpen(false);
      menuButtonRef.current?.focus();
    };
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isMenuOpen]);

  const primaryItems = [
    { to: "/", label: "Início", icon: Home, end: true },
    { to: "/treino-ativo", label: "Treino ativo", icon: Timer },
    { to: "/fichas", label: "Minhas fichas", icon: ClipboardList },
  ];
  const secondaryItems = [
    { to: "/fichas-prontas", label: "Fichas prontas", icon: Library },
    { to: "/listas-musculares", label: "Listas musculares", icon: ListChecks },
    { to: "/exercicios", label: "Exercícios", icon: Dumbbell },
  ];

  return (
    <nav
      className="fixed inset-x-0 -bottom-1 z-40 border-t border-white/10 bg-slate-950/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_rgba(0,0,0,0.28)] backdrop-blur lg:hidden"
      aria-label="Navegação mobile"
    >
      <div className="mx-auto grid w-full max-w-2xl grid-cols-4 gap-1 px-2 py-3">
        {primaryItems.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            aria-label={label}
            title={label}
            className={({ isActive }) =>
              `flex h-12 min-h-12 min-w-12 items-center justify-center rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                isActive
                  ? "bg-emerald-400/15 text-emerald-300"
                  : "text-slate-300 hover:bg-white/5"
              }`
            }
          >
            <Icon size={18} aria-hidden="true" />
          </NavLink>
        ))}
        <button
          ref={menuButtonRef}
          type="button"
          className="flex h-12 min-h-12 min-w-12 items-center justify-center rounded-xl text-slate-300 transition-colors hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
          aria-label="Mais destinos"
          title="Mais destinos"
          aria-haspopup="dialog"
          aria-expanded={isMenuOpen}
          aria-controls="mobile-secondary-navigation"
          onClick={() => setMenuOpen((open) => !open)}
        >
          <Ellipsis size={20} aria-hidden="true" />
          <span className="sr-only">Mais destinos</span>
        </button>
      </div>
      <div
        ref={menuRef}
        id="mobile-secondary-navigation"
        className={
          isMenuOpen
            ? "absolute right-3 bottom-full mb-2 w-60 rounded-2xl border border-white/10 bg-slate-900 p-2 shadow-2xl"
            : "hidden"
        }
        role="dialog"
        aria-label="Mais destinos"
        hidden={!isMenuOpen}
      >
        {secondaryItems.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex min-h-11 items-center gap-3 rounded-xl px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                isActive
                  ? "bg-emerald-400/15 text-emerald-300"
                  : "text-slate-200 hover:bg-white/6"
              }`
            }
          >
            <Icon size={17} aria-hidden="true" />
            {label}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}

export function FirebasePageLayout() {
  const profile = useAuthStore((state) => state.profile);
  const [theme, setTheme] = useState<Theme>("dark");
  const [themeLoaded, setThemeLoaded] = useState(false);
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    try {
      if (window.localStorage.getItem(THEME_STORAGE_KEY) === "light") {
        setTheme("light");
      }
    } catch (reason) {
      setActionError(
        reason instanceof Error
          ? reason.message
          : "Não foi possível carregar a preferência de tema.",
      );
    }
    setThemeLoaded(true);
  }, []);

  useEffect(() => {
    if (!themeLoaded) return;
    document.documentElement.dataset.theme = theme;
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch (reason) {
      setActionError(
        reason instanceof Error
          ? reason.message
          : "Não foi possível salvar a preferência de tema.",
      );
    }
  }, [theme, themeLoaded]);

  const handleSignOut = async () => {
    setActionError("");
    try {
      await signOutCurrentUser();
    } catch (reason) {
      setActionError(
        reason instanceof Error
          ? reason.message
          : "Não foi possível sair da conta.",
      );
    }
  };

  const toggleTheme = () => {
    setActionError("");
    setTheme((currentTheme) => (currentTheme === "dark" ? "light" : "dark"));
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-white/10 bg-slate-950/95">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-3 py-3 sm:px-4 sm:py-4">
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
          <div className="flex items-center gap-1 sm:gap-2">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={
                theme === "dark" ? "Ativar tema claro" : "Ativar tema escuro"
              }
              title={
                theme === "dark" ? "Ativar tema claro" : "Ativar tema escuro"
              }
              icon={
                theme === "dark" ? (
                  <Sun size={18} aria-hidden="true" />
                ) : (
                  <Moon size={18} aria-hidden="true" />
                )
              }
              onClick={toggleTheme}
            >
              Alternar tema
            </Button>
            {profile && (
              <Link
                className="flex items-center gap-2 rounded-full p-1 text-left hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                to="/conta"
                aria-label={`Conta de ${profile.name}`}
                title="Minha conta"
              >
                <span className="hidden max-w-36 truncate text-sm font-semibold text-white sm:block">
                  {profile.name}
                </span>
                <ProfileAvatar
                  key={profile.photoURL ?? "no-profile-photo"}
                  photoURL={profile.photoURL}
                />
              </Link>
            )}
            <Button
              type="button"
              variant="ghost"
              size="sm"
              aria-label="Sair da conta"
              title="Sair da conta"
              icon={<LogOut size={16} aria-hidden="true" />}
              onClick={() => void handleSignOut()}
            >
              Sair
            </Button>
          </div>
        </div>
        {actionError && (
          <p
            role="alert"
            className="mx-auto max-w-7xl px-4 pb-3 text-right text-xs text-rose-300"
          >
            {actionError}
          </p>
        )}
      </header>
      <NavigationLinks />
      <main className="mx-auto max-w-7xl px-4 pt-8 pb-24 sm:px-6 lg:pb-8 lg:px-8">
        <Outlet />
      </main>
      <MobileNavigation />
    </div>
  );
}

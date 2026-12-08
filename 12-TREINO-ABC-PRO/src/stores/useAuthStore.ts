import { create } from "zustand";
import type { User } from "firebase/auth";
import type { UserProfile } from "../schemas/fitness.schemas";

export type AuthStatus =
  | "loading"
  | "unauthenticated"
  | "needs_profile"
  | "authenticated"
  | "error";

type AuthState = {
  status: AuthStatus;
  user: User | null;
  profile: UserProfile | null;
  error: string;
  setLoading: () => void;
  setUnauthenticated: () => void;
  setNeedsProfile: (user: User) => void;
  setAuthenticated: (user: User, profile: UserProfile) => void;
  setError: (error: string) => void;
  reset: () => void;
};

export const useAuthStore = create<AuthState>((set) => ({
  status: "loading",
  user: null,
  profile: null,
  error: "",
  setLoading: () => set({ status: "loading", error: "" }),
  setUnauthenticated: () =>
    set({
      status: "unauthenticated",
      user: null,
      profile: null,
      error: "",
    }),
  setNeedsProfile: (user) =>
    set({
      status: "needs_profile",
      user,
      profile: null,
      error: "",
    }),
  setAuthenticated: (user, profile) =>
    set({
      status: "authenticated",
      user,
      profile,
      error: "",
    }),
  setError: (error) =>
    set({
      status: "error",
      error,
    }),
  reset: () =>
    set({
      status: "loading",
      user: null,
      profile: null,
      error: "",
    }),
}));

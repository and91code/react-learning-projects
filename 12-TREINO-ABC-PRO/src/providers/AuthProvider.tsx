import { useEffect, type ReactNode } from "react";
import { getFirebaseServices } from "../config/firebase";
import { getUserProfile } from "../repositories/user.repository";
import { observeAuthentication } from "../services/auth.service";
import { useAuthStore } from "../stores/useAuthStore";

export function AuthProvider({ children }: { children: ReactNode }) {
  const setAuthenticated = useAuthStore((state) => state.setAuthenticated);
  const setError = useAuthStore((state) => state.setError);
  const setLoading = useAuthStore((state) => state.setLoading);
  const setNeedsProfile = useAuthStore((state) => state.setNeedsProfile);
  const setUnauthenticated = useAuthStore(
    (state) => state.setUnauthenticated,
  );

  useEffect(() => {
    let active = true;
    let authChangeId = 0;
    let unsubscribe: (() => void) | undefined;

    try {
      const { db } = getFirebaseServices();
      unsubscribe = observeAuthentication(
        (user) => {
          const currentAuthChangeId = ++authChangeId;

          if (!user) {
            setUnauthenticated();
            return;
          }

          setLoading();
          void getUserProfile(db, user.uid)
            .then((profile) => {
              if (!active || currentAuthChangeId !== authChangeId) {
                return;
              }

              if (profile) {
                setAuthenticated(user, profile);
              } else {
                setNeedsProfile(user);
              }
            })
            .catch((reason: unknown) => {
              if (!active || currentAuthChangeId !== authChangeId) {
                return;
              }

              setError(
                reason instanceof Error
                  ? reason.message
                  : "Unable to load the user profile.",
              );
            });
        },
        (error) => {
          if (active) {
            setError(error.message);
          }
        },
      );
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Unable to initialize Firebase.",
      );
    }

    return () => {
      active = false;
      authChangeId += 1;
      unsubscribe?.();
    };
  }, [
    setAuthenticated,
    setError,
    setLoading,
    setNeedsProfile,
    setUnauthenticated,
  ]);

  return children;
}

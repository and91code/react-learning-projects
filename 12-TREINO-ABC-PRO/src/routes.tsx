import { Navigate, Route, Routes } from "react-router-dom";
import { FirebasePageLayout } from "./components/layouts/firebase-page-layout";
import { useAuthStore } from "./stores/useAuthStore";
import { OnlineOnlyGate } from "./providers/OnlineOnlyGate";
import { LoginView } from "./views/auth/login";
import { ProfileSetupView } from "./views/auth/profile-setup";
import { ActiveWorkoutView } from "./views/active-workout";
import { WorkoutSheetEditorView, WorkoutSheetsView } from "./views/workout-sheets";
import { HomeView } from "./views/home";
import { PresetCatalogView } from "./views/preset-catalog";
import { MuscleListCatalogView } from "./views/muscle-list-catalog";
import { AccountView } from "./views/account";
import { ActivityDetailsView } from "./views/activity-details";
import { ExerciseCatalogView } from "./views/exercise-catalog";
import { ExerciseEditorView } from "./views/exercise-editor";

export function AppRoutes() {
  const authStatus = useAuthStore((state) => state.status);
  const authError = useAuthStore((state) => state.error);

  if (authStatus !== "authenticated") {
    if (authStatus === "loading") {
      return (
        <main className="flex min-h-screen items-center justify-center">
          <p role="status">Verificando sua sessão...</p>
        </main>
      );
    }

    if (authStatus === "error") {
      return (
        <main className="flex min-h-screen items-center justify-center px-4">
          <p role="alert" className="max-w-xl text-red-300">
            Não foi possível validar sua sessão: {authError}
          </p>
        </main>
      );
    }

    return (
      <Routes>
        <Route
          path="/login"
          element={
            authStatus === "needs_profile" ? (
              <Navigate to="/profile/setup" replace />
            ) : (
              <LoginView />
            )
          }
        />
        <Route
          path="/profile/setup"
          element={
            authStatus === "needs_profile" ? (
              <ProfileSetupView />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />
        <Route
          path="*"
          element={
            <Navigate
              to={authStatus === "needs_profile" ? "/profile/setup" : "/login"}
              replace
            />
          }
        />
      </Routes>
    );
  }

  return (
    <OnlineOnlyGate>
      <Routes>
        <Route element={<FirebasePageLayout />}>
          <Route path="/" element={<HomeView />} />
          <Route path="/fichas" element={<WorkoutSheetsView />} />
          <Route path="/fichas/nova" element={<WorkoutSheetEditorView />} />
          <Route path="/fichas/:sheetId/editar" element={<WorkoutSheetEditorView />} />
          <Route path="/fichas-prontas" element={<PresetCatalogView />} />
          <Route path="/listas-musculares" element={<MuscleListCatalogView />} />
          <Route path="/exercicios" element={<ExerciseCatalogView />} />
          <Route path="/exercicios/novo" element={<ExerciseEditorView />} />
          <Route path="/exercicios/:exerciseId/editar" element={<ExerciseEditorView />} />
          <Route path="/treino-ativo" element={<ActiveWorkoutView />} />
          <Route path="/atividades/nova" element={<Navigate to="/" replace />} />
          <Route path="/conta" element={<AccountView />} />
          <Route path="/atividades/:activityId" element={<ActivityDetailsView />} />
          <Route path="/treinos" element={<Navigate to="/fichas" replace />} />
          <Route
            path="/treinos/:workoutId"
            element={<Navigate to="/fichas" replace />}
          />
          <Route
            path="/treino-em-andamento"
            element={<Navigate to="/treino-ativo" replace />}
          />
          <Route path="/historico" element={<Navigate to="/fichas" replace />} />
          <Route path="*" element={<Navigate to="/fichas" replace />} />
        </Route>
      </Routes>
    </OnlineOnlyGate>
  );
}

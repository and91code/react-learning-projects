import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import type { User } from "firebase/auth";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import type { DailyCheckin, UserProfile } from "../../schemas/fitness.schemas";
import { useAuthStore } from "../../stores/useAuthStore";

const mocks = vi.hoisted(() => ({
  loadHomeData: vi.fn(),
  listActivityLogsForDate: vi.fn(),
  updateWeeklyGoal: vi.fn(),
}));

vi.mock("../../config/firebase", () => ({
  getFirebaseServices: () => ({ db: {} }),
}));

vi.mock("../../services/home.service", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../services/home.service")>()),
  loadHomeData: mocks.loadHomeData,
}));

vi.mock("../../repositories/activity.repository", async (importOriginal) => ({
  ...(await importOriginal<
    typeof import("../../repositories/activity.repository")
  >()),
  listActivityLogsForDate: mocks.listActivityLogsForDate,
}));

vi.mock("../../services/profile.service", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../services/profile.service")>()),
  updateWeeklyGoal: mocks.updateWeeklyGoal,
}));

import { HomeView } from "./index";
import { getLocalDateKey } from "../../services/activity.service";

const userProfile: UserProfile = {
  uid: "user-1",
  name: "Alex",
  email: "alex@example.com",
  photoURL: null,
  weeklyGoal: 4,
  createdAt: "2026-12-01T10:00:00.000Z",
};

function renderHome() {
  return render(
    <MemoryRouter>
      <HomeView />
    </MemoryRouter>,
  );
}

describe("HomeView", () => {
  afterEach(cleanup);

  beforeEach(() => {
    vi.clearAllMocks();
    useAuthStore.setState({
      status: "authenticated",
      user: { uid: "user-1" } as User,
      profile: userProfile,
      error: "",
    });
    const today = new Date();
    const dateKey = getLocalDateKey(today);
    const checkin: DailyCheckin = {
      id: `user-1_${dateKey}`,
      userId: "user-1",
      dateKey,
      activitiesCount: 1,
      activityTypes: ["MUSCULACAO"],
      lastUpdatedAt: today.toISOString(),
    };
    mocks.loadHomeData.mockResolvedValue({
      activeWorkout: null,
      checkins: [checkin],
      presetSheets: [],
    });
    mocks.listActivityLogsForDate.mockResolvedValue([
      {
        id: "activity-1",
        userId: "user-1",
        type: "MUSCULACAO",
        title: "Treino A",
        executedAt: today.toISOString(),
        dateKey,
        summaryMetrics: { completedExercises: 3 },
      },
    ]);
    mocks.updateWeeklyGoal.mockResolvedValue({
      ...userProfile,
      weeklyGoal: 5,
    });
  });

  it("shows the dashboard and loads activity details for the selected date", async () => {
    renderHome();

    expect(await screen.findByRole("heading", { name: "Olá, Alex" })).toBeInTheDocument();
    expect(screen.getByText("Nenhum treino ativo")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Registrar atividade" }),
    ).toBeInTheDocument();

    const calendarDay = screen.getByRole("button", {
      name: /1 atividades: Musculação/,
    });
    calendarDay.focus();
    fireEvent.click(calendarDay);

    expect(await screen.findByRole("dialog")).toBeInTheDocument();
    expect(await screen.findByText("Treino A")).toBeInTheDocument();
    const dialog = screen.getByRole("dialog");
    const closeButton = screen.getByRole("button", {
      name: "Fechar atividades do dia",
    });
    expect(closeButton).not.toHaveTextContent("Fechar atividades do dia");
    expect(closeButton).toHaveFocus();
    expect(screen.getByRole("link", { name: "Visualizar registro" })).toHaveAttribute(
      "href",
      "/atividades/activity-1",
    );
    fireEvent.keyDown(dialog, { key: "Tab", shiftKey: true });
    expect(screen.getByRole("link", { name: "Visualizar registro" })).toHaveFocus();
    fireEvent.keyDown(dialog, { key: "Tab" });
    expect(closeButton).toHaveFocus();
    fireEvent.keyDown(dialog, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(calendarDay).toHaveFocus();
    await waitFor(() => {
      expect(mocks.listActivityLogsForDate).toHaveBeenCalledWith(
        {},
        "user-1",
        expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
      );
    });
  });

  it("persists weekly-goal changes through the profile service", async () => {
    renderHome();

    fireEvent.change(await screen.findByLabelText("Meta (dias por semana)"), {
      target: { value: "5" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Atualizar" }));

    await waitFor(() => {
      expect(mocks.updateWeeklyGoal).toHaveBeenCalledWith(
        {},
        "user-1",
        5,
      );
    });
  });
});

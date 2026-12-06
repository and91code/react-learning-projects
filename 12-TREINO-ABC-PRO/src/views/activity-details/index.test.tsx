import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getActivityLog: vi.fn(),
}));

vi.mock("../../config/firebase", () => ({
  getFirebaseServices: () => ({ db: {} }),
}));

vi.mock("../../repositories/activity.repository", () => ({
  getActivityLog: mocks.getActivityLog,
}));

vi.mock("../../stores/useAuthStore", () => ({
  useAuthStore: <T,>(selector: (state: { user: { uid: string } }) => T) =>
    selector({ user: { uid: "user-1" } }),
}));

import { ActivityDetailsView } from ".";

function renderActivityDetails() {
  return render(
    <MemoryRouter initialEntries={["/atividades/activity-1"]}>
      <Routes>
        <Route path="/atividades/:activityId" element={<ActivityDetailsView />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("ActivityDetailsView", () => {
  afterEach(cleanup);

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("shows cardio details from the stored summary as read-only data", async () => {
    mocks.getActivityLog.mockResolvedValue({
      id: "activity-1",
      userId: "user-1",
      type: "CARDIO",
      title: "Corrida",
      executedAt: "2026-12-06T12:30:00.000Z",
      dateKey: "2026-12-06",
      summaryMetrics: { durationMinutes: 30, distanceKm: 5.2 },
    });

    renderActivityDetails();

    expect(await screen.findByRole("heading", { name: "Corrida" })).toBeInTheDocument();
    expect(screen.getByText("Cardio")).toBeInTheDocument();
    expect(screen.getByText("30 min")).toBeInTheDocument();
    expect(screen.getByText("5.2 km")).toBeInTheDocument();
    expect(screen.getAllByRole("definition")).toHaveLength(2);
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });

  it("identifies a one-off activity and displays its stored title and metrics", async () => {
    mocks.getActivityLog.mockResolvedValue({
      id: "activity-1",
      userId: "user-1",
      type: "AVULSA",
      title: "Natação",
      executedAt: "2026-12-06T12:30:00.000Z",
      dateKey: "2026-12-06",
      summaryMetrics: { durationMinutes: 45, notes: "Treino leve" },
    });

    renderActivityDetails();

    expect(await screen.findByRole("heading", { name: "Natação" })).toBeInTheDocument();
    expect(screen.getByText("Atividade avulsa")).toBeInTheDocument();
    expect(screen.getByText("45 min")).toBeInTheDocument();
    expect(screen.getByText("Treino leve")).toBeInTheDocument();
  });

  it("shows the recorded exercise summary for strength training", async () => {
    mocks.getActivityLog.mockResolvedValue({
      id: "activity-1",
      userId: "user-1",
      type: "MUSCULACAO",
      title: "Ficha A - Peito",
      executedAt: "2026-12-06T12:30:00.000Z",
      dateKey: "2026-12-06",
      summaryMetrics: { completedExercises: 3, totalExercises: 4 },
    });

    renderActivityDetails();

    expect(await screen.findByRole("heading", { name: "Ficha A - Peito" })).toBeInTheDocument();
    expect(screen.getByText("Exercícios concluídos")).toBeInTheDocument();
    expect(screen.getByText("3")).toBeInTheDocument();
    expect(
      screen.getByText(/detalhes individuais não foram armazenados/),
    ).toBeInTheDocument();
  });
});

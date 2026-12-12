import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ActiveWorkout } from "../../schemas/fitness.schemas";
import { ActiveWorkoutView } from ".";

const mocks = vi.hoisted(() => ({
  deleteActiveWorkout: vi.fn(),
  getActiveWorkout: vi.fn(),
  saveActiveWorkout: vi.fn(),
  completeWorkoutSession: vi.fn(),
  user: { uid: "user-1" },
}));

vi.mock("../../config/firebase", () => ({
  getFirebaseServices: () => ({ db: {} }),
}));

vi.mock("../../repositories/active-workout.repository", () => mocks);

vi.mock("../../services/activity.service", () => ({
  completeWorkoutSession: mocks.completeWorkoutSession,
}));

vi.mock("../../stores/useAuthStore", () => ({
  useAuthStore: <T,>(selector: (state: { user: { uid: string } }) => T) =>
    selector({ user: mocks.user }),
}));

const activeWorkout: ActiveWorkout = {
  userId: "user-1",
  sourceType: "CUSTOM_SHEET",
  sourceId: "sheet-1",
  title: "Push Plan",
  lists: [
    {
      id: "list-a",
      title: "Peito e ombros",
      muscleTags: ["PEITO"],
      exercises: [
        {
          id: "exercise-1",
          name: "Supino Reto",
          muscleGroup: "PEITO",
          sets: 4,
          reps: "8-12",
          weightKg: 40,
        },
      ],
    },
  ],
  currentListIndex: 0,
  executionProgress: {},
  activatedAt: "2026-12-05T10:00:00.000Z",
  updatedAt: "2026-12-05T10:00:00.000Z",
};

function renderView() {
  return render(
    <MemoryRouter>
      <ActiveWorkoutView />
    </MemoryRouter>,
  );
}

describe("ActiveWorkoutView", () => {
  afterEach(cleanup);

  beforeEach(() => {
    vi.clearAllMocks();
    mocks.deleteActiveWorkout.mockResolvedValue(undefined);
    mocks.getActiveWorkout.mockResolvedValue(activeWorkout);
    mocks.saveActiveWorkout.mockResolvedValue(undefined);
    mocks.completeWorkoutSession.mockResolvedValue({
      activeWorkout,
      activityLog: {
        userId: "user-1",
        type: "MUSCULACAO",
        title: "Push Plan - Peito e ombros",
        executedAt: "2026-12-05T10:00:00.000Z",
        dateKey: "2026-12-05",
        summaryMetrics: { completedExercises: 0, totalExercises: 1 },
      },
    });
  });

  it("restores list progress returned by the remote active-workout document", async () => {
    mocks.getActiveWorkout.mockResolvedValueOnce({
      ...activeWorkout,
      executionProgress: {
        "list-a": {
          completedExerciseIds: ["exercise-1"],
          sessionOverrides: {},
          startedAt: "2026-12-05T10:01:00.000Z",
        },
      },
    });

    renderView();

    expect(
      await screen.findByRole("checkbox", {
        name: "Marcar Supino Reto como concluído",
      }),
    ).toBeChecked();
    expect(screen.getByText("1/1 concluídos")).toBeInTheDocument();
  });

  it("links to the editable source sheet without changing the active snapshot", async () => {
    renderView();

    expect(
      await screen.findByRole("link", { name: "Consultar ficha" }),
    ).toHaveAttribute("href", "/fichas/sheet-1/editar");
  });

  it("does not offer the custom-sheet editor for a preset snapshot", async () => {
    mocks.getActiveWorkout.mockResolvedValueOnce({
      ...activeWorkout,
      sourceType: "PRESET_SHEET",
    });

    renderView();

    await screen.findByRole("heading", { name: /Ficha: Push Plan/ });
    expect(
      screen.queryByRole("link", { name: "Consultar ficha" }),
    ).not.toBeInTheDocument();
  });

  it("shows other lists in read-only mode below the active list", async () => {
    const secondList = {
      ...activeWorkout.lists[0],
      id: "list-b",
      title: "Treino B",
      exercises: [
        {
          ...activeWorkout.lists[0].exercises[0],
          id: "exercise-b",
          name: "Remada",
          muscleGroup: "COSTAS" as const,
        },
      ],
    };
    mocks.getActiveWorkout.mockResolvedValueOnce({
      ...activeWorkout,
      lists: [activeWorkout.lists[0], secondList],
    });

    renderView();

    expect(await screen.findByText("Em andamento")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Outras listas da ficha" })).toBeInTheDocument();
    expect(screen.getByText("Remada")).toBeInTheDocument();
    expect(
      screen.queryByRole("checkbox", { name: "Marcar Remada como concluído" }),
    ).not.toBeInTheDocument();
  });

  it("uses a responsive two-column field grid with the required reading order", async () => {
    renderView();

    const sets = await screen.findByLabelText("Séries");
    const grid = sets.parentElement?.parentElement;
    expect(grid).toHaveClass("grid-cols-2", "lg:grid-cols-3");
    expect(screen.getByLabelText("Carga (kg)")).toBeInTheDocument();
    expect(screen.getByLabelText("Repetições")).toBeInTheDocument();
  });

  it("counts completed exercises, collapses the finished list, and allows it to reopen", async () => {
    mocks.getActiveWorkout.mockResolvedValueOnce({
      ...activeWorkout,
      lists: [
        {
          ...activeWorkout.lists[0],
          exercises: [
            activeWorkout.lists[0].exercises[0],
            {
              id: "exercise-2",
              name: "Supino Inclinado",
              muscleGroup: "PEITO",
              sets: 3,
              reps: "10-12",
              weightKg: 30,
            },
            {
              id: "exercise-3",
              name: "Crucifixo",
              muscleGroup: "PEITO",
              sets: 3,
              reps: "10-12",
              weightKg: 20,
            },
          ],
        },
      ],
    });

    renderView();

    await screen.findByRole("checkbox", {
      name: "Marcar Supino Reto como concluído",
    });
    expect(screen.getByText("0/3 concluídos")).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("checkbox", {
        name: "Marcar Supino Reto como concluído",
      }),
    );
    await waitFor(() => {
      expect(mocks.saveActiveWorkout).toHaveBeenCalledTimes(1);
    });
    fireEvent.click(
      screen.getByRole("checkbox", {
        name: "Marcar Supino Inclinado como concluído",
      }),
    );
    await waitFor(() => expect(screen.getByText("2/3 concluídos")).toBeInTheDocument());
    fireEvent.click(
      screen.getByRole("checkbox", {
        name: "Marcar Crucifixo como concluído",
      }),
    );

    expect(await screen.findByText("3/3 concluídos")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Expandir lista Peito e ombros" }),
    ).toBeInTheDocument();
    expect(mocks.completeWorkoutSession).not.toHaveBeenCalled();
    fireEvent.click(
      screen.getByRole("button", { name: "Expandir lista Peito e ombros" }),
    );
    expect(
      screen.getByRole("button", { name: "Expandir detalhes de Supino Reto" }),
    ).toBeInTheDocument();
  });

  it("saves exercise completion remotely and only then confirms it", async () => {
    renderView();

    const checkbox = await screen.findByRole("checkbox", {
      name: "Marcar Supino Reto como concluído",
    });
    fireEvent.click(checkbox);

    await waitFor(() => {
      expect(mocks.saveActiveWorkout).toHaveBeenCalledWith(
        {},
        expect.objectContaining({
          executionProgress: {
            "list-a": expect.objectContaining({
              completedExerciseIds: ["exercise-1"],
              sessionOverrides: {},
            }),
          },
        }),
      );
    });
    await waitFor(() => expect(checkbox).toBeChecked());
  });

  it("reverts a completion checkbox and reports a remote write failure", async () => {
    mocks.saveActiveWorkout.mockRejectedValueOnce(new Error("Connection lost"));
    renderView();

    const checkbox = await screen.findByRole("checkbox", {
      name: "Marcar Supino Reto como concluído",
    });
    fireEvent.click(checkbox);

    expect(await screen.findByRole("alert")).toHaveTextContent("Connection lost");
    await waitFor(() => {
      expect(mocks.saveActiveWorkout).toHaveBeenCalledTimes(1);
      expect(
        screen.getByRole("checkbox", {
          name: "Marcar Supino Reto como concluído",
        }),
      ).not.toBeChecked();
    });
  });

  it("stores edited load and repetitions in Firestore execution progress", async () => {
    renderView();

    const load = (await screen.findByLabelText("Carga (kg)")) as HTMLInputElement;
    const reps = screen.getByLabelText("Repetições") as HTMLSelectElement;
    expect(reps.tagName).toBe("SELECT");
    expect([...reps.options].map((option) => option.value)).toEqual([
      "6",
      "8",
      "10",
      "12",
    ]);
    expect(reps.value).toBe("10");
    fireEvent.change(load, { target: { value: "42.5" } });
    fireEvent.change(reps, { target: { value: "12" } });
    fireEvent.blur(reps);

    await waitFor(() => {
      expect(mocks.saveActiveWorkout).toHaveBeenCalledWith(
        {},
        expect.objectContaining({
          executionProgress: {
            "list-a": expect.objectContaining({
              sessionOverrides: {
                "exercise-1": { weightKg: 42.5, reps: "12" },
              },
            }),
          },
        }),
      );
    });
  });

  it("completes the current list and confirms the next list to the user", async () => {
    renderView();

    fireEvent.click(
      await screen.findByRole("button", { name: "Concluir lista" }),
    );

    await waitFor(() => {
      expect(mocks.completeWorkoutSession).toHaveBeenCalledWith(
        {},
        "user-1",
      );
    });

  });

  it("deletes the active workout when the user cancels it", async () => {
    renderView();

    fireEvent.click(await screen.findByRole("button", { name: "Cancelar treino" }));

    await waitFor(() => {
      expect(mocks.deleteActiveWorkout).toHaveBeenCalledWith({}, "user-1");
    });
    expect(await screen.findByText("Nenhum treino ativo")).toBeInTheDocument();
  });

  it("keeps the active workout and reports an error if cancellation fails", async () => {
    mocks.deleteActiveWorkout.mockRejectedValueOnce(
      new Error("Could not cancel workout"),
    );
    renderView();

    fireEvent.click(await screen.findByRole("button", { name: "Cancelar treino" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Could not cancel workout",
    );
    expect(screen.getByRole("heading", { name: "Push Plan" })).toBeInTheDocument();
  });

  it("reports a completion failure without claiming success", async () => {
    mocks.completeWorkoutSession.mockRejectedValueOnce(
      new Error("Could not save completion"),
    );
    renderView();

    fireEvent.click(
      await screen.findByRole("button", { name: "Concluir Treino" }),
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Could not save completion",
    );
  });
});

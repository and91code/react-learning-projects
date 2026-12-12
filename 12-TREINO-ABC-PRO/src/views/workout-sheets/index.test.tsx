import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ExerciseCatalogPicker, WorkoutSheetEditorView, WorkoutSheetsView } from ".";
import { exerciseCatalog } from "../../data/exercise-catalog";
import { MuscleGroupEnum } from "../../schemas/fitness.schemas";

const mocks = vi.hoisted(() => ({
  listWorkoutSheets: vi.fn(),
  getWorkoutSheet: vi.fn(),
  createWorkoutSheet: vi.fn(),
  updateWorkoutSheet: vi.fn(),
  deleteWorkoutSheet: vi.fn(),
  listPersonalExercises: vi.fn(),
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
  user: { uid: "user-1" },
}));

vi.mock("../../config/firebase", () => ({
  getFirebaseServices: () => ({ db: {} }),
}));

vi.mock("../../repositories/workout-sheet.repository", () => mocks);

vi.mock("../../repositories/personal-exercise.repository", () => ({
  listPersonalExercises: mocks.listPersonalExercises,
}));

vi.mock("sonner", () => ({
  toast: {
    success: mocks.toastSuccess,
    error: mocks.toastError,
  },
}));

vi.mock("../../stores/useAuthStore", () => ({
  useAuthStore: <T,>(selector: (state: { user: { uid: string } }) => T) =>
    selector({ user: mocks.user }),
}));

describe("WorkoutSheetsView", () => {
  afterEach(cleanup);

  beforeEach(() => {
    vi.clearAllMocks();
    window.sessionStorage.clear();
    mocks.listWorkoutSheets.mockResolvedValue([]);
    mocks.getWorkoutSheet.mockResolvedValue(null);
    mocks.listPersonalExercises.mockResolvedValue([]);
    mocks.createWorkoutSheet.mockImplementation(
      async (_db: unknown, sheet: Record<string, unknown>) => ({
        ...sheet,
        id: "sheet-1",
      }),
    );
  });

  it("filters legacy sheets and provides the same actions in card and table views", async () => {
    mocks.listWorkoutSheets.mockResolvedValueOnce([
      {
        id: "legacy-sheet",
        userId: "user-1",
        title: "Plano antigo",
        lists: [
          {
            id: "legacy-list",
            title: "Peito",
            muscleTags: ["PEITO"],
            exercises: [
              {
                id: "exercise-a",
                name: "Supino reto",
                muscleGroup: "PEITO",
                sets: 3,
                reps: "8-12",
                weightKg: 20,
              },
            ],
          },
        ],
        createdAt: "2026-12-01T10:00:00.000Z",
        updatedAt: "2026-12-01T10:00:00.000Z",
      },
    ]);

    render(
      <MemoryRouter initialEntries={["/fichas"]}>
        <Routes>
          <Route path="/fichas" element={<WorkoutSheetsView />} />
          <Route path="/fichas/:sheetId/editar" element={<WorkoutSheetEditorView />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(await screen.findByText(/Pendente de classificação/)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Nível"), {
      target: { value: "MEDIO" },
    });
    expect(screen.getByText("Nenhuma ficha corresponde aos filtros.")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Nível"), {
      target: { value: "ALL" },
    });
    fireEvent.click(
      screen.getByRole("button", {
        name: "Visualização em cards; alternar para tabela",
      }),
    );
    expect(screen.getByRole("columnheader", { name: "Tags" })).toBeInTheDocument();
    expect(screen.getAllByText("PEITO").length).toBeGreaterThan(0);
    expect(screen.getByRole("button", { name: "Usar ficha" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Visualizar ficha" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Editar ficha" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Excluir/ })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Visualizar ficha" }));
    expect(screen.getByRole("dialog", { name: "Plano antigo" })).toBeInTheDocument();
  });

  it("filters the catalog by exercise name and primary muscle group", async () => {
    render(
      <ExerciseCatalogPicker
        onClose={() => undefined}
        onSelect={() => undefined}
        filterGroups={MuscleGroupEnum.options}
        selectedExerciseIds={[]}
      />,
    );

    fireEvent.change(screen.getByLabelText("Buscar exercício ou equipamento"), {
      target: { value: "Supino Reto" },
    });
    expect(
      await screen.findByRole("button", { name: "Adicionar Supino Reto com Barra" }),
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Filtrar por região muscular"), {
      target: { value: "COSTAS" },
    });
    expect(await screen.findByText("Nenhum exercício encontrado para esses filtros."))
      .toBeInTheDocument();
  });

  it("copies editable exercise prescription values into a custom sheet", async () => {
    render(
      <MemoryRouter initialEntries={["/fichas"]}>
        <Routes>
          <Route path="/fichas" element={<WorkoutSheetsView />} />
          <Route path="/fichas/nova" element={<WorkoutSheetEditorView />} />
        </Routes>
      </MemoryRouter>,
    );

    await screen.findByText("Você ainda não criou fichas");
    fireEvent.click(screen.getByRole("button", { name: /Criar ficha/ }));
    fireEvent.change(screen.getByLabelText("Nome da ficha"), {
      target: { value: "Push Plan" },
    });
    fireEvent.change(screen.getByLabelText("Nível"), {
      target: { value: "MEDIO" },
    });
    fireEvent.click(screen.getByRole("tab", { name: /Listas/ }));
    fireEvent.change(screen.getByLabelText("Nome da lista"), {
      target: { value: "Peito e ombros" },
    });
    fireEvent.click(screen.getByRole("checkbox", { name: "PEITO" }));

    fireEvent.click(screen.getByRole("button", { name: /Adicionar exercício/ }));
    fireEvent.click(
      await screen.findByRole("button", {
        name: "Adicionar Supino Reto com Barra",
      }),
    );

    const sets = screen.getByLabelText("Séries") as HTMLSelectElement;
    const reps = screen.getByLabelText(
      "Repetições",
    ) as HTMLSelectElement;
    const load = screen.getByLabelText(
      "Carga (kg)",
    ) as HTMLInputElement;

    expect(sets.value).toBe("4");
    expect(reps.value).toBe("8-12");
    expect(load.value).toBe("40");

    fireEvent.change(sets, { target: { value: "5" } });
    fireEvent.change(reps, { target: { value: "10" } });
    fireEvent.change(load, { target: { value: "45" } });
    expect(exerciseCatalog.find((entry) => entry.id === "PEITO_01")).toMatchObject({
      sets: 4,
      reps: "8-12",
      weightKg: 40,
    });
    fireEvent.click(screen.getByRole("button", { name: "Salvar ficha" }));

    await waitFor(() => {
      expect(mocks.createWorkoutSheet).toHaveBeenCalledWith(
        {},
        expect.objectContaining({
          userId: "user-1",
          title: "Push Plan",
          lists: [
            expect.objectContaining({
              title: "Peito e ombros",
              muscleTags: ["PEITO"],
              exercises: [
                expect.objectContaining({
                  name: "Supino Reto com Barra",
                  sets: 5,
                  reps: "10",
                  weightKg: 45,
                }),
              ],
            }),
          ],
        }),
      );
    });
    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Editar ficha" })).toBeInTheDocument();
    });
    expect(screen.getByRole("button", { name: "Salvar ficha" })).toBeInTheDocument();
    expect(mocks.toastSuccess).toHaveBeenCalledWith("Ficha criada");
  });

  it("saves reordered lists and exercises without changing their identities or values", async () => {
    mocks.getWorkoutSheet.mockResolvedValueOnce({
      id: "sheet-1",
      userId: "user-1",
      title: "Push Plan",
      lists: [
        {
          id: "list-a",
          title: "Peito",
          muscleTags: ["PEITO"],
          exercises: [
            {
              id: "exercise-a",
              name: "Supino reto",
              muscleGroup: "PEITO",
              sets: 4,
              reps: "8-12",
              weightKg: 40,
            },
            {
              id: "exercise-b",
              name: "Supino inclinado",
              muscleGroup: "PEITO",
              sets: 3,
              reps: "10",
              weightKg: 25,
            },
          ],
        },
        {
          id: "list-b",
          title: "Costas",
          muscleTags: ["COSTAS"],
          exercises: [
            {
              id: "exercise-c",
              name: "Remada baixa",
              muscleGroup: "COSTAS",
              sets: 3,
              reps: "12",
              weightKg: 30,
            },
          ],
        },
      ],
      createdAt: "2026-12-01T10:00:00.000Z",
      updatedAt: "2026-12-01T10:00:00.000Z",
    });

    render(
      <MemoryRouter initialEntries={["/fichas/sheet-1/editar"]}>
        <Routes>
          <Route path="/fichas/:sheetId/editar" element={<WorkoutSheetEditorView />} />
        </Routes>
      </MemoryRouter>,
    );

    await screen.findByRole("heading", { name: "Editar ficha" });
    fireEvent.change(screen.getByLabelText("Nível"), {
      target: { value: "ALTO" },
    });
    fireEvent.click(screen.getByRole("tab", { name: /Listas/ }));
    expect(
      screen.getByRole("button", {
        name: "Mover Peito para cima, posição 1 de 2",
      }),
    ).toBeDisabled();
    expect(
      screen.getByRole("button", {
        name: "Mover Costas para baixo, posição 2 de 2",
      }),
    ).toBeDisabled();
    fireEvent.click(
      screen.getByRole("button", {
        name: "Mover Supino inclinado para cima, posição 2 de 2",
      }),
    );
    await waitFor(() => {
      expect(
        screen.getByRole("button", {
          name: "Mover Supino inclinado para baixo, posição 1 de 2",
        }),
      ).toHaveFocus();
    });
    fireEvent.click(
      screen.getByRole("button", {
        name: "Mover Costas para cima, posição 2 de 2",
      }),
    );
    await waitFor(() => {
      expect(
        screen.getByRole("button", {
          name: "Mover Costas para baixo, posição 1 de 2",
        }),
      ).toHaveFocus();
    });
    fireEvent.click(screen.getByRole("tab", { name: /Ficha/ }));
    fireEvent.change(screen.getByLabelText("Nível"), {
      target: { value: "MEDIO" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Salvar ficha" }));

    await waitFor(() => {
      expect(mocks.updateWorkoutSheet).toHaveBeenCalledWith(
        {},
        "user-1",
        "sheet-1",
        expect.objectContaining({
          lists: [
            expect.objectContaining({
              id: "list-b",
              exercises: [
                expect.objectContaining({
                  id: "exercise-c",
                  name: "Remada baixa",
                  weightKg: 30,
                }),
              ],
            }),
            expect.objectContaining({
              id: "list-a",
              exercises: [
                expect.objectContaining({
                  id: "exercise-b",
                  name: "Supino inclinado",
                  sets: 3,
                  reps: "10",
                  weightKg: 25,
                }),
                expect.objectContaining({
                  id: "exercise-a",
                  name: "Supino reto",
                  sets: 4,
                  reps: "8-12",
                  weightKg: 40,
                }),
              ],
            }),
          ],
        }),
      );
    });
  });

  it("confirms deletion of an existing sheet before removing it", async () => {
    mocks.getWorkoutSheet.mockResolvedValueOnce({
      id: "sheet-1",
      userId: "user-1",
      title: "Push Plan",
      lists: [
        {
          id: "list-1",
          title: "Peito",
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
      createdAt: "2026-12-01T10:00:00.000Z",
      updatedAt: "2026-12-01T10:00:00.000Z",
    });
    mocks.deleteWorkoutSheet.mockResolvedValue(undefined);

    render(
      <MemoryRouter initialEntries={["/fichas/sheet-1/editar"]}>
        <Routes>
          <Route path="/fichas/:sheetId/editar" element={<WorkoutSheetEditorView />} />
          <Route path="/fichas" element={<WorkoutSheetsView />} />
        </Routes>
      </MemoryRouter>,
    );

    fireEvent.click(await screen.findByRole("button", { name: "Excluir ficha" }));
    expect(screen.getByRole("dialog", { name: "Excluir ficha?" })).toBeInTheDocument();
    expect(mocks.deleteWorkoutSheet).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Confirmar exclusão" }));

    expect(await screen.findByText("Você ainda não criou fichas")).toBeInTheDocument();
    expect(mocks.deleteWorkoutSheet).toHaveBeenCalledWith({}, "user-1", "sheet-1");
    expect(mocks.toastSuccess).toHaveBeenCalledWith("Ficha excluída");
  });

  it("shows a toast on save failure and keeps the editor open", async () => {
    mocks.getWorkoutSheet.mockResolvedValueOnce({
      id: "sheet-1",
      userId: "user-1",
      title: "Push Plan",
      lists: [
        {
          id: "list-1",
          title: "Peito",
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
      createdAt: "2026-12-01T10:00:00.000Z",
      updatedAt: "2026-12-01T10:00:00.000Z",
    });
    mocks.updateWorkoutSheet.mockRejectedValueOnce(new Error("Network error"));

    render(
      <MemoryRouter initialEntries={["/fichas/sheet-1/editar"]}>
        <Routes>
          <Route path="/fichas/:sheetId/editar" element={<WorkoutSheetEditorView />} />
          <Route path="/fichas" element={<p>Minhas fichas</p>} />
        </Routes>
      </MemoryRouter>,
    );

    fireEvent.change(await screen.findByLabelText("Nível"), {
      target: { value: "BAIXO" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Salvar ficha" }));

    await waitFor(() => {
      expect(mocks.toastError).toHaveBeenCalledWith("Não foi possível salvar a ficha", {
        description: "Network error",
      });
    });
    expect(screen.getByRole("heading", { name: "Editar ficha" })).toBeInTheDocument();
    expect(screen.queryByText("Minhas fichas")).not.toBeInTheDocument();
  });
});

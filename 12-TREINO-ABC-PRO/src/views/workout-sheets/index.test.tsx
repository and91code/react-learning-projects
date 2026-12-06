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
import { MuscleGroupEnum } from "../../schemas/fitness.schemas";

const mocks = vi.hoisted(() => ({
  listWorkoutSheets: vi.fn(),
  getWorkoutSheet: vi.fn(),
  createWorkoutSheet: vi.fn(),
  updateWorkoutSheet: vi.fn(),
  deleteWorkoutSheet: vi.fn(),
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
  user: { uid: "user-1" },
}));

vi.mock("../../config/firebase", () => ({
  getFirebaseServices: () => ({ db: {} }),
}));

vi.mock("../../repositories/workout-sheet.repository", () => mocks);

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
    mocks.listWorkoutSheets.mockResolvedValue([]);
    mocks.getWorkoutSheet.mockResolvedValue(null);
    mocks.createWorkoutSheet.mockImplementation(
      async (_db: unknown, sheet: Record<string, unknown>) => ({
        ...sheet,
        id: "sheet-1",
      }),
    );
  });

  it("filters the catalog by exercise name and primary muscle group", () => {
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
      screen.getByRole("button", { name: "Adicionar Supino Reto com Barra" }),
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Filtrar por região muscular"), {
      target: { value: "COSTAS" },
    });
    expect(screen.getByText("Nenhum exercício encontrado para esses filtros."))
      .toBeInTheDocument();
  });

  it("uses editable catalog defaults when adding an exercise to a custom sheet", async () => {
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

    const sets = screen.getByLabelText("Séries sugeridas") as HTMLInputElement;
    const reps = screen.getByLabelText(
      "Repetições sugeridas",
    ) as HTMLInputElement;
    const load = screen.getByLabelText(
      "Carga planejada (kg)",
    ) as HTMLInputElement;

    expect(sets.value).toBe("4");
    expect(reps.value).toBe("8-12");
    expect(load.value).toBe("40");

    fireEvent.change(sets, { target: { value: "5" } });
    fireEvent.change(reps, { target: { value: "10" } });
    fireEvent.change(load, { target: { value: "45" } });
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

    fireEvent.click(await screen.findByRole("button", { name: "Salvar ficha" }));

    await waitFor(() => {
      expect(mocks.toastError).toHaveBeenCalledWith("Não foi possível salvar a ficha", {
        description: "Network error",
      });
    });
    expect(screen.getByRole("heading", { name: "Editar ficha" })).toBeInTheDocument();
    expect(screen.queryByText("Minhas fichas")).not.toBeInTheDocument();
  });
});

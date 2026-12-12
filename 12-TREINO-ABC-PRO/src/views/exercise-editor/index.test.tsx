import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { exerciseCatalog } from "../../data/exercise-catalog";
import { MuscleGroupEnum } from "../../schemas/fitness.schemas";
import { useAuthStore } from "../../stores/useAuthStore";

const mocks = vi.hoisted(() => ({
  createPersonalExercise: vi.fn(),
  getPersonalExercise: vi.fn(),
  updatePersonalExercise: vi.fn(),
}));

vi.mock("../../config/firebase", () => ({
  getFirebaseServices: () => ({ db: {} }),
}));

vi.mock("../../repositories/personal-exercise.repository", () => mocks);

import { ExerciseEditorView } from ".";

describe("ExerciseEditorView", () => {
  afterEach(() => {
    cleanup();
    useAuthStore.getState().reset();
    vi.clearAllMocks();
  });

  beforeEach(() => {
    useAuthStore.setState({
      status: "authenticated",
      user: null,
      profile: null,
      error: "",
    });
  });

  function renderEditor() {
    return render(
      <MemoryRouter initialEntries={["/exercicios/novo"]}>
        <Routes>
          <Route path="/exercicios/novo" element={<ExerciseEditorView />} />
        </Routes>
      </MemoryRouter>,
    );
  }

  it("shows canonical exercise prescriptions and required-field guidance while empty", () => {
    renderEditor();

    fireEvent.click(screen.getByText("Selecione os músculos"));
    expect(screen.getByRole("group", { name: "Músculos secundários" })).toBeInTheDocument();
    expect(screen.getAllByRole("checkbox")).toHaveLength(
      MuscleGroupEnum.options.length - 1,
    );
    expect(
      screen.getByRole("checkbox", { name: "COSTAS" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("checkbox", { name: "PEITO" }),
    ).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Grupo muscular"), {
      target: { value: "COSTAS" },
    });
    expect(
      screen.queryByRole("checkbox", { name: "COSTAS" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("checkbox", { name: "PEITO" }),
    ).toBeInTheDocument();

    const equipment = screen.getByLabelText("Equipamento") as HTMLSelectElement;
    expect([...equipment.options].slice(1).map((option) => option.value)).toEqual(
      [...new Set(exerciseCatalog.map((entry) => entry.equipment))].sort(
        (left, right) => left.localeCompare(right, "pt-BR"),
      ),
    );
    for (const label of ["Séries"]) {
      expect(
        [...(screen.getByLabelText(label) as HTMLSelectElement).options].map(
          (option) => option.value,
        ),
      ).toEqual(["3", "4", "5"]);
    }

    for (const label of ["Repetições"]) {
      expect(
        [...(screen.getByLabelText(label) as HTMLSelectElement).options].map(
          (option) => option.value,
        ),
      ).toEqual(["6", "8", "10", "12", "15", "20", "25"]);
    }

    const rest = screen.getByLabelText(
      "Descanso padrão (segundos)",
    ) as HTMLSelectElement;
    expect([...rest.options].map((option) => Number(option.value))).toEqual(
      [...new Set(exerciseCatalog.map((entry) => entry.defaultRestSeconds))].sort(
        (left, right) => left - right,
      ),
    );
    expect(screen.getAllByRole("alert")).toHaveLength(2);
    expect(screen.getAllByRole("alert").map((alert) => alert.textContent)).toEqual([
      "Campo obrigatório.",
      "Campo obrigatório.",
    ]);
    expect(screen.queryByLabelText("Séries padrão")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Repetições padrão")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Carga sugerida (kg)")).not.toBeInTheDocument();
  });
});

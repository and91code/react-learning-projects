import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { WorkoutList as WorkoutListData } from "../../schemas/fitness.schemas";
import { WorkoutList } from ".";

const list: WorkoutListData = {
  id: "list-a",
  title: "Treino A",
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
  ],
};

describe("WorkoutList", () => {
  afterEach(cleanup);

  it("renders view mode as read-only with expandable details and muscle tags", () => {
    render(<WorkoutList mode="view" list={list} />);

    expect(screen.getAllByText("PEITO").length).toBeGreaterThan(0);
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Remover Supino reto" })).not.toBeInTheDocument();
    expect(screen.getByText("8-12")).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: "Recolher detalhes de Supino reto" }),
    );
    expect(screen.getByText("8-12")).not.toBeVisible();
    fireEvent.click(
      screen.getByRole("button", { name: "Expandir detalhes de Supino reto" }),
    );
    expect(screen.getByText("8-12")).toBeVisible();
    expect(screen.getByText("40 kg")).toBeInTheDocument();
  });

  it("updates edit values and asks for confirmation before removing an exercise", () => {
    const onListTitleChange = vi.fn();
    const onExerciseChange = vi.fn();
    const onRemoveExercise = vi.fn();
    const onMuscleTagToggle = vi.fn();
    render(
      <WorkoutList
        mode="edit"
        list={list}
        onListTitleChange={onListTitleChange}
        onMuscleTagToggle={onMuscleTagToggle}
        onExerciseChange={onExerciseChange}
        onAddExercise={() => undefined}
        onMoveExercise={() => undefined}
        onRemoveExercise={onRemoveExercise}
      />,
    );

    fireEvent.change(screen.getByLabelText("Nome da lista"), {
      target: { value: "Treino de peito" },
    });
    expect(onListTitleChange).toHaveBeenCalledWith("Treino de peito");
    expect(screen.getByLabelText("Séries")).toHaveValue("4");
    fireEvent.change(screen.getByLabelText("Séries"), {
      target: { value: "5" },
    });
    expect(onExerciseChange).toHaveBeenCalledWith("exercise-a", "sets", 5);
    expect(screen.getByLabelText("Repetições").tagName).toBe("SELECT");
    expect(
      screen.getByLabelText("Repetições").querySelectorAll("option"),
    ).toHaveLength(8);
    fireEvent.click(screen.getByRole("checkbox", { name: "COSTAS" }));
    expect(onMuscleTagToggle).toHaveBeenCalledWith("COSTAS");

    fireEvent.click(screen.getByRole("button", { name: "Remover Supino reto" }));
    expect(screen.getByRole("dialog", { name: "Remover Supino reto?" })).toBeInTheDocument();
    expect(onRemoveExercise).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(screen.queryByRole("dialog", { name: "Remover Supino reto?" })).not.toBeInTheDocument();
    expect(onRemoveExercise).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Remover Supino reto" }));
    fireEvent.click(screen.getByRole("button", { name: "Remover exercício" }));
    expect(onRemoveExercise).toHaveBeenCalledOnce();
  });

  it("disables movement at the list edges and announces exercise movement", () => {
    const onMoveExercise = vi.fn();
    const twoExercises: WorkoutListData = {
      ...list,
      exercises: [
        ...list.exercises,
        {
          ...list.exercises[0],
          id: "exercise-b",
          name: "Supino inclinado",
        },
      ],
    };

    render(
      <WorkoutList
        mode="edit"
        list={twoExercises}
        onListTitleChange={() => undefined}
        onMuscleTagToggle={() => undefined}
        onExerciseChange={() => undefined}
        onMoveExercise={onMoveExercise}
        onAddExercise={() => undefined}
        onRemoveExercise={() => undefined}
      />,
    );

    expect(
      screen.getByRole("button", {
        name: "Mover Supino reto para cima, posição 1 de 2",
      }),
    ).toBeDisabled();
    expect(
      screen.getByRole("button", {
        name: "Mover Supino inclinado para baixo, posição 2 de 2",
      }),
    ).toBeDisabled();

    fireEvent.click(
      screen.getByRole("button", {
        name: "Mover Supino inclinado para cima, posição 2 de 2",
      }),
    );
    expect(onMoveExercise).toHaveBeenCalledWith("exercise-b", "up");
    expect(
      screen.getByText("Supino inclinado movido para a posição 1 de 2."),
    ).toHaveAttribute("aria-live", "polite");
  });

  it("marks exercises from the name, auto-collapses completed content, and allows reopening", async () => {
    const { rerender } = render(
      <WorkoutList
        mode="training"
        list={list}
        completedExerciseIds={[]}
        executionOverrides={{}}
        isSaving={false}
        onExerciseCompletionChange={vi.fn().mockResolvedValue(true)}
        onExecutionOverrideChange={vi.fn().mockResolvedValue(true)}
      />,
    );

    fireEvent.click(
      screen.getByRole("button", { name: "Marcar Supino reto como concluído" }),
    );
    expect(screen.getByRole("button", { name: "Marcar Supino reto como concluído" })).toBeInTheDocument();

    rerender(
      <WorkoutList
        mode="training"
        list={list}
        completedExerciseIds={["exercise-a"]}
        executionOverrides={{}}
        isSaving={false}
        onExerciseCompletionChange={vi.fn().mockResolvedValue(true)}
        onExecutionOverrideChange={vi.fn().mockResolvedValue(true)}
      />,
    );

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Expandir lista Treino A" })).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole("button", { name: "Expandir lista Treino A" }));
    expect(screen.getByRole("button", { name: "Expandir detalhes de Supino reto" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Expandir detalhes de Supino reto" }));
    expect(screen.getByLabelText("Repetições")).toHaveValue("10");
  });

  it("keeps the prescribed field reading order in a responsive grid", () => {
    render(
      <WorkoutList
        mode="training"
        list={list}
        completedExerciseIds={[]}
        executionOverrides={{}}
        isSaving={false}
        onExerciseCompletionChange={vi.fn().mockResolvedValue(true)}
        onExecutionOverrideChange={vi.fn().mockResolvedValue(true)}
      />,
    );

    const grid = screen.getByText("Séries", { exact: true }).parentElement;
    expect(grid).toHaveClass("grid-cols-2", "lg:grid-cols-3");
    const labels = [...grid!.querySelectorAll("label")].map((label) =>
      label.firstChild?.textContent?.trim(),
    );
    expect(labels).toEqual(["Carga (kg)", "Repetições", "Séries"]);
  });
});

import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { User } from "firebase/auth";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { approvedMuscleLists } from "../../data/approved-workout-catalog";
import { useAuthStore } from "../../stores/useAuthStore";

const mocks = vi.hoisted(() => ({
  listMuscleLists: vi.fn(),
  createWorkoutSheet: vi.fn(),
}));

vi.mock("../../config/firebase", () => ({
  getFirebaseServices: () => ({ db: {} }),
}));

vi.mock("../../repositories/catalog.repository", () => ({
  listMuscleLists: mocks.listMuscleLists,
}));

vi.mock("../../repositories/workout-sheet.repository", () => ({
  createWorkoutSheet: mocks.createWorkoutSheet,
}));

import { MuscleListCatalogView } from "./index";

function renderCatalog() {
  return render(
    <MemoryRouter initialEntries={["/listas-musculares"]}>
      <Routes>
        <Route path="/listas-musculares" element={<MuscleListCatalogView />} />
        <Route path="/fichas" element={<p>Minhas fichas criadas</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("MuscleListCatalogView", () => {
  afterEach(cleanup);

  beforeEach(() => {
    cleanup();
    vi.clearAllMocks();
    window.sessionStorage.clear();
    useAuthStore.setState({
      status: "authenticated",
      user: { uid: "user-1" } as User,
      profile: null,
      error: "",
    });
    mocks.listMuscleLists.mockResolvedValue(approvedMuscleLists);
    mocks.createWorkoutSheet.mockResolvedValue(undefined);
  });

  it("clears selected muscle groups with the inline control and uses a two-column mobile filter grid", async () => {
    renderCatalog();

    const groupFilter = await screen.findByLabelText("Grupo muscular");
    fireEvent.click(groupFilter);
    fireEvent.click(screen.getByRole("checkbox", { name: "PEITO" }));
    expect(groupFilter).toHaveTextContent("1 selecionado(s)");

    fireEvent.click(screen.getByRole("button", { name: "Limpar seleção de grupos" }));
    expect(groupFilter).toHaveTextContent("Todos os grupos");

    expect(groupFilter.closest("fieldset")?.parentElement).toHaveClass(
      "grid",
      "grid-cols-2",
      "lg:flex",
    );
  });

  it("filters and creates a custom sheet from selected muscle lists", async () => {
    renderCatalog();

    fireEvent.change(await screen.findByLabelText("Buscar listas"), {
      target: { value: "Peitoral Iniciante Máquinas & Corpo" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Selecionar listas" }));
    fireEvent.click(
      await screen.findByRole("button", {
        name: "Selecionar Peitoral Iniciante Máquinas & Corpo",
      }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Definir" }));
    fireEvent.change(screen.getByLabelText("Nome"), {
      target: { value: "Minha ficha de peito" },
    });
    fireEvent.change(screen.getByLabelText("Nível da ficha"), {
      target: { value: "BAIXO" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Criar ficha" }));

    await waitFor(() => {
      expect(mocks.createWorkoutSheet).toHaveBeenCalledWith(
        {},
        expect.objectContaining({
          userId: "user-1",
          title: "Minha ficha de peito",
          level: "BAIXO",
          lists: [
            expect.objectContaining({
              id: "L-PEITO-01",
              title: "Peitoral Iniciante Máquinas & Corpo",
              exercises: expect.arrayContaining([
                expect.objectContaining({ id: "PEITO_06" }),
              ]),
            }),
          ],
        }),
      );
    });
    expect(await screen.findByText("Minhas fichas criadas")).toBeInTheDocument();
  });

  it("does not allow selection of more than five lists", async () => {
    mocks.listMuscleLists.mockResolvedValue(approvedMuscleLists.slice(0, 6));
    renderCatalog();

    fireEvent.click(await screen.findByRole("button", { name: "Selecionar listas" }));
    const selectionButtons = await screen.findAllByRole("button", {
      name: /^Selecionar .+/,
    });
    const groupSelectionButtons = selectionButtons.filter(
      (button) => button.getAttribute("aria-label") !== "Selecionar listas",
    );
    for (const button of groupSelectionButtons.slice(0, 5)) {
      fireEvent.click(button);
    }

    expect(screen.getByText("5/5")).toBeInTheDocument();
    expect(
      groupSelectionButtons.slice(5).every((button) => button.hasAttribute("disabled")),
    ).toBe(true);
  });

  it("discards selected lists when selection mode is turned off", async () => {
    renderCatalog();

    fireEvent.change(await screen.findByLabelText("Buscar listas"), {
      target: { value: "Peitoral Iniciante Máquinas & Corpo" },
    });
    await screen.findByRole("button", { name: "Visualizar" });
    expect(
      screen
        .queryAllByRole("button", { name: /^Selecionar .+/ })
        .filter((button) => button.getAttribute("aria-label") !== "Selecionar listas"),
    ).toHaveLength(0);

    fireEvent.click(screen.getByRole("button", { name: "Selecionar listas" }));
    fireEvent.click(
      await screen.findByRole("button", {
        name: "Selecionar Peitoral Iniciante Máquinas & Corpo",
      }),
    );
    expect(screen.getByText("1/5")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Cancelar seleção de listas" }));

    expect(screen.queryByText("1/5")).not.toBeInTheDocument();
    expect(
      screen
        .queryAllByRole("button", { name: /^Selecionar .+/ })
        .filter((button) => button.getAttribute("aria-label") !== "Selecionar listas"),
    ).toHaveLength(0);
  });

  it("shows exercise previews for catalog lists", async () => {
    renderCatalog();

    const previews = await screen.findAllByRole("button", {
      name: "Visualizar",
    });
    fireEvent.click(previews[0]);

    expect(
      await screen.findAllByText((content) =>
        content.startsWith(approvedMuscleLists[0].exercises[0].name),
      ),
    ).not.toHaveLength(0);
  });

  it("shows title validation errors without attempting creation", async () => {
    renderCatalog();

    fireEvent.click(await screen.findByRole("button", { name: "Selecionar listas" }));
    const [firstSelectButton] = await screen.findAllByRole("button", {
      name: /^Selecionar .+/,
    });
    fireEvent.click(firstSelectButton);
    fireEvent.click(screen.getByRole("button", { name: "Definir" }));
    fireEvent.click(screen.getByRole("button", { name: "Criar ficha" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "O nome da ficha deve ter ao menos 3 caracteres.",
    );
    expect(mocks.createWorkoutSheet).not.toHaveBeenCalled();
  });

  it("surfaces the custom-sheet limit returned by the repository", async () => {
    mocks.createWorkoutSheet.mockRejectedValue(
      new Error("A user can create at most 5 sheets."),
    );
    renderCatalog();

    fireEvent.click(await screen.findByRole("button", { name: "Selecionar listas" }));
    const [firstSelectButton] = await screen.findAllByRole("button", {
      name: /^Selecionar .+/,
    });
    fireEvent.click(firstSelectButton);
    fireEvent.click(screen.getByRole("button", { name: "Definir" }));
    fireEvent.change(screen.getByLabelText("Nome"), {
      target: { value: "Minha nova ficha" },
    });
    fireEvent.change(screen.getByLabelText("Nível da ficha"), {
      target: { value: "BAIXO" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Criar ficha" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "A user can create at most 5 sheets.",
    );
  });
});

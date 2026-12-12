import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { User } from "firebase/auth";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { approvedPresetSheets } from "../../data/approved-workout-catalog";
import { useAuthStore } from "../../stores/useAuthStore";

const mocks = vi.hoisted(() => ({
  listPresetSheets: vi.fn(),
  getActiveWorkout: vi.fn(),
  activatePresetSheet: vi.fn(),
}));

vi.mock("../../config/firebase", () => ({
  getFirebaseServices: () => ({ db: {} }),
}));

vi.mock("../../repositories/catalog.repository", () => ({
  listPresetSheets: mocks.listPresetSheets,
}));

vi.mock("../../repositories/active-workout.repository", () => ({
  getActiveWorkout: mocks.getActiveWorkout,
}));

vi.mock("../../services/workout.service", () => ({
  activatePresetSheet: mocks.activatePresetSheet,
}));

import { PresetCatalogView } from "./index";

describe("PresetCatalogView", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  beforeEach(() => {
    vi.clearAllMocks();
    window.sessionStorage.clear();
    useAuthStore.setState({
      status: "authenticated",
      user: { uid: "user-1" } as User,
      profile: null,
      error: "",
    });
    mocks.listPresetSheets.mockResolvedValue(approvedPresetSheets);
    mocks.getActiveWorkout.mockResolvedValue(null);
    mocks.activatePresetSheet.mockResolvedValue(undefined);
  });

  it("filters presets and opens their read-only details", async () => {
    render(
      <MemoryRouter>
        <PresetCatalogView />
      </MemoryRouter>,
    );

    fireEvent.change(await screen.findByLabelText("Buscar fichas"), {
      target: { value: "Adaptação Full Body" },
    });

    expect(
      await screen.findByRole("heading", {
        name: "Adaptação Full Body Máquina & Corpo (2x a 3x/semana)",
      }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 2 })).toHaveLength(1);

    fireEvent.click(screen.getByRole("button", { name: /Visualizar Adaptação Full Body/ }));
    expect(await screen.findByText(/Supino Máquina Articulado/)).toBeInTheDocument();
    expect(screen.getByRole("dialog")).toHaveAttribute("aria-modal", "true");
    expect(screen.getByRole("button", { name: "Usar ficha" })).toBeInTheDocument();
  });

  it("matches any of multiple selected muscle groups and retains the same rows in table view", async () => {
    render(
      <MemoryRouter>
        <PresetCatalogView />
      </MemoryRouter>,
    );
    await screen.findByRole("heading", { name: "Fichas prontas" });
    const groups = ["PEITO", "COSTAS"];
    fireEvent.click(screen.getByRole("checkbox", { name: "PEITO" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "COSTAS" }));

    const expectedTitles = approvedPresetSheets
      .filter((preset) =>
        preset.muscleTags.some((tag) => groups.includes(tag)),
      )
      .map((preset) => preset.title);
    const cardTitles = screen
      .getAllByRole("heading", { level: 2 })
      .map((heading) => heading.textContent);
    expect(cardTitles).toEqual(expectedTitles);

    fireEvent.click(
      screen.getByRole("button", {
        name: "Visualização em cards; alternar para tabela",
      }),
    );
    const tableTitles = screen
      .getAllByRole("rowheader")
      .map((heading) => heading.textContent);
    expect(tableTitles).toEqual(expectedTitles);
  });

  it("restores filters after leaving and returning to the catalog", async () => {
    const firstVisit = render(
      <MemoryRouter>
        <PresetCatalogView />
      </MemoryRouter>,
    );
    await screen.findByRole("heading", { name: "Fichas prontas" });
    fireEvent.change(screen.getByLabelText("Buscar fichas"), {
      target: { value: "Adaptação Full Body" },
    });
    fireEvent.change(screen.getByLabelText("Nível"), {
      target: { value: "MEDIO" },
    });
    fireEvent.click(screen.getByRole("checkbox", { name: "PEITO" }));
    fireEvent.click(
      screen.getByRole("button", {
        name: "Visualização em cards; alternar para tabela",
      }),
    );
    firstVisit.unmount();

    render(
      <MemoryRouter>
        <PresetCatalogView />
      </MemoryRouter>,
    );
    await screen.findByRole("heading", { name: "Fichas prontas" });

    expect(screen.getByLabelText("Buscar fichas")).toHaveValue("Adaptação Full Body");
    expect(screen.getByLabelText("Nível")).toHaveValue("MEDIO");
    expect(screen.getByRole("checkbox", { name: "PEITO" })).toBeChecked();
    expect(
      screen.getByRole("button", {
        name: "Visualização em cards; alternar para tabela",
      }),
    ).toHaveAttribute("aria-pressed", "true");
  });

  it("activates a preset from its details modal", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    render(
      <MemoryRouter>
        <PresetCatalogView />
      </MemoryRouter>,
    );

    fireEvent.change(await screen.findByLabelText("Buscar fichas"), {
      target: { value: "Adaptação Full Body" },
    });
    fireEvent.click(
      await screen.findByRole("button", { name: /Visualizar Adaptação Full Body/ }),
    );
    fireEvent.click(
      await screen.findByRole("button", { name: "Usar ficha" }),
    );

    await waitFor(() => {
      expect(mocks.activatePresetSheet).toHaveBeenCalledWith(
        {},
        "user-1",
        expect.objectContaining({ id: "B1" }),
      );
    });
  });
});

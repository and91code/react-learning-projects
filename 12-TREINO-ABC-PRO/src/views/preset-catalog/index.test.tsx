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

  it("filters and previews approved preset workout content", async () => {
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
        name: "Adaptação Full Body (2x ou 3x/semana)",
      }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 2 })).toHaveLength(1);

    fireEvent.click(
      screen.getByRole("button", { name: "Prévia das listas" }),
    );
    expect(await screen.findByText(/Supino Máquina Articulado/)).toBeInTheDocument();
    expect(screen.getByRole("dialog")).toHaveAttribute("aria-modal", "true");
  });

  it("activates a preset from the approved catalog", async () => {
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
      await screen.findByRole("button", { name: "Iniciar ficha" }),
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

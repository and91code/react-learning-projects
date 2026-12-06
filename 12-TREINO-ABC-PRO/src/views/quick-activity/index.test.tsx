import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import type { User } from "firebase/auth";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useAuthStore } from "../../stores/useAuthStore";

const mocks = vi.hoisted(() => ({
  registerQuickActivity: vi.fn(),
}));

vi.mock("../../config/firebase", () => ({
  getFirebaseServices: () => ({ db: {} }),
}));

vi.mock("../../services/activity.service", () => ({
  registerQuickActivity: mocks.registerQuickActivity,
}));

import { QuickActivityView } from "./index";

describe("QuickActivityView", () => {
  afterEach(cleanup);

  beforeEach(() => {
    vi.clearAllMocks();
    useAuthStore.setState({
      status: "authenticated",
      user: { uid: "user-1" } as User,
      profile: null,
      error: "",
    });
    mocks.registerQuickActivity.mockResolvedValue(undefined);
  });

  it("submits a cardio activity through the service", async () => {
    render(<QuickActivityView />);

    fireEvent.change(screen.getByLabelText("Tipo de atividade"), {
      target: { value: "BIKE" },
    });
    fireEvent.change(screen.getByLabelText("Duração (minutos)"), {
      target: { value: "35" },
    });
    fireEvent.change(screen.getByLabelText("Distância (km)"), {
      target: { value: "12.5" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Registrar atividade" }));

    await waitFor(() => {
      expect(mocks.registerQuickActivity).toHaveBeenCalledWith(
        {},
        "user-1",
        expect.objectContaining({
          category: "BIKE",
          durationMinutes: 35,
          distanceKm: 12.5,
        }),
      );
    });
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Atividade registrada e check-in atualizado.",
    );
  });

  it("requires a title for one-off activities", async () => {
    render(<QuickActivityView />);

    fireEvent.change(screen.getByLabelText("Tipo de atividade"), {
      target: { value: "AVULSA" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Registrar atividade" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Informe o nome da atividade",
    );
    expect(mocks.registerQuickActivity).not.toHaveBeenCalled();
  });
});

import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useAuthStore } from "../../../stores/useAuthStore";

const { signInWithGoogle } = vi.hoisted(() => ({
  signInWithGoogle: vi.fn(),
}));

vi.mock("../../../services/auth.service", () => ({
  signInWithGoogle,
}));

import { LoginView } from "./index";

const previousVisitKey = "treino-abc-pro-previous-login-visit";

describe("LoginView", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.removeItem(previousVisitKey);
    useAuthStore.setState({
      status: "unauthenticated",
      user: null,
      profile: null,
      error: "",
    });
  });

  afterEach(() => {
    window.localStorage.removeItem(previousVisitKey);
  });

  it("welcomes a new visitor and starts Google sign-in", async () => {
    signInWithGoogle.mockRejectedValue(new Error("Popup was blocked."));
    render(<LoginView />);

    expect(
      screen.getByRole("heading", { name: "Seu próximo treino começa aqui" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Boas-vindas ao Treino ABC Pro")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Continuar com Google/ }));

    await waitFor(() => {
      expect(signInWithGoogle).toHaveBeenCalledOnce();
    });
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Popup was blocked.",
    );
  });

  it("welcomes a returning visitor when previous navigation data exists", () => {
    window.localStorage.setItem(previousVisitKey, "true");
    render(<LoginView />);

    expect(screen.getByText("Bem-vindo de volta")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Vamos treinar?" })).toBeInTheDocument();
    expect(
      screen.getByText(/continuar de onde parou/),
    ).toBeInTheDocument();
  });
});

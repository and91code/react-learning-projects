import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useAuthStore } from "../../../stores/useAuthStore";

const { signInWithGoogle } = vi.hoisted(() => ({
  signInWithGoogle: vi.fn(),
}));

vi.mock("../../../services/auth.service", () => ({
  signInWithGoogle,
}));

import { LoginView } from "./index";

describe("LoginView", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useAuthStore.setState({
      status: "unauthenticated",
      user: null,
      profile: null,
      error: "",
    });
  });

  it("starts Google sign-in and displays failures", async () => {
    signInWithGoogle.mockRejectedValue(new Error("Popup was blocked."));
    render(<LoginView />);

    fireEvent.click(screen.getByRole("button", { name: "Entrar com Google" }));

    await waitFor(() => {
      expect(signInWithGoogle).toHaveBeenCalledOnce();
    });
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Popup was blocked.",
    );
  });
});

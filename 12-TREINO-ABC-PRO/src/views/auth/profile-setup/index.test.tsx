import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { User } from "firebase/auth";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useAuthStore } from "../../../stores/useAuthStore";
import { ProfileSetupView } from "./index";

describe("ProfileSetupView", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  beforeEach(() => {
    vi.stubGlobal("URL", {
      createObjectURL: vi.fn(() => "blob:profile-preview"),
      revokeObjectURL: vi.fn(),
    });
    useAuthStore.setState({
      status: "needs_profile",
      user: {
        uid: "user-1",
        displayName: "Alex",
        photoURL: "https://example.com/current-photo.jpg",
      } as User,
      profile: null,
      error: "",
    });
  });

  it("previews a selected image without replacing the saved profile URL", () => {
    render(<ProfileSetupView />);

    fireEvent.change(screen.getByLabelText("Escolher imagem"), {
      target: {
        files: [new File(["image"], "profile.png", { type: "image/png" })],
      },
    });

    expect(
      screen.getByRole("img", { name: "Prévia da foto do perfil" }),
    ).toHaveAttribute("src", "blob:profile-preview");
    expect(screen.getByText(/A prévia não será salva no perfil/)).toBeInTheDocument();
  });

  it("rejects a selected file that is not an image", () => {
    render(<ProfileSetupView />);

    fireEvent.change(screen.getByLabelText("Escolher imagem"), {
      target: {
        files: [new File(["text"], "notes.txt", { type: "text/plain" })],
      },
    });

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Selecione um arquivo de imagem.",
    );
    expect(
      screen.getByRole("img", { name: "Prévia da foto do perfil" }),
    ).toHaveAttribute("src", "https://example.com/current-photo.jpg");
  });
});

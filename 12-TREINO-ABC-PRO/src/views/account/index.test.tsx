import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { User } from "firebase/auth";
import { afterEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  setAuthenticated: vi.fn(),
  reset: vi.fn(),
  refreshGoogleUserProfile: vi.fn(),
}));

vi.mock("../../stores/useAuthStore", () => ({
  useAuthStore: <T,>(selector: (state: Record<string, unknown>) => T) =>
    selector({
      user: {
        uid: "user-1",
        photoURL: "https://example.com/google-profile.png",
      } as User,
      profile: {
        uid: "user-1",
        name: "Alex",
        email: "alex@example.com",
        photoURL: null,
        weeklyGoal: 4,
        createdAt: "2026-12-01T10:00:00.000Z",
      },
      setAuthenticated: mocks.setAuthenticated,
      reset: mocks.reset,
    }),
}));

vi.mock("../../services/profile.service", () => ({
  refreshGoogleUserProfile: mocks.refreshGoogleUserProfile,
  updateUserProfile: vi.fn(),
}));

import { AccountView } from ".";

describe("AccountView", () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it("shows the authentication profile photo without an editable URL field", () => {
    const { container } = render(<AccountView />);

    expect(container.querySelector("img")).toHaveAttribute(
      "src",
      "https://example.com/google-profile.png",
    );
    expect(screen.queryByLabelText("URL da foto do perfil")).not.toBeInTheDocument();
  });

  it("refreshes the saved profile using the reauthenticated Google account", async () => {
    const updatedProfile = {
      uid: "user-1",
      name: "Alex Updated",
      email: "alex@example.com",
      photoURL: "https://example.com/updated-profile.png",
      weeklyGoal: 4,
      createdAt: "2026-12-01T10:00:00.000Z",
    };
    mocks.refreshGoogleUserProfile.mockResolvedValue(updatedProfile);
    render(<AccountView />);

    fireEvent.click(screen.getByRole("button", { name: "Autenticar com Google" }));

    await waitFor(() => {
      expect(mocks.refreshGoogleUserProfile).toHaveBeenCalledOnce();
      expect(mocks.setAuthenticated).toHaveBeenCalledWith(
        expect.objectContaining({ uid: "user-1" }),
        updatedProfile,
      );
    });
    expect(screen.getByRole("status")).toHaveTextContent(
      "Nome e foto atualizados pela conta Google.",
    );
  });
});

import { cleanup, render, screen } from "@testing-library/react";
import type { User } from "firebase/auth";
import { afterEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  setAuthenticated: vi.fn(),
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
    }),
}));

import { AccountView } from ".";

describe("AccountView", () => {
  afterEach(cleanup);

  it("shows the authentication profile photo without an editable URL field", () => {
    render(<AccountView />);

    expect(
      screen.getByRole("img", { name: "Foto do perfil recebida na autenticação" }),
    ).toHaveAttribute("src", "https://example.com/google-profile.png");
    expect(screen.queryByLabelText("URL da foto do perfil")).not.toBeInTheDocument();
  });
});

import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { useAuthStore } from "../../stores/useAuthStore";

const mocks = vi.hoisted(() => ({
  signOutCurrentUser: vi.fn(),
}));

vi.mock("../../services/auth.service", () => ({
  signOutCurrentUser: mocks.signOutCurrentUser,
}));

import { FirebasePageLayout } from "./firebase-page-layout";

describe("FirebasePageLayout", () => {
  beforeEach(() => {
    window.localStorage.clear();
    delete document.documentElement.dataset.theme;
  });

  afterEach(() => {
    cleanup();
    useAuthStore.getState().reset();
    window.localStorage.clear();
    delete document.documentElement.dataset.theme;
    vi.clearAllMocks();
  });

  function renderLayout() {
    return render(
      <MemoryRouter initialEntries={["/"]}>
        <Routes>
          <Route element={<FirebasePageLayout />}>
            <Route index element={<p>Home content</p>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );
  }

  it("shows desktop links below the header and mobile links at the bottom", () => {
    renderLayout();

    const desktopNavigation = screen.getByRole("navigation", {
      name: "Navegação principal",
    });
    const mobileNavigation = screen.getByRole("navigation", {
      name: "Navegação mobile",
    });
    expect(desktopNavigation).toHaveClass("hidden", "lg:flex");
    expect(mobileNavigation).toHaveClass("fixed", "inset-x-0", "bottom-0", "lg:hidden");
    expect(
      document.querySelector("header")!.compareDocumentPosition(desktopNavigation) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    expect(within(desktopNavigation).getByRole("link", { name: "Início" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(within(desktopNavigation).getByRole("link", { name: "Minhas fichas" })).toHaveAttribute(
      "href",
      "/fichas",
    );
    expect(within(desktopNavigation).getByRole("link", { name: "Fichas prontas" })).toHaveAttribute(
      "href",
      "/fichas-prontas",
    );
    expect(within(desktopNavigation).getByRole("link", { name: "Listas musculares" })).toHaveAttribute(
      "href",
      "/listas-musculares",
    );
    expect(within(desktopNavigation).getByRole("link", { name: "Exercícios" })).toHaveAttribute(
      "href",
      "/exercicios",
    );
    expect(within(desktopNavigation).getByRole("link", { name: "Treino ativo" })).toHaveAttribute(
      "href",
      "/treino-ativo",
    );

    expect(
      within(mobileNavigation).getByRole("link", { name: "Início" }),
    ).toHaveClass("min-h-12", "min-w-12");
    expect(
      within(mobileNavigation).getByRole("link", { name: "Treino ativo" }),
    ).toHaveAttribute("href", "/treino-ativo");
    expect(
      within(mobileNavigation).getByRole("link", { name: "Minhas fichas" }),
    ).toHaveAttribute("href", "/fichas");
    expect(
      within(mobileNavigation).getByRole("button", { name: "Mais destinos" }),
    ).toHaveAttribute("aria-expanded", "false");
    expect(
      within(mobileNavigation).queryByRole("link", { name: "Fichas prontas" }),
    ).not.toBeInTheDocument();
    fireEvent.click(
      within(mobileNavigation).getByRole("button", { name: "Mais destinos" }),
    );
    expect(
      within(mobileNavigation).getByRole("link", { name: "Fichas prontas" }),
    ).toHaveAttribute("href", "/fichas-prontas");
    expect(
      within(mobileNavigation).getByRole("link", { name: "Listas musculares" }),
    ).toHaveAttribute("href", "/listas-musculares");
    expect(
      within(mobileNavigation).getByRole("link", { name: "Exercícios" }),
    ).toHaveAttribute("href", "/exercicios");
    fireEvent.keyDown(document, { key: "Escape" });
    expect(
      within(mobileNavigation).queryByRole("link", { name: "Fichas prontas" }),
    ).not.toBeInTheDocument();
    expect(
      within(mobileNavigation).getByRole("button", { name: "Mais destinos" }),
    ).toHaveFocus();
    expect(screen.queryByRole("link", { name: "Registrar atividade" })).not.toBeInTheDocument();
  });

  it("toggles and persists the app color theme", async () => {
    renderLayout();

    fireEvent.click(screen.getByRole("button", { name: "Ativar tema claro" }));

    await waitFor(() => {
      expect(document.documentElement).toHaveAttribute("data-theme", "light");
      expect(window.localStorage.getItem("treino-abc-pro-theme")).toBe("light");
    });
    expect(screen.getByRole("button", { name: "Ativar tema escuro" })).toBeInTheDocument();
  });

  it("links the profile name and photo to the account and replaces failed images", () => {
    useAuthStore.setState({
      profile: {
        uid: "user-1",
        name: "Alex",
        email: "alex@example.com",
        photoURL: "https://example.com/profile.png",
        weeklyGoal: 4,
        createdAt: "2026-12-01T10:00:00.000Z",
      },
    });
    const { container } = renderLayout();

    expect(screen.getByRole("link", { name: "Conta de Alex" })).toHaveAttribute("href", "/conta");
    expect(screen.queryByText("alex@example.com")).not.toBeInTheDocument();

    fireEvent.error(container.querySelector("img")!);

    expect(container.querySelector("img")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Conta de Alex" })).toBeInTheDocument();
  });

  it("uses the existing sign-out action from the header button", () => {
    renderLayout();

    fireEvent.click(screen.getByRole("button", { name: "Sair da conta" }));

    expect(mocks.signOutCurrentUser).toHaveBeenCalledOnce();
  });
});

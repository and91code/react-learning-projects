import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { FirebasePageLayout } from "./firebase-page-layout";

describe("FirebasePageLayout", () => {
  afterEach(cleanup);

  it("exposes the authenticated destinations through a named navigation landmark", () => {
    render(
      <MemoryRouter initialEntries={["/"]}>
        <Routes>
          <Route element={<FirebasePageLayout />}>
            <Route index element={<p>Home content</p>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    expect(
      screen.getByRole("navigation", { name: "Navegação principal" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Início" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByRole("link", { name: "Minhas fichas" })).toHaveAttribute(
      "href",
      "/fichas",
    );
    expect(screen.getByRole("link", { name: "Fichas prontas" })).toHaveAttribute(
      "href",
      "/fichas-prontas",
    );
    expect(
      screen.getByRole("link", { name: "Listas musculares" }),
    ).toHaveAttribute("href", "/listas-musculares");
    expect(screen.getByRole("link", { name: "Treino ativo" })).toHaveAttribute(
      "href",
      "/treino-ativo",
    );
    expect(
      screen.queryByRole("link", { name: "Registrar atividade" }),
    ).not.toBeInTheDocument();
  });
});

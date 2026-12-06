import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { OnlineOnlyGate } from "./OnlineOnlyGate";

const originalOnline = navigator.onLine;

afterEach(() => {
  Object.defineProperty(navigator, "onLine", {
    configurable: true,
    value: originalOnline,
  });
});

describe("OnlineOnlyGate", () => {
  it("blocks the app and explains that changes are not saved while offline", () => {
    Object.defineProperty(navigator, "onLine", {
      configurable: true,
      value: true,
    });
    render(
      <OnlineOnlyGate>
        <p>Authenticated app</p>
      </OnlineOnlyGate>,
    );

    fireEvent(window, new Event("offline"));

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Nenhuma alteração é salva enquanto o aplicativo está offline.",
    );
    expect(screen.queryByText("Authenticated app")).not.toBeInTheDocument();
  });
});

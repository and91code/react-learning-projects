import { afterEach, describe, expect, it } from "vitest";
import { useAuthStore } from "./useAuthStore";

describe("useAuthStore", () => {
  afterEach(() => {
    useAuthStore.getState().reset();
  });

  it("clears the in-memory authentication and profile state", () => {
    useAuthStore.setState({
      status: "authenticated",
      profile: {
        uid: "user-1",
        name: "Alex",
        email: "alex@example.com",
        photoURL: null,
        weeklyGoal: 4,
        createdAt: "2026-12-01T10:00:00.000Z",
      },
      error: "stale error",
    });

    useAuthStore.getState().reset();

    expect(useAuthStore.getState()).toMatchObject({
      status: "loading",
      user: null,
      profile: null,
      error: "",
    });
  });
});

import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Firestore } from "firebase/firestore";

const mocks = vi.hoisted(() => ({
  doc: vi.fn(),
  getDocFromServer: vi.fn(),
  runTransaction: vi.fn(),
  transactionSet: vi.fn(),
}));

vi.mock("firebase/firestore", () => ({
  doc: mocks.doc,
  getDocFromServer: mocks.getDocFromServer,
  runTransaction: mocks.runTransaction,
}));

vi.mock("../services/network.service", () => ({
  assertOnline: vi.fn(),
}));

import {
  getUserProfile,
  saveUserProfile,
  updateUserProfile,
  updateUserWeeklyGoal,
} from "./user.repository";

const db = {} as Firestore;

describe("user repository", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.doc.mockReturnValue("profile-ref");
    mocks.getDocFromServer.mockResolvedValue({
      exists: () => true,
      data: () => ({ name: "Legacy User" }),
    });
    mocks.runTransaction.mockImplementation(async (_db, operation) =>
      operation({
        get: async () => ({
          exists: () => true,
          data: () => ({ name: "Legacy User", weeklyGoal: 6 }),
        }),
        set: mocks.transactionSet,
      }),
    );
  });

  it("routes an incomplete stored profile to profile setup instead of failing auth", async () => {
    await expect(getUserProfile(db, "user-1")).resolves.toBeNull();
  });

  it("repairs an incomplete profile document when the user confirms their profile", async () => {
    const savedProfile = await saveUserProfile(db, {
      uid: "user-1",
      name: "Confirmed Name",
      email: "user@example.com",
      photoURL: null,
      createdAt: "2026-12-05T12:00:00.000Z",
    });

    expect(savedProfile).toEqual({
      uid: "user-1",
      name: "Confirmed Name",
      email: "user@example.com",
      photoURL: null,
      weeklyGoal: 6,
      createdAt: "2026-12-05T12:00:00.000Z",
    });
    expect(mocks.transactionSet).toHaveBeenCalledWith(
      "profile-ref",
      savedProfile,
    );
  });

  it("rejects a profile document owned by another user", async () => {
    mocks.getDocFromServer.mockResolvedValueOnce({
      exists: () => true,
      data: () => ({
        uid: "other-user",
        name: "Other User",
        email: "other@example.com",
        createdAt: "2026-12-05T12:00:00.000Z",
      }),
    });

    await expect(getUserProfile(db, "user-1")).rejects.toThrow(
      "The stored profile does not match the authenticated user.",
    );
  });

  it("updates the weekly goal while preserving the rest of the profile", async () => {
    const storedProfile = {
      uid: "user-1",
      name: "User One",
      email: "user@example.com",
      photoURL: null,
      weeklyGoal: 4,
      createdAt: "2026-12-05T12:00:00.000Z",
    };
    mocks.runTransaction.mockImplementationOnce(async (_db, operation) =>
      operation({
        get: async () => ({
          exists: () => true,
          data: () => storedProfile,
        }),
        set: mocks.transactionSet,
      }),
    );

    await expect(updateUserWeeklyGoal(db, "user-1", 5)).resolves.toEqual({
      ...storedProfile,
      weeklyGoal: 5,
    });
    expect(mocks.transactionSet).toHaveBeenCalledWith(
      "profile-ref",
      { ...storedProfile, weeklyGoal: 5 },
    );
  });

  it("updates the editable profile fields without changing account settings", async () => {
    const storedProfile = {
      uid: "user-1",
      name: "User One",
      email: "user@example.com",
      photoURL: null,
      weeklyGoal: 4,
      createdAt: "2026-12-05T12:00:00.000Z",
    };
    mocks.runTransaction.mockImplementationOnce(async (_db, operation) =>
      operation({
        get: async () => ({
          exists: () => true,
          data: () => storedProfile,
        }),
        set: mocks.transactionSet,
      }),
    );

    await expect(
      updateUserProfile(db, "user-1", {
        name: "New Name",
        photoURL: "https://example.com/photo.png",
      }),
    ).resolves.toEqual({
      ...storedProfile,
      name: "New Name",
      photoURL: "https://example.com/photo.png",
    });
  });
});

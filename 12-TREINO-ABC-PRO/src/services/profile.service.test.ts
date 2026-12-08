import type { User } from "firebase/auth";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getFirebaseServices: vi.fn(),
  persistUserProfile: vi.fn(),
  reauthenticateWithGoogle: vi.fn(),
  updateProfile: vi.fn(),
}));

vi.mock("firebase/auth", () => ({
  updateProfile: mocks.updateProfile,
}));

vi.mock("../config/firebase", () => ({
  getFirebaseServices: mocks.getFirebaseServices,
}));

vi.mock("../repositories/user.repository", () => ({
  saveUserProfile: vi.fn(),
  updateUserProfile: mocks.persistUserProfile,
  updateUserWeeklyGoal: vi.fn(),
}));

vi.mock("./auth.service", () => ({
  reauthenticateWithGoogle: mocks.reauthenticateWithGoogle,
}));

import { refreshGoogleUserProfile } from "./profile.service";

describe("refreshGoogleUserProfile", () => {
  const user = { uid: "user-1" } as User;
  const googleProfile = {
    name: "Alex Example",
    photoURL: "https://example.com/alex.png",
  };
  const savedProfile = {
    uid: "user-1",
    ...googleProfile,
    email: "alex@example.com",
    weeklyGoal: 4,
    createdAt: "2026-12-01T10:00:00.000Z",
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getFirebaseServices.mockReturnValue({ db: { name: "firestore" } });
    mocks.reauthenticateWithGoogle.mockResolvedValue(googleProfile);
    mocks.updateProfile.mockResolvedValue(undefined);
    mocks.persistUserProfile.mockResolvedValue(savedProfile);
  });

  it("updates Firebase Authentication and persists the Google profile in Firestore", async () => {
    await expect(refreshGoogleUserProfile(user)).resolves.toEqual(savedProfile);

    expect(mocks.updateProfile).toHaveBeenCalledWith(user, {
      displayName: googleProfile.name,
      photoURL: googleProfile.photoURL,
    });
    expect(mocks.persistUserProfile).toHaveBeenCalledWith(
      { name: "firestore" },
      user.uid,
      googleProfile,
    );
  });

  it("does not write the profile if updating Firebase Authentication fails", async () => {
    mocks.updateProfile.mockRejectedValue(new Error("Auth update failed"));

    await expect(refreshGoogleUserProfile(user)).rejects.toThrow("Auth update failed");
    expect(mocks.persistUserProfile).not.toHaveBeenCalled();
  });
});

import type { User } from "firebase/auth";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getAdditionalUserInfo: vi.fn(),
  reauthenticateWithPopup: vi.fn(),
}));

vi.mock("firebase/auth", () => ({
  getAdditionalUserInfo: mocks.getAdditionalUserInfo,
  GoogleAuthProvider: class GoogleAuthProvider {},
  onAuthStateChanged: vi.fn(),
  reauthenticateWithPopup: mocks.reauthenticateWithPopup,
  signInWithPopup: vi.fn(),
  signOut: vi.fn(),
}));

vi.mock("../config/firebase", () => ({
  getFirebaseServices: () => ({ auth: {} }),
}));

import { reauthenticateWithGoogle } from "./auth.service";

describe("reauthenticateWithGoogle", () => {
  const user = { uid: "user-1" } as User;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns the name and photo from the reauthenticated Google profile", async () => {
    const credential = { user: { uid: "user-1" } };
    mocks.reauthenticateWithPopup.mockResolvedValue(credential);
    mocks.getAdditionalUserInfo.mockReturnValue({
      profile: { name: "Alex Example", picture: "https://example.com/alex.png" },
    });

    await expect(reauthenticateWithGoogle(user)).resolves.toEqual({
      name: "Alex Example",
      photoURL: "https://example.com/alex.png",
    });
    expect(mocks.reauthenticateWithPopup).toHaveBeenCalledWith(
      user,
      expect.any(Object),
    );
  });

  it("surfaces an error when Google does not return the required profile values", async () => {
    mocks.reauthenticateWithPopup.mockResolvedValue({
      user: { uid: "user-1" },
    });
    mocks.getAdditionalUserInfo.mockReturnValue({ profile: { name: "Alex" } });

    await expect(reauthenticateWithGoogle(user)).rejects.toThrow(
      "O Google não retornou o nome e a foto da conta.",
    );
  });
});

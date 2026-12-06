import { describe, expect, it } from "vitest";
import { ProfileSetupSchema } from "./auth.schemas";

describe("profile setup schema", () => {
  it("accepts a confirmed name with an optional photo URL", () => {
    expect(
      ProfileSetupSchema.safeParse({
        name: "Ana",
        photoURL: "",
      }).success,
    ).toBe(true);

    expect(
      ProfileSetupSchema.safeParse({
        name: "Ana",
        photoURL: "https://example.com/photo.jpg",
      }).success,
    ).toBe(true);
  });

  it("rejects a blank name and malformed photo URL", () => {
    expect(
      ProfileSetupSchema.safeParse({
        name: "  ",
        photoURL: "",
      }).success,
    ).toBe(false);

    expect(
      ProfileSetupSchema.safeParse({
        name: "Ana",
        photoURL: "not-a-url",
      }).success,
    ).toBe(false);
  });
});

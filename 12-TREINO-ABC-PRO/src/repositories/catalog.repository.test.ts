import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Firestore } from "firebase/firestore";
import {
  approvedMuscleLists,
  approvedPresetSheets,
} from "../data/approved-workout-catalog";

const mocks = vi.hoisted(() => ({
  collection: vi.fn(),
  getDocsFromServer: vi.fn(),
}));

vi.mock("firebase/firestore", () => ({
  collection: mocks.collection,
  getDocsFromServer: mocks.getDocsFromServer,
}));

vi.mock("../services/network.service", () => ({
  assertOnline: vi.fn(),
}));

import { listMuscleLists, listPresetSheets } from "./catalog.repository";

describe("catalog repository", () => {
  const db = {} as Firestore;

  beforeEach(() => {
    vi.clearAllMocks();
    mocks.collection.mockImplementation((_db, path) => path);
    mocks.getDocsFromServer.mockResolvedValue({ docs: [] });
  });

  it("uses the consolidated approved presets over stale Firestore records and retains additional records", async () => {
    const approvedBeginnerSheet = approvedPresetSheets.find(
      (preset) => preset.id === "B1",
    )!;
    const extraFirestorePreset = {
      ...approvedBeginnerSheet,
      id: "LEGACY_EXTRA",
      title: "Additional Firestore preset",
    };
    mocks.getDocsFromServer.mockResolvedValueOnce({
      docs: [
        {
          id: "B1",
          data: () => ({ ...approvedBeginnerSheet, title: "Old Firestore title" }),
        },
        {
          id: "LEGACY_EXTRA",
          data: () => extraFirestorePreset,
        },
      ],
    });

    const presets = await listPresetSheets(db);

    expect(presets).toHaveLength(22);
    expect(presets.find((preset) => preset.id === "B1")?.title).toBe(
      "Adaptação Full Body Máquina & Corpo (2x a 3x/semana)",
    );
    expect(presets.map((preset) => preset.id)).toContain("B7");
    expect(presets.map((preset) => preset.id)).toContain("LEGACY_EXTRA");
    expect(mocks.collection).toHaveBeenCalledWith(db, "preset_sheets");
  });

  it("uses the consolidated approved muscle lists over stale Firestore records", async () => {
    const approvedList = approvedMuscleLists.find(
      (list) => list.id === "L-PEITO-01",
    )!;
    mocks.getDocsFromServer.mockResolvedValueOnce({
      docs: [
        {
          id: approvedList.id,
          data: () => ({ ...approvedList, title: "Old Firestore list title" }),
        },
      ],
    });

    const lists = await listMuscleLists(db);

    expect(lists).toHaveLength(55);
    expect(lists.find((list) => list.id === approvedList.id)?.title).toBe(
      "Peitoral Iniciante Máquinas & Corpo",
    );
    expect(mocks.collection).toHaveBeenCalledWith(db, "muscle_lists");
  });
});

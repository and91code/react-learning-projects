import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Firestore, Transaction } from "firebase/firestore";

const mocks = vi.hoisted(() => ({
  collection: vi.fn(),
  doc: vi.fn(),
  getDocFromServer: vi.fn(),
  getDocsFromServer: vi.fn(),
  query: vi.fn(),
  runTransaction: vi.fn(),
  where: vi.fn(),
  assertOnline: vi.fn(),
  transactionGet: vi.fn(),
  transactionSet: vi.fn(),
  transactionDelete: vi.fn(),
}));

vi.mock("firebase/firestore", () => ({
  collection: mocks.collection,
  doc: mocks.doc,
  getDocFromServer: mocks.getDocFromServer,
  getDocsFromServer: mocks.getDocsFromServer,
  query: mocks.query,
  runTransaction: mocks.runTransaction,
  where: mocks.where,
}));

vi.mock("../services/network.service", () => ({
  assertOnline: mocks.assertOnline,
}));

import {
  createPersonalExercise,
  deletePersonalExercise,
  listPersonalExercises,
  updatePersonalExercise,
} from "./personal-exercise.repository";

const db = {} as Firestore;
const exerciseFields = {
  name: "Supino reto",
  primaryMuscleTag: "PEITO" as const,
  muscleGroup: "PEITO" as const,
  secondaryMuscleTags: ["TRICEPS" as const],
  difficulty: "MEDIO" as const,
  equipment: "Barra",
  sets: 4,
  reps: "8-12",
  weightKg: 40,
  notes: "Controlar a descida",
  defaultRestSeconds: 90,
  mechanicType: "Composto" as const,
  instructions: "Manter escápulas retraídas.",
};

describe("personal exercise repository", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.collection.mockReturnValue("user-exercises-collection");
    mocks.query.mockReturnValue("query");
    mocks.where.mockReturnValue("where");
    mocks.doc.mockImplementation((...args: unknown[]) =>
      args.length === 1
        ? { id: "exercise-new" }
        : { id: args[2], collection: args[1] },
    );
    mocks.transactionGet.mockResolvedValue({
      exists: () => false,
      id: "exercise-new",
      data: () => undefined,
    });
    mocks.runTransaction.mockImplementation(
      async (_database, operation: (transaction: Transaction) => unknown) =>
        operation({
          get: mocks.transactionGet,
          set: mocks.transactionSet,
          delete: mocks.transactionDelete,
        } as unknown as Transaction),
    );
  });

  it("lists only the authenticated user's exercises and normalizes legacy fields", async () => {
    mocks.getDocsFromServer.mockResolvedValueOnce({
      docs: [
        {
          id: "exercise-old",
          data: () => ({
            userId: "user-1",
            name: "Remada",
            muscleGroup: "COSTAS",
            sets: 3,
            reps: "10",
            weightKg: 20,
            defaultSets: 5,
            defaultReps: "12",
            suggestedWeightKg: 35,
          }),
        },
      ],
    });

    const listed = await listPersonalExercises(db, "user-1");
    expect(listed).toMatchObject([
      {
        id: "exercise-old",
        userId: "user-1",
        primaryMuscleTag: "COSTAS",
        secondaryMuscleTags: [],
        sets: 3,
        reps: "10",
        weightKg: 20,
      },
    ]);
    expect(listed[0]).not.toHaveProperty("defaultSets");
    expect(listed[0]).not.toHaveProperty("defaultReps");
    expect(listed[0]).not.toHaveProperty("suggestedWeightKg");
    expect(listed[0].difficulty).toBeUndefined();
    expect(listed[0].mechanicType).toBeUndefined();
    expect(mocks.where).toHaveBeenCalledWith("userId", "==", "user-1");
  });

  it("creates a fresh identity and associates the exercise to its owner", async () => {
    const created = await createPersonalExercise(db, "user-1", exerciseFields);

    expect(created).toMatchObject({
      ...exerciseFields,
      id: "exercise-new",
      userId: "user-1",
    });
    expect(created).not.toHaveProperty("defaultSets");
    expect(created).not.toHaveProperty("defaultReps");
    expect(created).not.toHaveProperty("suggestedWeightKg");
    expect(mocks.transactionSet).toHaveBeenCalledWith(
      { id: "exercise-new" },
      created,
    );
  });

  it("updates and deletes only records owned by the requesting user", async () => {
    mocks.transactionGet.mockResolvedValue({
      exists: () => true,
      id: "exercise-1",
      data: () => ({
        ...exerciseFields,
        defaultSets: 3,
        defaultReps: "10",
        suggestedWeightKg: 20,
        id: "exercise-1",
        userId: "user-1",
      }),
    });

    const updated = await updatePersonalExercise(db, "user-1", "exercise-1", {
      ...exerciseFields,
      name: "Supino inclinado",
    });
    expect(mocks.transactionSet).toHaveBeenCalledWith(
      { id: "exercise-1", collection: "user_exercises" },
      expect.objectContaining({ name: "Supino inclinado", userId: "user-1" }),
    );
    expect(updated).not.toHaveProperty("defaultSets");
    expect(updated).not.toHaveProperty("defaultReps");
    expect(updated).not.toHaveProperty("suggestedWeightKg");

    await expect(
      updatePersonalExercise(db, "user-2", "exercise-1", exerciseFields),
    ).rejects.toThrow("The requested exercise does not belong to this user.");
    await expect(
      deletePersonalExercise(db, "user-2", "exercise-1"),
    ).rejects.toThrow("The requested exercise does not belong to this user.");
    expect(mocks.transactionDelete).not.toHaveBeenCalled();
  });
});

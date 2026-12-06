import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Firestore, Transaction } from "firebase/firestore";

const mocks = vi.hoisted(() => ({
  collection: vi.fn(),
  doc: vi.fn(),
  getDocFromServer: vi.fn(),
  getDocsFromServer: vi.fn(),
  orderBy: vi.fn(),
  query: vi.fn(),
  runTransaction: vi.fn(),
  where: vi.fn(),
  assertOnline: vi.fn(),
  transactionSet: vi.fn(),
  transactionGet: vi.fn(),
}));

vi.mock("firebase/firestore", () => ({
  collection: mocks.collection,
  doc: mocks.doc,
  getDocFromServer: mocks.getDocFromServer,
  getDocsFromServer: mocks.getDocsFromServer,
  orderBy: mocks.orderBy,
  query: mocks.query,
  runTransaction: mocks.runTransaction,
  where: mocks.where,
}));

vi.mock("../services/network.service", () => ({
  assertOnline: mocks.assertOnline,
}));

import {
  getActivityLog,
  listActivityLogsForDate,
  listDailyCheckins,
  recordActivity,
} from "./activity.repository";

const db = {} as Firestore;

const activityLog = {
  userId: "user-1",
  type: "CARDIO" as const,
  title: "Corrida",
  executedAt: "2026-12-05T12:00:00.000Z",
  dateKey: "2026-12-05",
  summaryMetrics: { durationMinutes: 30 },
};

describe("activity repository", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.collection.mockReturnValue("activity-logs-collection");
    mocks.getDocsFromServer.mockResolvedValue({ docs: [] });
    mocks.orderBy.mockReturnValue("order-by");
    mocks.query.mockReturnValue("query");
    mocks.where.mockReturnValue("where");
    mocks.doc.mockImplementation((...args: unknown[]) =>
      args.length === 1
        ? { id: "activity-1" }
        : { id: args[2], collection: args[1] },
    );
    mocks.transactionGet.mockResolvedValue({
      exists: () => false,
      data: () => undefined,
    });
    mocks.runTransaction.mockImplementation(
      async (_database, operation: (transaction: Transaction) => unknown) =>
        operation({
          get: mocks.transactionGet,
          set: mocks.transactionSet,
        } as unknown as Transaction),
    );
  });

  it("writes the activity and first daily check-in in one transaction", async () => {
    await recordActivity(db, activityLog);

    expect(mocks.runTransaction).toHaveBeenCalledOnce();
    expect(mocks.transactionSet).toHaveBeenCalledTimes(2);
    expect(mocks.transactionSet).toHaveBeenCalledWith(
      { id: "activity-1" },
      { ...activityLog, id: "activity-1" },
    );
    expect(mocks.transactionSet).toHaveBeenCalledWith(
      { id: "user-1_2026-12-05", collection: "daily_checkins" },
      {
        id: "user-1_2026-12-05",
        userId: "user-1",
        dateKey: "2026-12-05",
        activitiesCount: 1,
        activityTypes: ["CARDIO"],
        lastUpdatedAt: activityLog.executedAt,
      },
    );
  });

  it("increments an existing check-in and keeps activity types unique", async () => {
    mocks.transactionGet.mockResolvedValueOnce({
      exists: () => true,
      data: () => ({
        id: "user-1_2026-12-05",
        userId: "user-1",
        dateKey: "2026-12-05",
        activitiesCount: 2,
        activityTypes: ["CARDIO"],
        lastUpdatedAt: "2026-12-05T10:00:00.000Z",
      }),
    });

    await recordActivity(db, activityLog);

    expect(mocks.transactionSet).toHaveBeenCalledWith(
      { id: "user-1_2026-12-05", collection: "daily_checkins" },
      {
        id: "user-1_2026-12-05",
        userId: "user-1",
        dateKey: "2026-12-05",
        activitiesCount: 3,
        activityTypes: ["CARDIO"],
        lastUpdatedAt: activityLog.executedAt,
      },
    );
  });

  it("orders the selected day's activity records by execution time", async () => {
    mocks.getDocsFromServer.mockResolvedValueOnce({
      docs: [
        {
          id: "activity-earlier",
          data: () => ({
            ...activityLog,
            executedAt: "2026-12-05T09:00:00.000Z",
          }),
        },
        {
          id: "activity-later",
          data: () => ({
            ...activityLog,
            executedAt: "2026-12-05T13:00:00.000Z",
          }),
        },
      ],
    });

    const logs = await listActivityLogsForDate(
      db,
      "user-1",
      "2026-12-05",
    );

    expect(logs.map((log) => log.id)).toEqual([
      "activity-earlier",
      "activity-later",
    ]);
    expect(mocks.orderBy).toHaveBeenCalledWith("executedAt", "asc");
  });

  it("loads an activity record by id and verifies its owner", async () => {
    mocks.getDocFromServer.mockResolvedValueOnce({
      exists: () => true,
      id: "activity-1",
      data: () => activityLog,
    });

    await expect(getActivityLog(db, "user-1", "activity-1")).resolves.toEqual({
      ...activityLog,
      id: "activity-1",
    });
    expect(mocks.doc).toHaveBeenCalledWith(db, "activity_logs", "activity-1");

    mocks.getDocFromServer.mockResolvedValueOnce({
      exists: () => true,
      id: "activity-2",
      data: () => ({ ...activityLog, userId: "user-2" }),
    });
    await expect(getActivityLog(db, "user-1", "activity-2")).rejects.toThrow(
      "The activity log does not belong to this user.",
    );
  });

  it("loads only check-ins for the authenticated user query", async () => {
    mocks.getDocsFromServer.mockResolvedValueOnce({
      docs: [
        {
          id: "user-1_2026-12-05",
          data: () => ({
            id: "user-1_2026-12-05",
            userId: "user-1",
            dateKey: "2026-12-05",
            activitiesCount: 1,
            activityTypes: ["CARDIO"],
            lastUpdatedAt: activityLog.executedAt,
          }),
        },
        {
          id: "user-1_2026-12-04",
          data: () => ({
            id: "user-1_2026-12-04",
            userId: "user-1",
            dateKey: "2026-12-04",
            activitiesCount: 1,
            activityTypes: ["CARDIO"],
            lastUpdatedAt: "2026-12-04T10:00:00.000Z",
          }),
        },
      ],
    });

    await expect(listDailyCheckins(db, "user-1")).resolves.toMatchObject([
      { userId: "user-1", dateKey: "2026-12-04" },
      { userId: "user-1", dateKey: "2026-12-05" },
    ]);
    expect(mocks.where).toHaveBeenCalledWith("userId", "==", "user-1");
    expect(mocks.orderBy).not.toHaveBeenCalled();
  });
});

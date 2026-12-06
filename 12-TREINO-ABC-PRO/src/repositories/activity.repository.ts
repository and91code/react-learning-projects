import {
  collection,
  doc,
  getDocFromServer,
  getDocsFromServer,
  orderBy,
  query,
  runTransaction,
  type Firestore,
  type Transaction,
  where,
} from "firebase/firestore";
import {
  ActivityLogSchema,
  DailyCheckinSchema,
  type ActivityLog,
  type DailyCheckin,
} from "../schemas/fitness.schemas";
import { assertOnline } from "../services/network.service";

export async function recordActivity(
  db: Firestore,
  activityLog: ActivityLog,
): Promise<ActivityLog> {
  assertOnline();
  const activityRef = doc(collection(db, "activity_logs"));
  const validatedLog = ActivityLogSchema.parse({
    ...activityLog,
    id: activityRef.id,
  });

  await runTransaction(db, (transaction) =>
    writeActivityAndCheckin(transaction, db, activityRef, validatedLog),
  );

  return validatedLog;
}

export async function listDailyCheckins(
  db: Firestore,
  userId: string,
): Promise<DailyCheckin[]> {
  assertOnline();
  const checkinsQuery = query(
    collection(db, "daily_checkins"),
    where("userId", "==", userId),
  );
  const snapshot = await getDocsFromServer(checkinsQuery);

  return snapshot.docs
    .map((checkinDoc) => {
      const checkin = DailyCheckinSchema.parse(checkinDoc.data());
      if (checkin.userId !== userId) {
        throw new Error("A daily check-in does not belong to this user.");
      }
      return checkin;
    })
    .sort((left, right) => left.dateKey.localeCompare(right.dateKey));
}

export async function listActivityLogsForDate(
  db: Firestore,
  userId: string,
  dateKey: string,
): Promise<ActivityLog[]> {
  assertOnline();
  const logsQuery = query(
    collection(db, "activity_logs"),
    where("userId", "==", userId),
    where("dateKey", "==", dateKey),
    orderBy("executedAt", "asc"),
  );
  const snapshot = await getDocsFromServer(logsQuery);

  return snapshot.docs.map((logDoc) => {
    const activityLog = ActivityLogSchema.parse({
      ...logDoc.data(),
      id: logDoc.id,
    });
    if (
      activityLog.userId !== userId ||
      activityLog.dateKey !== dateKey
    ) {
      throw new Error("An activity log does not match the requested date.");
    }
    return activityLog;
  });
}

export async function getActivityLog(
  db: Firestore,
  userId: string,
  activityId: string,
): Promise<ActivityLog | null> {
  assertOnline();
  const activityRef = doc(db, "activity_logs", activityId);
  const snapshot = await getDocFromServer(activityRef);
  if (!snapshot.exists()) return null;

  const activityLog = ActivityLogSchema.parse({
    ...snapshot.data(),
    id: snapshot.id,
  });
  if (activityLog.userId !== userId) {
    throw new Error("The activity log does not belong to this user.");
  }
  return activityLog;
}

export async function writeActivityAndCheckin(
  transaction: Transaction,
  db: Firestore,
  activityRef: ReturnType<typeof doc>,
  activityLog: ActivityLog,
): Promise<void> {
  const validatedLog = ActivityLogSchema.parse(activityLog);
  const checkinId = `${validatedLog.userId}_${validatedLog.dateKey}`;
  const checkinRef = doc(db, "daily_checkins", checkinId);
  const checkinSnapshot = await transaction.get(checkinRef);

  let checkin: DailyCheckin;
  if (checkinSnapshot.exists()) {
    const existing = DailyCheckinSchema.parse(checkinSnapshot.data());
    if (
      existing.id !== checkinId ||
      existing.userId !== validatedLog.userId ||
      existing.dateKey !== validatedLog.dateKey
    ) {
      throw new Error("The daily check-in does not match this activity.");
    }

    checkin = DailyCheckinSchema.parse({
      ...existing,
      activitiesCount: existing.activitiesCount + 1,
      activityTypes: [...new Set([...existing.activityTypes, validatedLog.type])],
      lastUpdatedAt: validatedLog.executedAt,
    });
  } else {
    checkin = DailyCheckinSchema.parse({
      id: checkinId,
      userId: validatedLog.userId,
      dateKey: validatedLog.dateKey,
      activitiesCount: 1,
      activityTypes: [validatedLog.type],
      lastUpdatedAt: validatedLog.executedAt,
    });
  }

  transaction.set(activityRef, validatedLog);
  transaction.set(checkinRef, checkin);
}

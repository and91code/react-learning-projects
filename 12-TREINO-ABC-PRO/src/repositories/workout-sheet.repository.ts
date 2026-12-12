import {
  collection,
  doc,
  getDocFromServer,
  getDocsFromServer,
  query,
  runTransaction,
  where,
  type Firestore,
} from "firebase/firestore";
import {
  NewWorkoutSheetSchema,
  WorkoutSheetSchema,
  type NewWorkoutSheet,
  type WorkoutSheet,
} from "../schemas/fitness.schemas";
import { assertOnline } from "../services/network.service";

const MAX_SHEETS_PER_USER = 5;

export async function listWorkoutSheets(
  db: Firestore,
  userId: string,
): Promise<WorkoutSheet[]> {
  assertOnline();
  const sheetsQuery = query(
    collection(db, "workout_sheets"),
    where("userId", "==", userId),
  );
  const snapshot = await getDocsFromServer(sheetsQuery);

  return snapshot.docs
    .map((sheetDoc) =>
      WorkoutSheetSchema.parse({ ...sheetDoc.data(), id: sheetDoc.id }),
    )
    .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt));
}

export async function getWorkoutSheet(
  db: Firestore,
  userId: string,
  sheetId: string,
): Promise<WorkoutSheet | null> {
  assertOnline();
  const snapshot = await getDocFromServer(
    doc(db, "workout_sheets", sheetId),
  );

  if (!snapshot.exists()) {
    return null;
  }

  const sheet = WorkoutSheetSchema.parse({
    ...snapshot.data(),
    id: snapshot.id,
  });
  if (sheet.userId !== userId) {
    throw new Error("The requested workout sheet does not belong to this user.");
  }

  return sheet;
}

export async function createWorkoutSheet(
  db: Firestore,
  input: Omit<NewWorkoutSheet, "id">,
): Promise<WorkoutSheet> {
  assertOnline();
  const existingSheets = await getDocsFromServer(
    query(
      collection(db, "workout_sheets"),
      where("userId", "==", input.userId),
    ),
  );
  if (existingSheets.size >= MAX_SHEETS_PER_USER) {
    throw new Error(`A user can create at most ${MAX_SHEETS_PER_USER} sheets.`);
  }

  const sheetRef = doc(collection(db, "workout_sheets"));
  const sheet = NewWorkoutSheetSchema.parse({ ...input, id: sheetRef.id });
  await runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(sheetRef);
    if (snapshot.exists()) {
      throw new Error("A workout sheet with this identifier already exists.");
    }
    transaction.set(sheetRef, sheet);
  });
  return sheet;
}

export async function updateWorkoutSheet(
  db: Firestore,
  userId: string,
  sheetId: string,
  updates: Pick<NewWorkoutSheet, "title" | "description" | "lists" | "level">,
): Promise<WorkoutSheet> {
  assertOnline();
  const sheetRef = doc(db, "workout_sheets", sheetId);
  return runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(sheetRef);

    if (!snapshot.exists()) {
      throw new Error("The workout sheet no longer exists.");
    }

    const currentSheet = WorkoutSheetSchema.parse({
      ...snapshot.data(),
      id: snapshot.id,
    });
    if (currentSheet.userId !== userId) {
      throw new Error(
        "The requested workout sheet does not belong to this user.",
      );
    }

    const updatedSheet = WorkoutSheetSchema.parse({
      ...currentSheet,
      ...updates,
      updatedAt: new Date().toISOString(),
    });
    NewWorkoutSheetSchema.parse(updatedSheet);
    const firestoreData = { ...updatedSheet };
    if (firestoreData.description === undefined) {
      delete firestoreData.description;
    }
    transaction.set(sheetRef, firestoreData);
    return updatedSheet;
  });
}

export async function deleteWorkoutSheet(
  db: Firestore,
  userId: string,
  sheetId: string,
): Promise<void> {
  assertOnline();
  const sheetRef = doc(db, "workout_sheets", sheetId);
  await runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(sheetRef);
    if (!snapshot.exists()) {
      throw new Error("The workout sheet no longer exists.");
    }

    const sheet = WorkoutSheetSchema.parse({
      ...snapshot.data(),
      id: snapshot.id,
    });
    if (sheet.userId !== userId) {
      throw new Error("The requested workout sheet does not belong to this user.");
    }
    transaction.delete(sheetRef);
  });
}

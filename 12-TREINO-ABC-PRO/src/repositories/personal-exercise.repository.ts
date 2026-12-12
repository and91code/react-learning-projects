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
  PersonalExerciseSchema,
  type PersonalExercise as PersonalExerciseRecord,
} from "../schemas/fitness.schemas";
import { assertOnline } from "../services/network.service";

const PERSONAL_EXERCISES_COLLECTION = "user_exercises";

export type PersonalExercise = PersonalExerciseRecord;
export type PersonalExerciseFields = Omit<PersonalExercise, "id" | "userId">;

export async function listPersonalExercises(
  db: Firestore,
  userId: string,
): Promise<PersonalExercise[]> {
  assertOnline();
  const exercisesQuery = query(
    collection(db, PERSONAL_EXERCISES_COLLECTION),
    where("userId", "==", userId),
  );
  const snapshot = await getDocsFromServer(exercisesQuery);

  return snapshot.docs.map((exerciseDoc) => {
    const exercise = PersonalExerciseSchema.parse({
      ...exerciseDoc.data(),
      id: exerciseDoc.id,
    });
    if (exercise.userId !== userId) {
      throw new Error("A personal exercise does not belong to this user.");
    }
    return exercise;
  });
}

export async function getPersonalExercise(
  db: Firestore,
  userId: string,
  exerciseId: string,
): Promise<PersonalExercise | null> {
  assertOnline();
  const exerciseRef = doc(db, PERSONAL_EXERCISES_COLLECTION, exerciseId);
  const snapshot = await getDocFromServer(exerciseRef);
  if (!snapshot.exists()) return null;

  const exercise = PersonalExerciseSchema.parse({
    ...snapshot.data(),
    id: snapshot.id,
  });
  if (exercise.userId !== userId) {
    throw new Error("The requested exercise does not belong to this user.");
  }
  return exercise;
}

export async function createPersonalExercise(
  db: Firestore,
  userId: string,
  fields: PersonalExerciseFields,
): Promise<PersonalExercise> {
  assertOnline();
  const exerciseRef = doc(collection(db, PERSONAL_EXERCISES_COLLECTION));
  const exercise = PersonalExerciseSchema.parse({
    ...fields,
    id: exerciseRef.id,
    userId,
  });

  await runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(exerciseRef);
    if (snapshot.exists()) {
      throw new Error("A personal exercise with this identifier already exists.");
    }
    transaction.set(exerciseRef, exercise);
  });
  return exercise;
}

export async function updatePersonalExercise(
  db: Firestore,
  userId: string,
  exerciseId: string,
  fields: PersonalExerciseFields,
): Promise<PersonalExercise> {
  assertOnline();
  const exerciseRef = doc(db, PERSONAL_EXERCISES_COLLECTION, exerciseId);
  return runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(exerciseRef);
    if (!snapshot.exists()) {
      throw new Error("The personal exercise no longer exists.");
    }

    const currentExercise = PersonalExerciseSchema.parse({
      ...snapshot.data(),
      id: snapshot.id,
    });
    if (currentExercise.userId !== userId) {
      throw new Error("The requested exercise does not belong to this user.");
    }

    const updatedExercise = PersonalExerciseSchema.parse({
      ...fields,
      id: exerciseId,
      userId,
    });
    transaction.set(exerciseRef, updatedExercise);
    return updatedExercise;
  });
}

export async function deletePersonalExercise(
  db: Firestore,
  userId: string,
  exerciseId: string,
): Promise<void> {
  assertOnline();
  const exerciseRef = doc(db, PERSONAL_EXERCISES_COLLECTION, exerciseId);
  await runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(exerciseRef);
    if (!snapshot.exists()) {
      throw new Error("The personal exercise no longer exists.");
    }

    const exercise = PersonalExerciseSchema.parse({
      ...snapshot.data(),
      id: snapshot.id,
    });
    if (exercise.userId !== userId) {
      throw new Error("The requested exercise does not belong to this user.");
    }
    transaction.delete(exerciseRef);
  });
}

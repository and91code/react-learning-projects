import {
  doc,
  getDocFromServer,
  runTransaction,
  type Firestore,
} from "firebase/firestore";
import {
  UserProfileSchema,
  type UserProfile,
} from "../schemas/fitness.schemas";
import { assertOnline } from "../services/network.service";

function parseUserProfile(
  data: unknown,
  expectedUid: string,
): UserProfile | null {
  const storedUid =
    typeof data === "object" && data !== null && "uid" in data
      ? data.uid
      : undefined;
  if (typeof storedUid === "string" && storedUid !== expectedUid) {
    throw new Error("The stored profile does not match the authenticated user.");
  }

  const result = UserProfileSchema.safeParse(data);
  return result.success ? result.data : null;
}

export async function getUserProfile(
  db: Firestore,
  uid: string,
): Promise<UserProfile | null> {
  assertOnline();
  const snapshot = await getDocFromServer(doc(db, "users", uid));

  if (!snapshot.exists()) {
    return null;
  }

  return parseUserProfile(snapshot.data(), uid);
}

export async function saveUserProfile(
  db: Firestore,
  profile: Omit<UserProfile, "weeklyGoal"> & { weeklyGoal?: number },
): Promise<UserProfile> {
  assertOnline();
  const validatedProfile = UserProfileSchema.parse(profile);
  const profileRef = doc(db, "users", validatedProfile.uid);

  return runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(profileRef);

    if (snapshot.exists()) {
      const existingData = snapshot.data();
      const existingProfile = parseUserProfile(existingData, validatedProfile.uid);
      if (existingProfile) return existingProfile;

      const existingWeeklyGoal =
        UserProfileSchema.shape.weeklyGoal.safeParse(existingData.weeklyGoal);
      const existingCreatedAt =
        UserProfileSchema.shape.createdAt.safeParse(existingData.createdAt);
      const repairedProfile = UserProfileSchema.parse({
        ...validatedProfile,
        ...(existingWeeklyGoal.success
          ? { weeklyGoal: existingWeeklyGoal.data }
          : {}),
        ...(existingCreatedAt.success
          ? { createdAt: existingCreatedAt.data }
          : {}),
      });
      transaction.set(profileRef, repairedProfile);
      return repairedProfile;
    }

    transaction.set(profileRef, validatedProfile);
    return validatedProfile;
  });
}

export async function updateUserWeeklyGoal(
  db: Firestore,
  uid: string,
  weeklyGoal: number,
): Promise<UserProfile> {
  assertOnline();
  const validatedWeeklyGoal =
    UserProfileSchema.shape.weeklyGoal.parse(weeklyGoal);
  const profileRef = doc(db, "users", uid);

  return runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(profileRef);
    if (!snapshot.exists()) {
      throw new Error("The user profile does not exist.");
    }

    const profile = parseUserProfile(snapshot.data(), uid);
    if (!profile) {
      throw new Error("The user profile is incomplete.");
    }

    const updatedProfile = UserProfileSchema.parse({
      ...profile,
      weeklyGoal: validatedWeeklyGoal,
    });
    transaction.set(profileRef, updatedProfile);
    return updatedProfile;
  });
}

export async function updateUserProfile(
  db: Firestore,
  uid: string,
  updates: Pick<UserProfile, "name" | "photoURL">,
): Promise<UserProfile> {
  assertOnline();
  const profileRef = doc(db, "users", uid);

  return runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(profileRef);
    if (!snapshot.exists()) {
      throw new Error("The user profile does not exist.");
    }

    const profile = parseUserProfile(snapshot.data(), uid);
    if (!profile) {
      throw new Error("The user profile is incomplete.");
    }

    const updatedProfile = UserProfileSchema.parse({ ...profile, ...updates });
    transaction.set(profileRef, updatedProfile);
    return updatedProfile;
  });
}

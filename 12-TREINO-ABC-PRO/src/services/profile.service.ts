import { updateProfile, type User } from "firebase/auth";
import type { Firestore } from "firebase/firestore";
import { getFirebaseServices } from "../config/firebase";
import type { ProfileSetupInput } from "../schemas/auth.schemas";
import {
  saveUserProfile,
  updateUserProfile as persistUserProfile,
  updateUserWeeklyGoal,
} from "../repositories/user.repository";
import { reauthenticateWithGoogle } from "./auth.service";

export async function completeUserProfile(
  user: User,
  input: ProfileSetupInput,
) {
  if (!user.email) {
    throw new Error("A conta Google não forneceu um endereço de e-mail.");
  }

  const { db } = getFirebaseServices();
  return saveUserProfile(db, {
    uid: user.uid,
    name: input.name,
    email: user.email,
    photoURL: input.photoURL || null,
    createdAt: new Date().toISOString(),
  });
}

export async function updateWeeklyGoal(
  db: Firestore,
  uid: string,
  weeklyGoal: number,
) {
  return updateUserWeeklyGoal(db, uid, weeklyGoal);
}

export async function updateUserProfile(
  db: Firestore,
  uid: string,
  updates: Pick<import("../schemas/fitness.schemas").UserProfile, "name" | "photoURL">,
) {
  return persistUserProfile(db, uid, updates);
}

export async function refreshGoogleUserProfile(user: User) {
  const { db } = getFirebaseServices();
  const googleProfile = await reauthenticateWithGoogle(user);

  await updateProfile(user, {
    displayName: googleProfile.name,
    photoURL: googleProfile.photoURL,
  });

  return persistUserProfile(db, user.uid, {
    name: googleProfile.name,
    photoURL: googleProfile.photoURL,
  });
}

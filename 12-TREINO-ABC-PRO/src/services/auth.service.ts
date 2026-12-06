import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type Unsubscribe,
  type User,
} from "firebase/auth";
import { getFirebaseServices } from "../config/firebase";

export function observeAuthentication(
  onUserChanged: (user: User | null) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  const { auth } = getFirebaseServices();
  return onAuthStateChanged(auth, onUserChanged, onError);
}

export async function signInWithGoogle(): Promise<void> {
  const { auth } = getFirebaseServices();
  await signInWithPopup(auth, new GoogleAuthProvider());
}

export async function signOutCurrentUser(): Promise<void> {
  await signOut(getFirebaseServices().auth);
}

import {
  getAdditionalUserInfo,
  GoogleAuthProvider,
  onAuthStateChanged,
  reauthenticateWithPopup,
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

export async function reauthenticateWithGoogle(
  user: User,
): Promise<{ name: string; photoURL: string }> {
  const credential = await reauthenticateWithPopup(
    user,
    new GoogleAuthProvider(),
  );
  if (credential.user.uid !== user.uid) {
    throw new Error("A autenticação precisa usar a mesma conta Google.");
  }

  const profile = getAdditionalUserInfo(credential)?.profile;
  const name = profile?.name;
  const photoURL = profile?.picture;
  if (
    typeof name !== "string" ||
    !name.trim() ||
    typeof photoURL !== "string" ||
    !photoURL.trim()
  ) {
    throw new Error("O Google não retornou o nome e a foto da conta.");
  }

  return { name: name.trim(), photoURL };
}

export async function signOutCurrentUser(): Promise<void> {
  await signOut(getFirebaseServices().auth);
}

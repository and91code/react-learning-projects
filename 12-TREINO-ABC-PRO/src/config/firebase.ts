import { getApps, initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const appName = "treino-abc-pro";

export function getFirebaseServices() {
  const requiredConfig = {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    appId: import.meta.env.VITE_FIREBASE_APP_ID,
  };
  const missingKeys = Object.entries(requiredConfig)
    .filter(([, value]) => !value)
    .map(([key]) => key);

  if (missingKeys.length > 0) {
    throw new Error(
      `Missing Firebase configuration: ${missingKeys
        .map((key) => `VITE_FIREBASE_${key.replace(/[A-Z]/g, (letter) => `_${letter}`).toUpperCase()}`)
        .join(", ")}`,
    );
  }

  const app =
    getApps().find((registeredApp) => registeredApp.name === appName) ??
    initializeApp(
      {
        ...requiredConfig,
        storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
        messagingSenderId:
          import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
      },
      appName,
    );

  return {
    app,
    auth: getAuth(app),
    db: getFirestore(app),
  };
}

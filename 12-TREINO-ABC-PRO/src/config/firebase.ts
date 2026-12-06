import { getApps, initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const appName = "treino-abc-pro";

const env = {
  VITE_FIREBASE_API_KEY: "AIzaSyAQE44x3ZY5h88A9HZ_56h9UQYe7js2sWg",
  VITE_FIREBASE_AUTH_DOMAIN: "labs-7cca1.firebaseapp.com",
  VITE_FIREBASE_PROJECT_ID: "labs-7cca1",
  VITE_FIREBASE_APP_ID: "labs-7cca1.firebasestorage.app",
  VITE_FIREBASE_STORAGE_BUCKET: "287247581986",
  VITE_FIREBASE_MESSAGING_SENDER_ID: "1:287247581986:web:4bd6764e14bded897b9b7b",
}

export function getFirebaseServices() {
  const requiredConfig = {
    apiKey: env.VITE_FIREBASE_API_KEY,
    authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: env.VITE_FIREBASE_PROJECT_ID,
    appId: env.VITE_FIREBASE_APP_ID,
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
        storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
        messagingSenderId:
          env.VITE_FIREBASE_MESSAGING_SENDER_ID,
      },
      appName,
    );

  return {
    app,
    auth: getAuth(app),
    db: getFirestore(app),
  };
}

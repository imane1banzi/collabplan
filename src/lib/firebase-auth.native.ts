// iOS / Android : la session est gardée dans AsyncStorage pour rester connecté.
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { FirebaseApp } from 'firebase/app';
import { getAuth, initializeAuth, type Auth } from 'firebase/auth';
// Exporté uniquement par le bundle React Native de firebase/auth (absent des types web).
// @ts-expect-error getReactNativePersistence n'est pas dans les types par défaut
import { getReactNativePersistence } from 'firebase/auth';

export function createAuth(app: FirebaseApp): Auth {
  try {
    return initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) });
  } catch {
    // Déjà initialisé (rechargement à chaud).
    return getAuth(app);
  }
}

import { onSnapshot, setDoc } from 'firebase/firestore';
import { useEffect, useState } from 'react';

import { normalizeProfile, type ProfileUpdate } from '@/domain/profile';
import type { Profile } from '@/domain/types';

import { userDoc } from './paths';

type State = { profile: Profile | null; loading: boolean; error: string | null };

/** Profil de l'utilisateur, mis à jour en temps réel (et lisible hors ligne grâce au cache Firestore). */
export function useProfile(uid: string | undefined, email = ''): State {
  const [state, setState] = useState<State>({ profile: null, loading: true, error: null });

  useEffect(() => {
    if (!uid) return;
    return onSnapshot(
      userDoc(uid),
      (snap) =>
        setState({ profile: normalizeProfile(snap.data() as Partial<Profile> | undefined, email), loading: false, error: null }),
      () => setState((s) => ({ ...s, loading: false, error: 'Impossible de charger ton profil. Vérifie ta connexion.' })),
    );
  }, [uid, email]);

  return state;
}

export async function saveProfile(uid: string, update: ProfileUpdate): Promise<void> {
  await setDoc(userDoc(uid), update, { merge: true });
}

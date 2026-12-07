import { onSnapshot } from 'firebase/firestore';
import { useEffect, useState } from 'react';

import { userDoc } from './paths';

export type SyncStatus = 'online' | 'offline' | 'pending';

/**
 * État de synchronisation avec Firestore, lu sur le document profil :
 * `fromCache` = pas de réponse du serveur (hors ligne), `hasPendingWrites` = modifications pas encore envoyées.
 * Pas besoin d'une bibliothèque réseau : c'est exactement ce qui compte pour l'utilisatrice.
 */
export function useSyncStatus(uid: string): SyncStatus {
  const [status, setStatus] = useState<SyncStatus>('online');

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const unsub = onSnapshot(
      userDoc(uid),
      { includeMetadataChanges: true },
      (snap) => {
        clearTimeout(timer);
        const next: SyncStatus = snap.metadata.fromCache ? 'offline' : snap.metadata.hasPendingWrites ? 'pending' : 'online';
        // On attend un peu avant d'afficher « hors ligne » pour éviter un clignotement au démarrage.
        if (next === 'offline') timer = setTimeout(() => setStatus('offline'), 3000);
        else setStatus(next);
      },
      () => {},
    );
    return () => {
      clearTimeout(timer);
      unsub();
    };
  }, [uid]);

  return status;
}

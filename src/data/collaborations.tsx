import {
  doc,
  onSnapshot,
  updateDoc,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { comparePublications } from '@/domain/collaboration';
import type { CollabUpdate, NewCollaboration } from '@/domain/collaboration-form';
import { countPublications, newPublication, shiftPublications, type PubFields } from '@/domain/publication-form';
import type { Checks, CollabWithItems, Collaboration, Payment, Publication } from '@/domain/types';
import { db } from '@/lib/firebase';

import { collaborationsCol, eventsCol, paymentsCol, publicationsCol } from './paths';

/** Une collaboration avec ses sous-collections, triées. */
export type CollabBundle = CollabWithItems;

type State = { collabs: CollabBundle[]; loading: boolean; error: string | null };

const CollaborationsContext = createContext<State | null>(null);

/**
 * Écoute en temps réel toutes les collaborations de l'utilisateur et, pour chacune,
 * ses publications et ses paiements. Le cache Firestore rend tout lisible hors ligne.
 */
export function CollaborationsProvider({ uid, children }: { uid: string; children: ReactNode }) {
  const [collabs, setCollabs] = useState<Collaboration[] | null>(null);
  const [pubs, setPubs] = useState<Record<string, Publication[]>>({});
  const [pays, setPays] = useState<Record<string, Payment[]>>({});
  const [error, setError] = useState<string | null>(null);
  const subs = useRef(new Map<string, Unsubscribe[]>());

  useEffect(() => {
    const unsub = onSnapshot(
      collaborationsCol(uid),
      (snap) => {
        setCollabs(snap.docs.map((d) => ({ ...(d.data() as Omit<Collaboration, 'id'>), id: d.id })));
        setError(null);
      },
      () => setError('Impossible de charger tes collaborations. Vérifie ta connexion.'),
    );
    const map = subs.current;
    return () => {
      unsub();
      map.forEach((list) => list.forEach((u) => u()));
      map.clear();
    };
  }, [uid]);

  // Ouvre ou ferme les écoutes des sous-collections quand la liste change.
  useEffect(() => {
    if (!collabs) return;
    const map = subs.current;
    const ids = new Set(collabs.map((c) => c.id));
    map.forEach((list, id) => {
      if (!ids.has(id)) {
        list.forEach((u) => u());
        map.delete(id);
      }
    });
    ids.forEach((id) => {
      if (map.has(id)) return;
      map.set(id, [
        onSnapshot(publicationsCol(uid, id), (snap) =>
          setPubs((s) => ({
            ...s,
            [id]: snap.docs.map((d) => ({ ...(d.data() as Omit<Publication, 'id'>), id: d.id })).sort(comparePublications),
          })),
        ),
        onSnapshot(paymentsCol(uid, id), (snap) =>
          setPays((s) => ({
            ...s,
            [id]: snap.docs
              .map((d) => ({ ...(d.data() as Omit<Payment, 'id'>), id: d.id }))
              .sort((a, b) => a.paidOn.localeCompare(b.paidOn)),
          })),
        ),
      ]);
    });
  }, [collabs, uid]);

  const value = useMemo<State>(
    () => ({
      collabs: (collabs ?? [])
        .map((c) => ({ ...c, publications: pubs[c.id] ?? [], payments: pays[c.id] ?? [] }))
        .sort((a, b) => a.startDate.localeCompare(b.startDate) || a.createdAt - b.createdAt),
      loading: collabs === null && !error,
      error,
    }),
    [collabs, pubs, pays, error],
  );

  return <CollaborationsContext.Provider value={value}>{children}</CollaborationsContext.Provider>;
}

export function useCollaborations(): State {
  const ctx = useContext(CollaborationsContext);
  if (!ctx) throw new Error('useCollaborations doit être utilisé dans CollaborationsProvider');
  return ctx;
}

export function useCollaboration(id: string | undefined): { collab: CollabBundle | null; loading: boolean } {
  const { collabs, loading } = useCollaborations();
  return { collab: collabs.find((c) => c.id === id) ?? null, loading };
}

/* ---------- Écritures ---------- */

/**
 * Crée la collaboration, son planning et le paiement initial en une seule écriture atomique.
 * Hors ligne, Firestore applique l'écriture au cache tout de suite et la synchronise plus tard :
 * on n'attend donc la confirmation du serveur que quelques instants.
 */
export async function createCollaboration(uid: string, nc: NewCollaboration): Promise<string> {
  const ref = doc(collaborationsCol(uid));
  const batch = writeBatch(db);
  batch.set(ref, nc.collaboration);
  nc.publications.forEach((p) => batch.set(doc(publicationsCol(uid, ref.id)), p));
  if (nc.initialPayment) batch.set(doc(paymentsCol(uid, ref.id)), nc.initialPayment);
  const commit = batch.commit();
  await Promise.race([commit, new Promise((r) => setTimeout(r, 1500))]);
  return ref.id;
}

const logError = (what: string) => (e: unknown) => console.warn(`[collabplan] ${what}`, e);

export function setPublicationDone(uid: string, collabId: string, pubId: string, done: boolean) {
  updateDoc(doc(publicationsCol(uid, collabId), pubId), { done, publishedAt: done ? Date.now() : null }).catch(
    logError('publication'),
  );
}

export function setCheck(uid: string, collabId: string, key: keyof Checks, value: boolean) {
  updateDoc(doc(collaborationsCol(uid), collabId), { [`checks.${key}`]: value }).catch(logError('vérification'));
}

/** Attend la confirmation du serveur quelques instants seulement (hors ligne, le cache suffit). */
async function commitSoon(commit: Promise<void>): Promise<void> {
  await Promise.race([commit, new Promise((r) => setTimeout(r, 1500))]);
}

/**
 * Modifie la fiche. Si `shiftDays` est non nul, les publications à faire sont décalées d'autant
 * (utile quand la marque repousse la campagne).
 */
export async function updateCollaboration(uid: string, c: CollabBundle, update: CollabUpdate, shiftDays = 0): Promise<void> {
  const batch = writeBatch(db);
  batch.update(doc(collaborationsCol(uid), c.id), update);
  if (shiftDays) {
    shiftPublications(c.publications, shiftDays).forEach((p) =>
      batch.update(doc(publicationsCol(uid, c.id), p.id), { scheduledDate: p.scheduledDate }),
    );
  }
  await commitSoon(batch.commit());
}

/**
 * Supprime la collaboration, ses publications et ses paiements.
 * Les événements de l'agenda liés à cette collaboration sont gardés, mais détachés.
 */
export async function deleteCollaboration(uid: string, c: CollabBundle, linkedEventIds: string[]): Promise<void> {
  const batch = writeBatch(db);
  c.publications.forEach((p) => batch.delete(doc(publicationsCol(uid, c.id), p.id)));
  c.payments.forEach((p) => batch.delete(doc(paymentsCol(uid, c.id), p.id)));
  linkedEventIds.forEach((id) => batch.update(doc(eventsCol(uid), id), { collabId: null }));
  batch.delete(doc(collaborationsCol(uid), c.id));
  await commitSoon(batch.commit());
}

/**
 * Ajoute (`pubId` nul) ou modifie une publication. Le nombre de contenus de la fiche
 * (`counts`) est recalculé pour rester juste dans le résumé, la facture et le rapport.
 */
export async function savePublication(uid: string, c: CollabBundle, pubId: string | null, fields: PubFields): Promise<void> {
  const batch = writeBatch(db);
  const ref = pubId ? doc(publicationsCol(uid, c.id), pubId) : doc(publicationsCol(uid, c.id));
  const others = c.publications.filter((p) => p.id !== pubId);
  if (pubId) batch.update(ref, fields);
  else batch.set(ref, newPublication(fields));
  batch.update(doc(collaborationsCol(uid), c.id), { counts: countPublications([...others, fields]) });
  await commitSoon(batch.commit());
}

export async function deletePublication(uid: string, c: CollabBundle, pubId: string): Promise<void> {
  const batch = writeBatch(db);
  batch.delete(doc(publicationsCol(uid, c.id), pubId));
  batch.update(doc(collaborationsCol(uid), c.id), { counts: countPublications(c.publications.filter((p) => p.id !== pubId)) });
  await commitSoon(batch.commit());
}

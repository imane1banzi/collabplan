import {
  doc,
  onSnapshot,
  runTransaction,
  updateDoc,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { comparePublications } from '@/domain/collaboration';
import type { CollabUpdate, NewCollaboration } from '@/domain/collaboration-form';
import { nextInvoiceNumber } from '@/domain/invoice';
import { countPublications, newPublication, shiftPublications, type PubFields } from '@/domain/publication-form';
import type { Checks, CollabWithItems, Collaboration, ISODate, Payment, Profile, Publication } from '@/domain/types';
import { db } from '@/lib/firebase';

import { collaborationsCol, eventsCol, paymentsCol, publicationsCol, userDoc } from './paths';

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

/* ---------- Paiements ---------- */

export async function addPayment(uid: string, collabId: string, payment: Omit<Payment, 'id'>): Promise<void> {
  const batch = writeBatch(db);
  batch.set(doc(paymentsCol(uid, collabId)), payment);
  await commitSoon(batch.commit());
}

export async function deletePayment(uid: string, collabId: string, paymentId: string): Promise<void> {
  const batch = writeBatch(db);
  batch.delete(doc(paymentsCol(uid, collabId), paymentId));
  await commitSoon(batch.commit());
}

/* ---------- Temps de story ---------- */

export function setStoryCommit(uid: string, collabId: string, seconds: number) {
  updateDoc(doc(collaborationsCol(uid), collabId), { storyCommitSeconds: seconds }).catch(logError('temps engagé'));
}

/** Durée prévue ou réelle d'une story (réelle vide → `null` : la durée prévue est comptée). */
export function setStorySeconds(
  uid: string,
  collabId: string,
  pubId: string,
  field: 'plannedSeconds' | 'actualSeconds',
  value: number | null,
) {
  updateDoc(doc(publicationsCol(uid, collabId), pubId), { [field]: value }).catch(logError('durée de story'));
}

/** Applique « Répartir le temps restant » en une seule écriture. */
export async function applyStoryDurations(uid: string, collabId: string, list: { id: string; plannedSeconds: number }[]) {
  const batch = writeBatch(db);
  list.forEach((x) => batch.update(doc(publicationsCol(uid, collabId), x.id), { plannedSeconds: x.plannedSeconds }));
  await commitSoon(batch.commit());
}

/* ---------- Rapport ---------- */

export function setPublicationStat(
  uid: string,
  collabId: string,
  pubId: string,
  field: 'views' | 'interactions' | 'clicks',
  value: number | null,
) {
  updateDoc(doc(publicationsCol(uid, collabId), pubId), { [field]: value }).catch(logError('statistique'));
}

export function setCodeUses(uid: string, collabId: string, value: number | null) {
  updateDoc(doc(collaborationsCol(uid), collabId), { codeUses: value }).catch(logError('utilisations du code'));
}

/** Rapport envoyé (ou annulé) : coche aussi « Rapport de fin de campagne envoyé » de la liste À vérifier. */
export function setReportSent(uid: string, collabId: string, sent: boolean) {
  updateDoc(doc(collaborationsCol(uid), collabId), { reportSentAt: sent ? Date.now() : null, 'checks.report': sent }).catch(
    logError('rapport'),
  );
}

/* ---------- Facture ---------- */

/**
 * Donne un numéro à la facture si elle n'en a pas encore. Transaction : le compteur du profil
 * et la collaboration changent ensemble, deux factures ne peuvent pas recevoir le même numéro.
 * Nécessite une connexion (les transactions ne fonctionnent pas hors ligne).
 */
export async function ensureInvoiceNumber(uid: string, collabId: string, today: ISODate): Promise<void> {
  await runTransaction(db, async (tx) => {
    const cRef = doc(collaborationsCol(uid), collabId);
    const [userSnap, cSnap] = await Promise.all([tx.get(userDoc(uid)), tx.get(cRef)]);
    if (!cSnap.exists() || cSnap.data().invoiceNo) return;
    const { invoiceNo, counter } = nextInvoiceNumber((userSnap.data() as Partial<Profile> | undefined)?.invoiceCounter, Number(today.slice(0, 4)));
    tx.set(userDoc(uid), { invoiceCounter: counter }, { merge: true });
    tx.update(cRef, { invoiceNo, invoiceDate: today });
  });
}

export function setVat(uid: string, collabId: string, vat: boolean) {
  updateDoc(doc(collaborationsCol(uid), collabId), { vat }).catch(logError('TVA'));
}

/** Facture envoyée (ou annulé) : coche aussi « Facture envoyée à la marque ». */
export function setInvoiceSent(uid: string, collabId: string, sent: boolean) {
  updateDoc(doc(collaborationsCol(uid), collabId), { invoiceSentAt: sent ? Date.now() : null, 'checks.invoice': sent }).catch(
    logError('facture'),
  );
}

import { deleteUser, EmailAuthProvider, reauthenticateWithCredential, type User } from 'firebase/auth';
import { getDocsFromServer, writeBatch, type DocumentReference } from 'firebase/firestore';

import { db } from '@/lib/firebase';
import { replaceScheduledNotifications } from '@/lib/notifications';

import { collaborationsCol, eventsCol, paymentsCol, publicationsCol, userDoc } from './paths';

/** Firestore limite un lot d'écritures à 500 opérations. */
const BATCH_LIMIT = 450;

async function deleteAll(refs: DocumentReference[]): Promise<void> {
  for (let i = 0; i < refs.length; i += BATCH_LIMIT) {
    const batch = writeBatch(db);
    for (const ref of refs.slice(i, i + BATCH_LIMIT)) batch.delete(ref);
    await batch.commit();
  }
}

/** Toutes les références de documents de l'utilisateur, sous-collections d'abord, profil en dernier. */
async function userDocumentRefs(uid: string): Promise<DocumentReference[]> {
  const collabs = await getDocsFromServer(collaborationsCol(uid));
  const children = await Promise.all(
    collabs.docs.flatMap((c) => [getDocsFromServer(publicationsCol(uid, c.id)), getDocsFromServer(paymentsCol(uid, c.id))]),
  );
  const events = await getDocsFromServer(eventsCol(uid));
  return [
    ...children.flatMap((snap) => snap.docs.map((d) => d.ref)),
    ...collabs.docs.map((d) => d.ref),
    ...events.docs.map((d) => d.ref),
    userDoc(uid),
  ];
}

/**
 * Supprime définitivement le compte : vérifie le mot de passe (Firebase exige une connexion récente),
 * efface toutes les données Firestore de l'utilisateur, les rappels programmés, puis le compte lui-même.
 */
export async function deleteAccount(user: User, password: string): Promise<void> {
  if (!user.email) throw Object.assign(new Error('Compte sans email'), { code: 'auth/invalid-email' });
  await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, password));
  await deleteAll(await userDocumentRefs(user.uid));
  await replaceScheduledNotifications([]).catch(() => {});
  await deleteUser(user);
}

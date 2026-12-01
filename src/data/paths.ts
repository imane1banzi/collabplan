import { collection, doc } from 'firebase/firestore';

import { db } from '@/lib/firebase';

export const userDoc = (uid: string) => doc(db, 'users', uid);
export const collaborationsCol = (uid: string) => collection(db, 'users', uid, 'collaborations');
export const publicationsCol = (uid: string, collabId: string) =>
  collection(db, 'users', uid, 'collaborations', collabId, 'publications');
export const paymentsCol = (uid: string, collabId: string) =>
  collection(db, 'users', uid, 'collaborations', collabId, 'payments');
export const eventsCol = (uid: string) => collection(db, 'users', uid, 'events');

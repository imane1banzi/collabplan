/** Ouverture des formulaires en modale (publication, événement, collaboration). */
import { router } from 'expo-router';

const clean = (p: Record<string, string | undefined>) =>
  Object.fromEntries(Object.entries(p).filter(([, v]) => v !== undefined)) as Record<string, string>;

export const openCollaboration = (id: string, tab?: string) =>
  router.push({ pathname: '/collaborations/[id]', params: tab ? { id, tab } : { id } });

export const editCollaboration = (id: string) => router.push({ pathname: '/nouvelle', params: { id } });

export const editPublication = (collabId: string, pubId: string) => router.push({ pathname: '/publication', params: { collabId, pubId } });

export const addPublication = (p: { collabId?: string; date?: string }) => router.push({ pathname: '/publication', params: clean(p) });

export const editEvent = (id: string) => router.push({ pathname: '/evenement', params: { id } });

export const addEvent = (p: { date?: string; collabId?: string }) => router.push({ pathname: '/evenement', params: clean(p) });

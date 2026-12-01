import { addDoc, deleteDoc, doc, onSnapshot, updateDoc } from 'firebase/firestore';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

import type { AgendaEvent } from '@/domain/types';

import { eventsCol } from './paths';

type State = { events: AgendaEvent[]; loading: boolean };

const EventsContext = createContext<State | null>(null);

/** Événements libres de l'agenda (`users/{uid}/events`), en temps réel. */
export function EventsProvider({ uid, children }: { uid: string; children: ReactNode }) {
  const [state, setState] = useState<State>({ events: [], loading: true });

  useEffect(
    () =>
      onSnapshot(
        eventsCol(uid),
        (snap) =>
          setState({
            events: snap.docs
              .map((d) => ({ ...(d.data() as Omit<AgendaEvent, 'id'>), id: d.id }))
              .sort((a, b) => (a.date + (a.time ?? '')).localeCompare(b.date + (b.time ?? ''))),
            loading: false,
          }),
        () => setState((s) => ({ ...s, loading: false })),
      ),
    [uid],
  );

  return <EventsContext.Provider value={state}>{children}</EventsContext.Provider>;
}

export function useEvents(): State {
  const ctx = useContext(EventsContext);
  if (!ctx) throw new Error('useEvents doit être utilisé dans EventsProvider');
  return ctx;
}

const soon = (p: Promise<unknown>) => Promise.race([p, new Promise((r) => setTimeout(r, 1500))]);

export async function saveEvent(uid: string, id: string | null, data: Omit<AgendaEvent, 'id' | 'createdAt'>): Promise<void> {
  if (id) await soon(updateDoc(doc(eventsCol(uid), id), data));
  else await soon(addDoc(eventsCol(uid), { ...data, createdAt: Date.now() }));
}

export async function deleteEvent(uid: string, id: string): Promise<void> {
  await soon(deleteDoc(doc(eventsCol(uid), id)));
}

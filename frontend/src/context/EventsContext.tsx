import { createContext, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import type { CampusEvent, EventFormData } from '../types/campus-event';
import * as api from '../api/event-service';
import { errorMessage } from '../api/client';
interface EventsValue {
    events: CampusEvent[];
    loading: boolean;
    error: string;
    addEvent: (data: EventFormData) => Promise<void>;
    updateEvent: (id: string, data: EventFormData) => Promise<void>;
    deleteEvent: (id: string) => Promise<void>;
}
const EventsContext = createContext<EventsValue | null>(null);
export function EventsProvider({ children }: {
    children: ReactNode;
}) {
    const [events, setEvents] = useState<CampusEvent[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    useEffect(() => { let active = true; api.getEvents().then(data => { if (active)
        setEvents(data); }).catch(e => { if (active)
        setError(errorMessage(e)); }).finally(() => { if (active)
        setLoading(false); }); return () => { active = false; }; }, []);
    async function addEvent(data: EventFormData) { const event = await api.createEvent(data); setEvents(prev => [...prev, event]); }
    async function updateEvent(id: string, data: EventFormData) { const event = await api.updateEvent(id, data); setEvents(prev => prev.map(item => item._id === id ? event : item)); }
    async function deleteEvent(id: string) { await api.deleteEvent(id); setEvents(prev => prev.filter(item => item._id !== id)); }
    return <EventsContext.Provider value={{ events, loading, error, addEvent, updateEvent, deleteEvent }}>{children}</EventsContext.Provider>;
}
// eslint-disable-next-line react-refresh/only-export-components
export function useEvents() { const value = useContext(EventsContext); if (!value)
    throw new Error('EventsProvider gerekli'); return value; }

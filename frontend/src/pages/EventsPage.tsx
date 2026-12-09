import { useEffect, useState } from 'react';
import EventFilter from '../components/events/EventFilter';
import EventList from '../components/events/EventList';
import { getEvents } from '../api/event-service';
import { errorMessage } from '../api/client';
import { EVENT_CATEGORIES } from '../types/campus-event';
import type { CampusEvent } from '../types/campus-event';
export default function EventsPage() {
    const [search, setSearch] = useState('');
    const [category, setCategory] = useState('Tümü');
    const [events, setEvents] = useState<CampusEvent[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    useEffect(() => { let active = true; getEvents({ search, category: category === 'Tümü' ? undefined : category }).then(data => { if (active)
        setEvents(data); }).catch(e => { if (active)
        setError(errorMessage(e)); }).finally(() => { if (active)
        setLoading(false); }); return () => { active = false; }; }, [search, category]);
    return <><h2 className="bolum-baslik">Etkinlikler</h2><EventFilter searchText={search} category={category} categories={['Tümü', ...EVENT_CATEGORIES]} onSearchChange={value => { setLoading(true); setError(''); setSearch(value); }} onCategoryChange={value => { setLoading(true); setError(''); setCategory(value); }}/>{loading ? <p role="status">Yükleniyor...</p> : error ? <p role="alert">{error}</p> : <EventList events={events}/>}</>;
}

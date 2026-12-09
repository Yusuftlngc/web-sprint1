import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import EventList from '../components/events/EventList';
import { getUpcomingEvents } from '../api/event-service';
import { errorMessage } from '../api/client';
import type { CampusEvent } from '../types/campus-event';
export default function HomePage() { const [events, setEvents] = useState<CampusEvent[]>([]); const [loading, setLoading] = useState(true); const [error, setError] = useState(''); useEffect(() => { let active = true; getUpcomingEvents().then(data => { if (active)
    setEvents(data); }).catch(e => { if (active)
    setError(errorMessage(e)); }).finally(() => { if (active)
    setLoading(false); }); return () => { active = false; }; }, []); return <><h2 className="bolum-baslik">Yaklaşan 2 Etkinlik</h2>{loading ? <p role="status">Yükleniyor...</p> : error ? <p role="alert">{error}</p> : <EventList events={events.slice(0, 2)}/>}<p><Link className="buton" to="/events">Tüm etkinlikleri gör</Link></p></>; }

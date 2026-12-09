import { useParams } from 'react-router-dom';
import EventDetail from '../components/events/EventDetail';
import { useEvent } from '../utils/use-event';
export default function EventDetailPage() { const { id } = useParams(); const { event, loading, error } = useEvent(id); if (loading)
    return <p role="status">Yükleniyor...</p>; if (error)
    return <p role="alert">{error}</p>; if (!event)
    return <p>Kayıt bulunamadı.</p>; return <><h2 className="bolum-baslik">{event.title}</h2><EventDetail event={event}/></>; }

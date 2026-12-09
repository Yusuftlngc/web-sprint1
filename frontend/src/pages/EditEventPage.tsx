import { useNavigate, useParams } from 'react-router-dom';
import EventForm from '../components/forms/EventForm';
import { useEvents } from '../context/EventsContext';
import { useAuth } from '../context/AuthContext';
import { useEvent } from '../utils/use-event';
import { apiToInput } from '../utils/format-date';
export default function EditEventPage() { const { id } = useParams(); const { event, loading, error } = useEvent(id); const { updateEvent } = useEvents(); const { user } = useAuth(); const navigate = useNavigate(); if (loading)
    return <p role="status">Yükleniyor...</p>; if (error)
    return <p role="alert">{error}</p>; if (!event)
    return <p>Kayıt bulunamadı.</p>; if (event.owner !== user?._id)
    return <p role="alert">Bu etkinlik size ait değil</p>; return <><h2 className="bolum-baslik">Etkinlik Güncelle</h2><EventForm key={event._id} initialData={{ ...event, date: apiToInput(event.date), capacity: String(event.capacity) }} submitText="Güncelle" onSubmit={async (data) => { await updateEvent(event._id, data); navigate('/admin'); }}/></>; }

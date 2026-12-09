import { useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { errorMessage } from '../api/client';
import { Link } from "react-router-dom";
import { useEvents } from "../context/EventsContext";
import { formatDate } from "../utils/format-date";
function AdminPage() {
    const { events, loading, error, deleteEvent } = useEvents();
    const { user } = useAuth();
    const lock = useRef(false);
    const [pending, setPending] = useState(false);
    const [message, setMessage] = useState('');
    async function handleDelete(id: string, title: string) {
        if (lock.current || !window.confirm(`"${title}" silinsin mi?`))
            return;
        lock.current = true;
        setPending(true);
        setMessage('');
        try {
            await deleteEvent(id);
        }
        catch (e) {
            setMessage(errorMessage(e));
        }
        finally {
            lock.current = false;
            setPending(false);
        }
    }
    if (loading)
        return <p role="status">Yükleniyor...</p>;
    if (error)
        return <p role="alert">{error}</p>;
    return (<>
      <h2 className="bolum-baslik">Etkinlik Yönetimi</h2>
      <p><Link className="buton" to="/admin/new">+ Yeni etkinlik</Link></p>
      {message && <p role="alert">{message}</p>}
      {events.length === 0 ? <p className="sonuc">Henüz etkinlik yok.</p> : (<table className="tablo">
          <caption className="ekran-okuyucu">Etkinlikler ve yönetim işlemleri</caption>
          <thead><tr>
            <th scope="col">Etkinlik</th><th scope="col">Tarih</th>
            <th scope="col">Kategori</th><th scope="col">İşlemler</th>
          </tr></thead>
          <tbody>{events.map((event) => (<tr key={event._id}>
              <td data-baslik="Etkinlik">{event.title}</td>
              <td data-baslik="Tarih">{formatDate(event.date)}</td>
              <td data-baslik="Kategori">{event.category}</td>
              <td data-baslik="İşlemler" className="islemler">
                {event.owner === user?._id && <><Link className="buton" to={`/admin/${event._id}/edit`} aria-label={`${event.title} etkinliğini düzenle`}>Düzenle</Link>
                <button className="buton buton-sil" type="button" aria-label={`${event.title} etkinliğini sil`} disabled={pending} onClick={() => handleDelete(event._id, event.title)}>Sil</button></>}
              </td>
            </tr>))}</tbody>
        </table>)}
    </>);
}
export default AdminPage;

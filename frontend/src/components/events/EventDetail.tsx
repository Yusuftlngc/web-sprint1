import { useAuth } from '../../context/AuthContext';
import { Link } from "react-router-dom";
import type { CampusEvent } from "../../types/campus-event";
import { formatDate } from "../../utils/format-date";
interface EventDetailProps {
    event: CampusEvent;
}
function EventDetail({ event }: EventDetailProps) {
    const { user } = useAuth();
    return (<article className="detay">

      {event.image && (<figure>
          <img src={event.image} alt={`${event.title} afişi`}/>

          <figcaption>
            {event.title} afişi
          </figcaption>
        </figure>)}


      <section>

        <h2>
          Etkinlik Künyesi
        </h2>

        <dl>

          <dt>Tarih</dt>
          <dd>
            {formatDate(event.date)}, {event.time}
          </dd>

          <dt>Yer</dt>
          <dd>
            {event.location}
          </dd>

          <dt>Kategori</dt>
          <dd>
            {event.category}
          </dd>

          <dt>Kontenjan</dt>
          <dd>
            {event.capacity} kişi
          </dd>

        </dl>


        <h2>
          Açıklama
        </h2>

        <p>
          {event.description}
        </p>


        <Link className="buton" to="/events">
          Listeye dön
        </Link>


        {user?._id === event.owner && <Link className="buton" to={`/admin/${event._id}/edit`}>
          Bu etkinliği güncelle
        </Link>}

      </section>

    </article>);
}
export default EventDetail;

import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { CalendarDays, MapPin, Users } from 'lucide-react';
import api from '../../services/api';
import { toast } from '../../store/slices/uiSlice';
import { Badge, Card, formatDate, formatDateTime, PageLoader, statusColor } from '../../components/ui';
import { fileUrl } from '../../utils/fileUrl';
import { expoTheme } from '../../utils/expoTheme';

const ExpoDetail = () => {
  const { id } = useParams();
  const { user } = useSelector((s) => s.auth);
  const [expo, setExpo] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [booths, setBooths] = useState({ total: 0, byStatus: {} });
  const [loading, setLoading] = useState(true);
  const [registering, setRegistering] = useState(false);
  const navigate = useNavigate();
  const dispatch = useDispatch();

  useEffect(() => {
    Promise.all([
      api.get(`/expos/${id}`),
      api.get(`/sessions?expo=${id}&upcoming=true`),
      api.get(`/booths?expo=${id}&limit=1`),
    ]).then(([e, s, b]) => {
      setExpo(e.data.data);
      setSessions(s.data.data.items);
      setBooths({ total: b.data.data.total });
    }).catch(() => navigate('/expos')).finally(() => setLoading(false));
  }, [id, navigate]);

  const register = async () => {
    if (!user) return navigate('/login', { state: { from: `/expos/${id}` } });
    if (user.role !== 'attendee') return dispatch(toast({ type: 'error', message: 'Only attendee accounts can register for expos' }));
    setRegistering(true);
    try {
      await api.post(`/registrations/expos/${id}/register`, {});
      dispatch(toast({ message: 'Registered! Your digital ticket is ready.' }));
      navigate('/attendee/tickets');
    } catch (e) {
      dispatch(toast({ type: 'error', message: e.response?.data?.message || 'Registration failed' }));
    } finally { setRegistering(false); }
  };

  if (loading) return <PageLoader />;
  if (!expo) return null;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <div className={`relative overflow-hidden rounded-2xl bg-gradient-to-br ${expoTheme(expo.category).gradient} text-white`}>
        {expo.banner && <img src={fileUrl(expo.banner)} alt="" className="absolute inset-0 h-full w-full object-cover opacity-30" />}
        <div className="relative p-8 md:p-12">
          <Badge color={statusColor(expo.status)}>{expo.status}</Badge>
          <h1 className="mt-4 text-3xl font-bold md:text-4xl">{expo.title}</h1>
          <p className="mt-2 max-w-2xl text-slate-300">{expo.theme}</p>
          <div className="mt-6 flex flex-wrap gap-6 text-sm">
            <span className="flex items-center gap-2"><CalendarDays className="h-4 w-4 text-brand" /> {formatDate(expo.startDate)} – {formatDate(expo.endDate)}</span>
            <span className="flex items-center gap-2"><MapPin className="h-4 w-4 text-brand" /> {expo.venue}, {expo.location}</span>
            <span className="flex items-center gap-2"><Users className="h-4 w-4 text-brand" /> {expo.capacity || 'Unlimited'} capacity</span>
          </div>
          <div className="mt-8 flex gap-3">
            {user?.role === 'attendee' && expo.status === 'published' && (
              <button onClick={register} disabled={registering} className="btn bg-brand px-6 py-3 text-white hover:bg-brand-600">
                {registering ? 'Registering...' : 'Register Now'}
              </button>
            )}
            {user?.role === 'exhibitor' && (
              <Link to="/exhibitor/applications" className="btn bg-white/10 px-6 py-3 text-white hover:bg-white/20">Apply to Exhibit</Link>
            )}
            {!user && <Link to="/register?role=attendee" className="btn bg-brand px-6 py-3 text-white">Register to Attend</Link>}
          </div>
        </div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Card>
            <h2 className="text-lg font-semibold text-navy">About this expo</h2>
            <p className="mt-3 whitespace-pre-line text-slate-600">{expo.description}</p>
            {expo.gallery?.length > 0 && (
              <div className="mt-4 grid grid-cols-3 gap-2">
                {expo.gallery.map((g, i) => <img key={i} src={fileUrl(g)} alt="" className="h-28 w-full rounded-lg object-cover" />)}
              </div>
            )}
          </Card>

          <h2 className="mb-4 mt-8 text-lg font-semibold text-navy">Schedule</h2>
          <div className="space-y-3">
            {sessions.length === 0 && <Card><p className="text-sm text-slate-500">Schedule will be announced soon.</p></Card>}
            {sessions.map((s) => (
              <Card key={s._id} className="flex items-start gap-4">
                <div className="rounded-lg bg-brand/10 px-3 py-2 text-center text-brand">
                  <div className="text-lg font-bold">{new Date(s.startTime).getDate()}</div>
                  <div className="text-xs">{new Date(s.startTime).toLocaleString('en', { month: 'short' })}</div>
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold text-navy">{s.title}</h3>
                    <Badge color="blue">{s.type}</Badge>
                  </div>
                  <p className="mt-1 text-sm text-slate-500">{s.speaker?.name && `${s.speaker.name} · `}{s.room} · {formatDateTime(s.startTime)}</p>
                </div>
              </Card>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <Card>
            <h3 className="font-semibold text-navy">Event Details</h3>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between"><dt className="text-slate-500">Category</dt><dd className="font-medium">{expo.category}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">Venue</dt><dd className="font-medium text-right">{expo.venue}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">Location</dt><dd className="font-medium text-right">{expo.location}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">Booths</dt><dd className="font-medium">{booths.total || '—'}</dd></div>
              {expo.registrationClosesAt && (
                <div className="flex justify-between"><dt className="text-slate-500">Reg. closes</dt><dd className="font-medium">{formatDate(expo.registrationClosesAt)}</dd></div>
              )}
            </dl>
          </Card>
          <Card>
            <h3 className="font-semibold text-navy">Organizer</h3>
            <p className="mt-2 text-sm text-slate-600">{expo.organizer?.name}</p>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default ExpoDetail;

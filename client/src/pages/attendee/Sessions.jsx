import { useEffect, useState } from 'react';
import api from '../../services/api';
import { Badge, Card, EmptyState, Field, formatDateTime, PageLoader, statusColor } from '../../components/ui';
import { Bookmark, BookmarkCheck } from 'lucide-react';
import { toast } from '../../store/slices/uiSlice';
import { useDispatch } from 'react-redux';

const AttendeeSessions = () => {
  const [expos, setExpos] = useState([]);
  const [expoId, setExpoId] = useState('');
  const [sessions, setSessions] = useState([]);
  const [bookmarked, setBookmarked] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const dispatch = useDispatch();

  useEffect(() => {
    api.get('/registrations/me?limit=50').then((r) => {
      const items = r.data.data.items.filter((x) => x.status !== 'cancelled');
      setExpos(items);
      if (items[0]) setExpoId(items[0].expo?._id || items[0].expo);
    }).catch(() => {}).finally(() => setLoading(false));
    api.get('/sessions/me/bookmarks').then((r) => setBookmarked(new Set(r.data.data.map((b) => (b.session?._id || b.session)?.toString())))).catch(() => {});
  }, []);

  useEffect(() => {
    if (!expoId) return;
    api.get(`/sessions?expo=${expoId}&limit=100`).then((r) => setSessions(r.data.data.items)).catch(() => {});
  }, [expoId]);

  const toggleBookmark = async (s) => {
    const id = s._id;
    const isBm = bookmarked.has(id);
    try {
      if (isBm) await api.delete(`/sessions/${id}/bookmark`);
      else await api.post(`/sessions/${id}/bookmark`);
      setBookmarked((prev) => { const n = new Set(prev); isBm ? n.delete(id) : n.add(id); return n; });
      dispatch(toast({ message: isBm ? 'Bookmark removed' : 'Session bookmarked — we will remind you' }));
    } catch (err) { dispatch(toast({ type: 'error', message: err.response?.data?.message })); }
  };

  if (loading) return <PageLoader />;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-navy">Sessions & Workshops</h1>
        <p className="text-sm text-slate-500">Browse sessions and bookmark to get reminders</p>
      </div>
      {expos.length === 0 ? (
        <EmptyState title="No registered expos" message="Register for an expo first to see its sessions." />
      ) : (
        <>
          <Field label="Expo"><select className="input max-w-md" value={expoId} onChange={(e) => setExpoId(e.target.value)}>{expos.map((r) => <option key={r._id} value={r.expo?._id || r.expo}>{r.expo?.title}</option>)}</select></Field>
          <div className="space-y-3">
            {sessions.length === 0 && <Card><p className="text-sm text-slate-500">No sessions scheduled yet.</p></Card>}
            {sessions.map((s) => {
              const isBm = bookmarked.has(s._id);
              return (
                <Card key={s._id} className="flex items-start gap-4">
                  <div className="rounded-lg bg-brand/10 px-3 py-2 text-center text-brand">
                    <div className="text-lg font-bold">{new Date(s.startTime).getDate()}</div>
                    <div className="text-xs">{new Date(s.startTime).toLocaleString('en', { month: 'short' })}</div>
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold text-navy">{s.title}</h3>
                      <Badge color="blue">{s.type}</Badge>
                      <Badge color={statusColor(s.status)}>{s.status}</Badge>
                    </div>
                    <p className="mt-1 text-sm text-slate-500">{s.speaker?.name && `${s.speaker.name} · `}{s.room} · {formatDateTime(s.startTime)}</p>
                    {s.description && <p className="mt-2 text-sm text-slate-600">{s.description}</p>}
                  </div>
                  <button onClick={() => toggleBookmark(s)} className="rounded-lg p-2 hover:bg-slate-100" title={isBm ? 'Remove bookmark' : 'Bookmark'}>
                    {isBm ? <BookmarkCheck className="h-5 w-5 text-brand" /> : <Bookmark className="h-5 w-5 text-slate-400" />}
                  </button>
                </Card>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
};

export default AttendeeSessions;

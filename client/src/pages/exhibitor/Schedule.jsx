import { useEffect, useState } from 'react';
import api from '../../services/api';
import { Badge, Card, EmptyState, Field, formatDateTime, PageLoader, statusColor } from '../../components/ui';

const ExhibitorSchedule = () => {
  const [expos, setExpos] = useState([]);
  const [expoId, setExpoId] = useState('');
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/exhibitors/me/applications?limit=20').then(async (r) => {
      const approved = r.data.data.items.filter((a) => a.status === 'approved');
      setExpos(approved);
      if (approved[0]) setExpoId(approved[0].expo?._id || approved[0].expo);
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!expoId) return;
    api.get(`/sessions?expo=${expoId}&upcoming=true&limit=50`).then((r) => setSessions(r.data.data.items)).catch(() => {});
  }, [expoId]);

  if (loading) return <PageLoader />;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-navy">Event Schedule</h1>
        <p className="text-sm text-slate-500">Sessions and workshops for your expos</p>
      </div>
      {expos.length === 0 ? (
        <EmptyState title="No approved expos" message="Once approved, the schedule for your expo appears here." />
      ) : (
        <>
          <Field label="Expo"><select className="input max-w-md" value={expoId} onChange={(e) => setExpoId(e.target.value)}>{expos.map((a) => <option key={a._id} value={a.expo?._id || a.expo}>{a.expo?.title}</option>)}</select></Field>
          <div className="space-y-3">
            {sessions.length === 0 && <Card><p className="text-sm text-slate-500">No upcoming sessions.</p></Card>}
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
                    <Badge color={statusColor(s.status)}>{s.status}</Badge>
                  </div>
                  <p className="mt-1 text-sm text-slate-500">{s.speaker?.name && `${s.speaker.name} · `}{s.room} · {formatDateTime(s.startTime)} – {new Date(s.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                  {s.description && <p className="mt-2 text-sm text-slate-600">{s.description}</p>}
                </div>
              </Card>
            ))}
          </div>
        </>
      )}
    </div>
  );
};

export default ExhibitorSchedule;

import { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import api from '../../services/api';
import { Card, Field, PageLoader } from '../../components/ui';
import { Download } from 'lucide-react';

const AdminReports = () => {
  const [perf, setPerf] = useState([]);
  const [popular, setPopular] = useState([]);
  const [occupancy, setOccupancy] = useState(null);
  const [attendance, setAttendance] = useState(null);
  const [expoId, setExpoId] = useState('');
  const [expos, setExpos] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/expos?limit=50').then((r) => {
      const items = r.data.data.items;
      setExpos(items);
      if (items[0]) setExpoId(items[0]._id);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (!expoId) return;
    setLoading(true);
    Promise.all([
      api.get('/analytics/expo-performance'),
      api.get(`/analytics/popular-sessions?expo=${expoId}`),
      api.get(`/analytics/booth-occupancy?expo=${expoId}`),
      api.get(`/analytics/attendance?expo=${expoId}`),
    ]).then(([p, s, b, a]) => {
      setPerf(p.data.data); setPopular(s.data.data); setOccupancy(b.data.data); setAttendance(a.data.data);
    }).catch(() => {}).finally(() => setLoading(false));
  }, [expoId]);

  const download = async (type) => {
    const r = await api.get(`/analytics/reports/${type}.csv?expo=${expoId}`, { responseType: 'blob' });
    const url = URL.createObjectURL(r.data);
    const a = document.createElement('a');
    a.href = url; a.download = `${type}-report.csv`; a.click();
    URL.revokeObjectURL(url);
  };

  if (loading && !perf.length) return <PageLoader />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-navy">Reports & Analytics</h1>
          <p className="text-sm text-slate-500">Registration, exhibitor and booth reports</p>
        </div>
        <div className="flex items-end gap-2">
          <Field label="Expo"><select className="input w-64" value={expoId} onChange={(e) => setExpoId(e.target.value)}>{expos.map((e) => <option key={e._id} value={e._id}>{e.title}</option>)}</select></Field>
          <div className="flex gap-2">
            {['attendees', 'exhibitors', 'booths'].map((t) => (
              <button key={t} className="btn-outline capitalize" onClick={() => download(t)}><Download className="h-4 w-4" /> {t}
              </button>
            ))}
          </div>
        </div>
      </div>

      {attendance && (
        <Card>
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-semibold text-navy">Attendance — {expos.find((e) => e._id === expoId)?.title}</h3>
            <span className="rounded-full bg-brand/10 px-3 py-1 text-sm font-bold text-brand">{attendance.attendanceRate}% attended</span>
          </div>
          <div className="mb-3 h-3 w-full overflow-hidden rounded-full bg-slate-100">
            <div className="h-full rounded-full bg-brand transition-all" style={{ width: `${attendance.attendanceRate}%` }} />
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl bg-slate-50 p-4 text-center"><div className="text-3xl font-bold text-navy">{attendance.registered}</div><div className="text-xs text-slate-500">Registered</div></div>
            <div className="rounded-xl bg-emerald-50 p-4 text-center"><div className="text-3xl font-bold text-emerald-600">{attendance.checkedIn}</div><div className="text-xs text-slate-500">Checked In</div></div>
            <div className="rounded-xl bg-amber-50 p-4 text-center"><div className="text-3xl font-bold text-amber-600">{attendance.yetToArrive}</div><div className="text-xs text-slate-500">Yet to Arrive</div></div>
            <div className="rounded-xl bg-slate-50 p-4 text-center"><div className="text-3xl font-bold text-slate-500">{attendance.cancelled}</div><div className="text-xs text-slate-500">Cancelled</div></div>
          </div>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <h3 className="mb-4 font-semibold text-navy">Event Performance</h3>
          <div className="h-72">
            <ResponsiveContainer>
              <BarChart data={perf}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="title" tick={{ fontSize: 10 }} interval={0} angle={-20} textAnchor="end" height={60} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip /><Legend />
                <Bar dataKey="registrations" fill="#2868D7" name="Registrations" />
                <Bar dataKey="exhibitors" fill="#142B4A" name="Exhibitors" />
                <Bar dataKey="booths" fill="#10b981" name="Booths" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card>
          <h3 className="mb-4 font-semibold text-navy">Booth Occupancy</h3>
          {occupancy ? (
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-slate-50 p-4 text-center"><div className="text-3xl font-bold text-navy">{occupancy.total}</div><div className="text-xs text-slate-500">Total booths</div></div>
              {Object.entries(occupancy.byStatus).map(([k, v]) => (
                <div key={k} className="rounded-xl bg-slate-50 p-4 text-center"><div className="text-3xl font-bold text-brand">{v}</div><div className="text-xs capitalize text-slate-500">{k.replace('_', ' ')}</div></div>
              ))}
            </div>
          ) : <p className="text-sm text-slate-500">No booth data.</p>}
        </Card>
      </div>

      <Card>
        <h3 className="mb-4 font-semibold text-navy">Popular Sessions (by bookmarks)</h3>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50"><tr><th className="th">Session</th><th className="th">Speaker</th><th className="th">When</th><th className="th text-right">Bookmarks</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {popular.length === 0 && <tr><td className="td text-center text-slate-500" colSpan={4}>No sessions yet.</td></tr>}
              {popular.map((s, i) => (
                <tr key={i}><td className="td font-medium text-navy">{s.title}</td><td className="td">{s.speaker || '—'}</td><td className="td">{new Date(s.startTime).toLocaleString()}</td><td className="td text-right font-semibold">{s.bookmarks}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};

export default AdminReports;

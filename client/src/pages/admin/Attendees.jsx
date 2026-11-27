import { useEffect, useState } from 'react';
import api from '../../services/api';
import { Badge, Card, EmptyState, Field, formatDate, formatDateTime, PageLoader, Pagination, statusColor } from '../../components/ui';
import { Download } from 'lucide-react';
import { useDispatch } from 'react-redux';
import { toast } from '../../store/slices/uiSlice';

const AdminAttendees = () => {
  const [data, setData] = useState({ items: [], pages: 0 });
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [expoId, setExpoId] = useState('');
  const [status, setStatus] = useState('');
  const [expos, setExpos] = useState([]);
  const [checkInCode, setCheckInCode] = useState('');
  const dispatch = useDispatch();

  useEffect(() => {
    api.get('/expos?limit=50').then((r) => {
      const items = r.data.data.items;
      setExpos(items);
      if (items[0]) setExpoId(items[0]._id);
    }).catch(() => {});
  }, []);

  const load = () => {
    setLoading(true);
    api.get(`/registrations?expo=${expoId}&status=${status}&page=${page}&limit=15`).then((r) => setData(r.data.data)).catch(() => {}).finally(() => setLoading(false));
  };
  useEffect(load, [expoId, status, page]); // eslint-disable-line

  const checkIn = async (e) => {
    e.preventDefault();
    try {
      const r = await api.post('/registrations/check-in', { ticketNumber: checkInCode });
      dispatch(toast({ message: `Checked in: ${r.data.data.attendee} — ${r.data.data.expo}` }));
      setCheckInCode(''); load();
    } catch (err) { dispatch(toast({ type: 'error', message: err.response?.data?.message })); }
  };

  const exportCsv = async () => {
    try {
      const r = await api.get(`/registrations/export?expo=${expoId}`, { responseType: 'blob' });
      const url = URL.createObjectURL(r.data);
      const a = document.createElement('a');
      a.href = url; a.download = 'attendees.csv'; a.click();
      URL.revokeObjectURL(url);
    } catch { dispatch(toast({ type: 'error', message: 'Export failed' })); }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-navy">Attendee Management</h1>
          <p className="text-sm text-slate-500">Registrations, check-in and exports</p>
        </div>
        <div className="flex gap-2">
          <select className="input w-64" value={expoId} onChange={(e) => { setExpoId(e.target.value); setPage(1); }}>
            <option value="">All expos</option>
            {expos.map((e) => <option key={e._id} value={e._id}>{e.title}</option>)}
          </select>
          <select className="input w-40" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
            <option value="">All statuses</option>
            {['registered', 'checked_in', 'cancelled'].map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
          </select>
          <button className="btn-outline" onClick={exportCsv} disabled={!expoId}><Download className="h-4 w-4" /> CSV</button>
        </div>
      </div>

      <Card>
        <form onSubmit={checkIn} className="flex items-end gap-3">
          <Field label="Check-in by ticket number" className="flex-1">
            <input className="input" value={checkInCode} onChange={(e) => setCheckInCode(e.target.value)} placeholder="TKT-XXXXXX-XXXXXX" />
          </Field>
          <button className="btn-navy">Check In</button>
        </form>
      </Card>

      <Card className="p-0">
        {loading ? <PageLoader /> : data.items.length === 0 ? <EmptyState title="No registrations" /> : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50"><tr><th className="th">Attendee</th><th className="th">Expo</th><th className="th">Ticket</th><th className="th">Status</th><th className="th">Registered</th><th className="th">Checked In</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {data.items.map((r) => (
                  <tr key={r._id} className="hover:bg-slate-50">
                    <td className="td"><div className="font-medium text-navy">{r.attendee?.name}</div><div className="text-xs text-slate-500">{r.attendee?.email}</div></td>
                    <td className="td">{r.expo?.title}</td>
                    <td className="td"><Badge color="blue">{r.ticketType}</Badge></td>
                    <td className="td"><Badge color={statusColor(r.status)}>{r.status.replace('_', ' ')}</Badge></td>
                    <td className="td">{formatDate(r.createdAt)}</td>
                    <td className="td">{r.checkedInAt ? formatDateTime(r.checkedInAt) : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="p-4"><Pagination page={data.page} pages={data.pages} onChange={setPage} /></div>
      </Card>
    </div>
  );
};

export default AdminAttendees;

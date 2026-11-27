import { useEffect, useState } from 'react';
import api from '../../services/api';
import { Badge, Card, EmptyState, Field, formatDate, Modal, PageLoader, Pagination, statusColor } from '../../components/ui';
import { toast } from '../../store/slices/uiSlice';
import { useDispatch } from 'react-redux';

const AdminFeedback = () => {
  const [data, setData] = useState({ items: [], pages: 0 });
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [type, setType] = useState('');
  const [status, setStatus] = useState('');
  const [responding, setResponding] = useState(null);
  const [response, setResponse] = useState('');
  const dispatch = useDispatch();

  const load = () => {
    setLoading(true);
    api.get(`/feedback?page=${page}&limit=15&type=${type}&status=${status}`).then((r) => setData(r.data.data)).catch(() => {}).finally(() => setLoading(false));
  };
  useEffect(load, [page, type, status]); // eslint-disable-line

  const submitResponse = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/feedback/${responding._id}/respond`, { response });
      dispatch(toast({ message: 'Response sent — user notified' }));
      setResponding(null); setResponse(''); load();
    } catch (err) { dispatch(toast({ type: 'error', message: err.response?.data?.message })); }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-navy">Feedback & Support</h1>
          <p className="text-sm text-slate-500">User feedback, inquiries and reported issues</p>
        </div>
        <div className="flex gap-2">
          <select className="input w-40" value={type} onChange={(e) => { setType(e.target.value); setPage(1); }}>
            <option value="">All types</option>
            {['feedback', 'inquiry', 'issue'].map((t) => <option key={t}>{t}</option>)}
          </select>
          <select className="input w-40" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
            <option value="">All statuses</option>
            {['open', 'responded', 'resolved'].map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>
      </div>

      {loading ? <PageLoader /> : data.items.length === 0 ? <EmptyState title="No feedback" /> : (
        <div className="space-y-3">
          {data.items.map((f) => (
            <Card key={f._id}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold text-navy">{f.subject}</h3>
                    <Badge color="blue">{f.type}</Badge>
                    {f.rating && <Badge color="amber">{'★'.repeat(f.rating)}</Badge>}
                    <Badge color={statusColor(f.status)}>{f.status}</Badge>
                  </div>
                  <p className="mt-1 text-sm text-slate-600">{f.message}</p>
                  <p className="mt-2 text-xs text-slate-400">{f.user?.name} ({f.user?.email}) · {f.expo?.title || 'General'} · {formatDate(f.createdAt)}</p>
                  {f.response && <div className="mt-3 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800"><strong>Response:</strong> {f.response}</div>}
                </div>
                {f.status !== 'resolved' && (
                  <button className="btn-outline" onClick={() => { setResponding(f); setResponse(f.response || ''); }}>Respond</button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
      <Pagination page={data.page} pages={data.pages} onChange={setPage} />

      <Modal open={!!responding} onClose={() => setResponding(null)} title={`Respond — ${responding?.subject}`}>
        <form onSubmit={submitResponse} className="space-y-4">
          <Field label="Response"><textarea className="input min-h-32" required value={response} onChange={(e) => setResponse(e.target.value)} /></Field>
          <div className="flex justify-end gap-2">
            <button type="button" className="btn-outline" onClick={() => setResponding(null)}>Cancel</button>
            <button className="btn-primary">Send Response</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default AdminFeedback;

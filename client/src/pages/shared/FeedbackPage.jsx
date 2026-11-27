import { useEffect, useState } from 'react';
import api from '../../services/api';
import { Badge, Card, EmptyState, Field, formatDate, PageLoader, statusColor } from '../../components/ui';
import { toast } from '../../store/slices/uiSlice';
import { useDispatch } from 'react-redux';
import { Star } from 'lucide-react';

const FeedbackPage = ({ title = 'Feedback & Support', subtitle = 'Share feedback, ask questions or report an issue' }) => {
  const [expos, setExpos] = useState([]);
  const [mine, setMine] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({ type: 'feedback', subject: '', message: '', rating: 0, expoId: '' });
  const dispatch = useDispatch();

  const load = () => {
    setLoading(true);
    Promise.all([
      api.get('/feedback/me'),
      api.get('/expos?status=published&limit=50'),
    ]).then(([fb, ex]) => {
      setMine(fb.data.data);
      setExpos(ex.data.data.items || []);
    }).catch(() => {}).finally(() => setLoading(false));
  };
  useEffect(load, []); // eslint-disable-line

  const submit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = { ...form, rating: form.rating || undefined, expoId: form.expoId || undefined };
      await api.post('/feedback', payload);
      dispatch(toast({ message: 'Feedback submitted — our team will review it' }));
      setForm({ type: 'feedback', subject: '', message: '', rating: 0, expoId: '' });
      load();
    } catch (err) {
      dispatch(toast({ type: 'error', message: err.response?.data?.message || 'Failed to submit' }));
    } finally { setSubmitting(false); }
  };

  if (loading) return <PageLoader />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy">{title}</h1>
        <p className="text-sm text-slate-500">{subtitle}</p>
      </div>

      <Card>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Type">
              <select className="input" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                <option value="feedback">Feedback</option>
                <option value="inquiry">Inquiry</option>
                <option value="issue">Report an Issue</option>
              </select>
            </Field>
            <Field label="Related Expo (optional)">
              <select className="input" value={form.expoId} onChange={(e) => setForm({ ...form, expoId: e.target.value })}>
                <option value="">General / Not event-specific</option>
                {expos.map((x) => <option key={x._id} value={x._id}>{x.title}</option>)}
              </select>
            </Field>
          </div>
          <Field label="Subject">
            <input className="input" required maxLength={200} value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder="Brief summary" />
          </Field>
          <Field label="Message">
            <textarea className="input min-h-28" required maxLength={5000} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} placeholder="Tell us more..." />
          </Field>
          <Field label="Rating (optional)">
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} type="button" onClick={() => setForm({ ...form, rating: form.rating === n ? 0 : n })} className="p-1">
                  <Star className={`h-6 w-6 ${n <= form.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}`} />
                </button>
              ))}
            </div>
          </Field>
          <div className="flex justify-end">
            <button className="btn-primary" disabled={submitting}>{submitting ? 'Submitting...' : 'Submit'}</button>
          </div>
        </form>
      </Card>

      <div>
        <h2 className="mb-3 text-lg font-semibold text-navy">My Submissions</h2>
        {mine.length === 0 ? (
          <EmptyState title="No submissions yet" message="Your feedback and inquiries will appear here with admin responses." />
        ) : (
          <div className="space-y-3">
            {mine.map((f) => (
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
                    <p className="mt-2 text-xs text-slate-400">{f.expo?.title || 'General'} · {formatDate(f.createdAt)}</p>
                    {f.response && (
                      <div className="mt-3 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">
                        <strong>Admin response:</strong> {f.response}
                      </div>
                    )}
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default FeedbackPage;

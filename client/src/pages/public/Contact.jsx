import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import api from '../../services/api';
import { Card, Field } from '../../components/ui';
import { toast } from '../../store/slices/uiSlice';
import { useDispatch } from 'react-redux';
import { Send } from 'lucide-react';

const Contact = () => {
  const { user } = useSelector((s) => s.auth);
  const dispatch = useDispatch();
  const [form, setForm] = useState({ type: 'inquiry', subject: '', message: '', rating: '' });
  const [sending, setSending] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!user) return dispatch(toast({ type: 'error', message: 'Please log in to send a message' }));
    setSending(true);
    try {
      await api.post('/feedback', { ...form, rating: form.rating ? Number(form.rating) : undefined });
      dispatch(toast({ message: 'Message sent! We will get back to you soon.' }));
      setForm({ type: 'inquiry', subject: '', message: '', rating: '' });
    } catch (err) {
      dispatch(toast({ type: 'error', message: err.response?.data?.message || 'Failed to send' }));
    } finally { setSending(false); }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-16">
      <div className="text-center">
        <h1 className="text-3xl font-bold text-navy">Contact Us</h1>
        <p className="mt-2 text-slate-500">Questions, feedback or support — we would love to hear from you.</p>
      </div>
      <Card className="mt-8">
        <form onSubmit={submit} className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Type">
              <select className="input" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                <option value="inquiry">General inquiry</option>
                <option value="feedback">Feedback</option>
                <option value="issue">Report an issue</option>
              </select>
            </Field>
            {form.type === 'feedback' && (
              <Field label="Rating (1-5)">
                <select className="input" value={form.rating} onChange={(e) => setForm({ ...form, rating: e.target.value })}>
                  <option value="">Select rating</option>
                  {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n} star{n > 1 ? 's' : ''}</option>)}
                </select>
              </Field>
            )}
          </div>
          <Field label="Subject">
            <input className="input" required value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} />
          </Field>
          <Field label="Message">
            <textarea className="input min-h-32" required value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
          </Field>
          {!user && <p className="text-sm text-slate-500">You need to <Link to="/login" className="text-brand hover:underline">log in</Link> to send a message.</p>}
          <button className="btn-primary" disabled={sending || !user}><Send className="h-4 w-4" /> {sending ? 'Sending...' : 'Send Message'}</button>
        </form>
      </Card>
    </div>
  );
};

export default Contact;

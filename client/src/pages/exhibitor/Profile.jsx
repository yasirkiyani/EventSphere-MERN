import { useEffect, useState } from 'react';
import api from '../../services/api';
import { Card, Field, PageLoader } from '../../components/ui';
import { toast } from '../../store/slices/uiSlice';
import { useDispatch } from 'react-redux';
import { Save } from 'lucide-react';

const ExhibitorProfile = () => {
  const [form, setForm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const dispatch = useDispatch();

  useEffect(() => {
    api.get('/exhibitors/me/profile').then((r) => setForm(r.data.data)).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/exhibitors/me/profile', form);
      dispatch(toast({ message: 'Company profile updated' }));
    } catch (err) { dispatch(toast({ type: 'error', message: err.response?.data?.message })); }
    finally { setSaving(false); }
  };

  if (loading || !form) return <PageLoader />;

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy">Company Profile</h1>
        <p className="text-sm text-slate-500">This information is shown to organizers and attendees</p>
      </div>
      <Card>
        <form onSubmit={save} className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Company Name"><input className="input" required value={form.companyName || ''} onChange={(e) => set('companyName', e.target.value)} /></Field>
            <Field label="Category">
              <select className="input" value={form.category || 'Other'} onChange={(e) => set('category', e.target.value)}>
                {['Technology', 'Healthcare', 'Education', 'Manufacturing', 'Finance', 'Retail', 'Automotive', 'Other'].map((c) => <option key={c}>{c}</option>)}
              </select>
            </Field>
            <Field label="Website"><input className="input" value={form.website || ''} onChange={(e) => set('website', e.target.value)} placeholder="https://..." /></Field>
            <Field label="Email"><input className="input" type="email" value={form.email || ''} onChange={(e) => set('email', e.target.value)} /></Field>
            <Field label="Phone"><input className="input" value={form.phone || ''} onChange={(e) => set('phone', e.target.value)} /></Field>
            <Field label="Address"><input className="input" value={form.address || ''} onChange={(e) => set('address', e.target.value)} /></Field>
          </div>
          <Field label="Description"><textarea className="input min-h-28" value={form.description || ''} onChange={(e) => set('description', e.target.value)} /></Field>
          <Field label="Products & Services (one per line: Name | Description)">
            <textarea className="input min-h-28 font-mono text-xs" defaultValue={(form.products || []).map((p) => `${p.name} | ${p.description}`).join('\n')}
              onBlur={(e) => {
                const products = e.target.value.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
                  const [name, ...rest] = l.split('|');
                  return { name: name.trim(), description: rest.join('|').trim() };
                });
                set('products', products);
              }} />
          </Field>
          <button className="btn-primary" disabled={saving}><Save className="h-4 w-4" /> {saving ? 'Saving...' : 'Save Profile'}</button>
        </form>
      </Card>
    </div>
  );
};

export default ExhibitorProfile;

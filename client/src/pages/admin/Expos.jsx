import { useEffect, useState } from 'react';
import api from '../../services/api';
import { Badge, Card, ConfirmModal, EmptyState, Field, formatDate, Modal, PageLoader, Pagination, statusColor } from '../../components/ui';
import { Plus } from 'lucide-react';
import { useDispatch } from 'react-redux';
import { toast } from '../../store/slices/uiSlice';

const emptyForm = { title: '', description: '', theme: '', category: 'Technology', startDate: '', endDate: '', venue: '', location: '', capacity: '', status: 'draft', registrationOpensAt: '', registrationClosesAt: '' };

const AdminExpos = () => {
  const [data, setData] = useState({ items: [], pages: 0 });
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState(null); // { mode: 'create'|'edit', expo }
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [search, setSearch] = useState('');
  const dispatch = useDispatch();

  const load = () => {
    setLoading(true);
    api.get(`/expos?page=${page}&limit=10&search=${search}`).then((r) => setData(r.data.data)).catch(() => {}).finally(() => setLoading(false));
  };
  useEffect(load, [page]); // eslint-disable-line

  const openCreate = () => { setForm(emptyForm); setModal({ mode: 'create' }); };
  const openEdit = (expo) => {
    setForm({
      title: expo.title, description: expo.description || '', theme: expo.theme || '', category: expo.category,
      startDate: expo.startDate?.slice(0, 10), endDate: expo.endDate?.slice(0, 10),
      venue: expo.venue || '', location: expo.location || '', capacity: expo.capacity || '',
      status: expo.status,
      registrationOpensAt: expo.registrationOpensAt?.slice(0, 10), registrationClosesAt: expo.registrationClosesAt?.slice(0, 10),
    });
    setModal({ mode: 'edit', expo });
  };

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form, capacity: form.capacity ? Number(form.capacity) : 0 };
      if (modal.mode === 'create') await api.post('/expos', payload);
      else await api.put(`/expos/${modal.expo._id}`, payload);
      dispatch(toast({ message: `Expo ${modal.mode === 'create' ? 'created' : 'updated'}` }));
      setModal(null); load();
    } catch (err) {
      dispatch(toast({ type: 'error', message: err.response?.data?.message || 'Save failed' }));
    } finally { setSaving(false); }
  };

  const publish = async (expo) => {
    try { await api.post(`/expos/${expo._id}/publish`); dispatch(toast({ message: 'Expo published' })); load(); }
    catch (err) { dispatch(toast({ type: 'error', message: err.response?.data?.message })); }
  };

  const doDelete = async () => {
    try { await api.delete(`/expos/${confirmDelete._id}`); dispatch(toast({ message: 'Expo deleted' })); setConfirmDelete(null); load(); }
    catch (err) { dispatch(toast({ type: 'error', message: err.response?.data?.message })); }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-navy">Expo Management</h1>
          <p className="text-sm text-slate-500">Create and manage expos</p>
        </div>
        <button className="btn-primary" onClick={openCreate}><Plus className="h-4 w-4" /> New Expo</button>
      </div>

      <Card className="p-0">
        <div className="border-b border-slate-100 p-4">
          <input className="input max-w-sm" placeholder="Search expos..." value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (setPage(1), load())} />
        </div>
        {loading ? <PageLoader /> : data.items.length === 0 ? <EmptyState title="No expos yet" message="Create your first expo to get started." action={<button className="btn-primary" onClick={openCreate}>Create Expo</button>} /> : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50"><tr><th className="th">Title</th><th className="th">Dates</th><th className="th">Venue</th><th className="th">Category</th><th className="th">Status</th><th className="th text-right">Actions</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {data.items.map((e) => (
                  <tr key={e._id} className="hover:bg-slate-50">
                    <td className="td font-medium text-navy">{e.title}</td>
                    <td className="td">{formatDate(e.startDate)} – {formatDate(e.endDate)}</td>
                    <td className="td">{e.venue || '—'}</td>
                    <td className="td"><Badge color="blue">{e.category}</Badge></td>
                    <td className="td"><Badge color={statusColor(e.status)}>{e.status}</Badge></td>
                    <td className="td text-right">
                      <div className="flex justify-end gap-2">
                        {e.status === 'draft' && <button className="btn-outline px-2 py-1 text-xs" onClick={() => publish(e)}>Publish</button>}
                        <button className="btn-outline px-2 py-1 text-xs" onClick={() => openEdit(e)}>Edit</button>
                        <button className="btn-danger px-2 py-1 text-xs" onClick={() => setConfirmDelete(e)}>Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="p-4"><Pagination page={data.page} pages={data.pages} onChange={setPage} /></div>
      </Card>

      <Modal open={!!modal} onClose={() => setModal(null)} title={modal?.mode === 'create' ? 'Create Expo' : 'Edit Expo'} wide>
        <form onSubmit={save} className="grid gap-4 md:grid-cols-2">
          <Field label="Title"><input className="input" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
          <Field label="Category">
            <select className="input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              {['Technology', 'Healthcare', 'Education', 'Manufacturing', 'Finance', 'Retail', 'Automotive', 'Other'].map((c) => <option key={c}>{c}</option>)}
            </select>
          </Field>
          <Field label="Theme"><input className="input" value={form.theme} onChange={(e) => setForm({ ...form, theme: e.target.value })} /></Field>
          <Field label="Capacity (0 = unlimited)"><input className="input" type="number" min="0" value={form.capacity} onChange={(e) => setForm({ ...form, capacity: e.target.value })} /></Field>
          <Field label="Start Date"><input className="input" type="date" required value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} /></Field>
          <Field label="End Date"><input className="input" type="date" required value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} /></Field>
          <Field label="Venue"><input className="input" value={form.venue} onChange={(e) => setForm({ ...form, venue: e.target.value })} /></Field>
          <Field label="Location"><input className="input" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /></Field>
          <Field label="Registration Opens"><input className="input" type="date" value={form.registrationOpensAt} onChange={(e) => setForm({ ...form, registrationOpensAt: e.target.value })} /></Field>
          <Field label="Registration Closes"><input className="input" type="date" value={form.registrationClosesAt} onChange={(e) => setForm({ ...form, registrationClosesAt: e.target.value })} /></Field>
          <div className="md:col-span-2"><Field label="Description"><textarea className="input min-h-24" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field></div>
          <Field label="Status">
            <select className="input" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              {['draft', 'published', 'completed', 'cancelled'].map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </Field>
          <div className="flex items-end justify-end gap-2 md:col-span-2">
            <button type="button" className="btn-outline" onClick={() => setModal(null)}>Cancel</button>
            <button className="btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save Expo'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmModal open={!!confirmDelete} onClose={() => setConfirmDelete(null)} onConfirm={doDelete} title="Delete expo?" message={`This will permanently delete "${confirmDelete?.title}".`} />
    </div>
  );
};

export default AdminExpos;

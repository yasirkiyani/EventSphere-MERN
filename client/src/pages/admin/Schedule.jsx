import { useEffect, useState } from 'react';;
import api from '../../services/api';
import { Badge, Card, ConfirmModal, EmptyState, Field, formatDateTime, Modal, PageLoader, Pagination, statusColor } from '../../components/ui';
import { Plus } from 'lucide-react';
import { useDispatch } from 'react-redux';
import { toast } from '../../store/slices/uiSlice';

const emptySession = { expo: '', title: '', description: '', topic: '', type: 'talk', speaker: '', room: '', location: '', startTime: '', endTime: '', capacity: '' };

const AdminSchedule = () => {
  const [expos, setExpos] = useState([]);
  const [expoId, setExpoId] = useState('');
  const [data, setData] = useState({ items: [], pages: 0 });
  const [speakers, setSpeakers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState(emptySession);
  const [speakerModal, setSpeakerModal] = useState(false);
  const [speakerForm, setSpeakerForm] = useState({ name: '', title: '', organization: '', bio: '', email: '' });
  const [cancelTarget, setCancelTarget] = useState(null);
  const [saving, setSaving] = useState(false);
  const dispatch = useDispatch();

  useEffect(() => {
    api.get('/expos?limit=50').then((r) => {
      const items = r.data.data.items;
      setExpos(items);
      if (items[0]) setExpoId(items[0]._id);
    }).catch(() => {});
    api.get('/sessions/speakers').then((r) => setSpeakers(r.data.data)).catch(() => {});
  }, []);

  const load = () => {
    if (!expoId) return;
    setLoading(true);
    api.get(`/sessions?expo=${expoId}&page=${page}&limit=15`).then((r) => setData(r.data.data)).catch(() => {}).finally(() => setLoading(false));
  };
  useEffect(load, [expoId, page]); // eslint-disable-line

  const openCreate = () => { setForm({ ...emptySession, expo: expoId }); setModal({ mode: 'create' }); };
  const openEdit = (s) => {
    setForm({
      expo: s.expo?._id || s.expo, title: s.title, description: s.description || '', topic: s.topic || '',
      type: s.type, speaker: s.speaker?._id || s.speaker || '', room: s.room || '', location: s.location || '',
      startTime: s.startTime?.slice(0, 16), endTime: s.endTime?.slice(0, 16), capacity: s.capacity || '',
    });
    setModal({ mode: 'edit', session: s });
  };

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form, capacity: form.capacity ? Number(form.capacity) : 0, speaker: form.speaker || undefined };
      if (modal.mode === 'create') await api.post('/sessions', payload);
      else await api.put(`/sessions/${modal.session._id}`, payload);
      dispatch(toast({ message: 'Session saved' })); setModal(null); load();
    } catch (err) {
      dispatch(toast({ type: 'error', message: err.response?.data?.message || 'Save failed' }));
    } finally { setSaving(false); }
  };

  const addSpeaker = async (e) => {
    e.preventDefault();
    try {
      const r = await api.post('/sessions/speakers', speakerForm);
      setSpeakers([...speakers, r.data.data]);
      dispatch(toast({ message: 'Speaker added' })); setSpeakerModal(false); setSpeakerForm({ name: '', title: '', organization: '', bio: '', email: '' });
    } catch (err) { dispatch(toast({ type: 'error', message: err.response?.data?.message })); }
  };

  const cancelSession = async () => {
    try {
      await api.post(`/sessions/${cancelTarget._id}/cancel`);
      dispatch(toast({ message: 'Session cancelled — attendees notified' })); setCancelTarget(null); load();
    } catch (err) { dispatch(toast({ type: 'error', message: err.response?.data?.message })); }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-navy">Schedule Management</h1>
          <p className="text-sm text-slate-500">Sessions, speakers and time slots</p>
        </div>
        <div className="flex gap-2">
          <select className="input w-64" value={expoId} onChange={(e) => { setExpoId(e.target.value); setPage(1); }}>
            {expos.map((e) => <option key={e._id} value={e._id}>{e.title}</option>)}
          </select>
          <button className="btn-outline" onClick={() => setSpeakerModal(true)}>+ Speaker</button>
          <button className="btn-primary" onClick={openCreate}><Plus className="h-4 w-4" /> Session</button>
        </div>
      </div>

      <Card className="p-0">
        {loading ? <PageLoader /> : data.items.length === 0 ? <EmptyState title="No sessions" message="Create sessions for this expo." action={<button className="btn-primary" onClick={openCreate}>Create Session</button>} /> : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50"><tr><th className="th">Session</th><th className="th">Speaker</th><th className="th">When</th><th className="th">Room</th><th className="th">Status</th><th className="th text-right">Actions</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {data.items.map((s) => (
                  <tr key={s._id} className="hover:bg-slate-50">
                    <td className="td"><div className="font-medium text-navy">{s.title}</div><Badge color="slate">{s.type}</Badge></td>
                    <td className="td">{s.speaker?.name || '—'}</td>
                    <td className="td">{formatDateTime(s.startTime)}</td>
                    <td className="td">{s.room || s.location || '—'}</td>
                    <td className="td"><Badge color={statusColor(s.status)}>{s.status}</Badge></td>
                    <td className="td text-right">
                      <div className="flex justify-end gap-2">
                        <button className="btn-outline px-2 py-1 text-xs" onClick={() => openEdit(s)}>Edit</button>
                        {s.status === 'scheduled' && <button className="btn-danger px-2 py-1 text-xs" onClick={() => setCancelTarget(s)}>Cancel</button>}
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

      <Modal open={!!modal} onClose={() => setModal(null)} title={modal?.mode === 'create' ? 'Create Session' : 'Edit Session'} wide>
        <form onSubmit={save} className="grid gap-4 md:grid-cols-2">
          <Field label="Title" ><input className="input" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
          <Field label="Type"><select className="input" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>{['keynote', 'workshop', 'panel', 'talk', 'networking'].map((t) => <option key={t}>{t}</option>)}</select></Field>
          <Field label="Topic"><input className="input" value={form.topic} onChange={(e) => setForm({ ...form, topic: e.target.value })} /></Field>
          <Field label="Speaker">
            <select className="input" value={form.speaker} onChange={(e) => setForm({ ...form, speaker: e.target.value })}>
              <option value="">No speaker</option>
              {speakers.map((s) => <option key={s._id} value={s._id}>{s.name} — {s.organization || s.title}</option>)}
            </select>
          </Field>
          <Field label="Start"><input className="input" type="datetime-local" required value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} /></Field>
          <Field label="End"><input className="input" type="datetime-local" required value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} /></Field>
          <Field label="Room"><input className="input" value={form.room} onChange={(e) => setForm({ ...form, room: e.target.value })} placeholder="Main Stage" /></Field>
          <Field label="Location"><input className="input" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="Hall A" /></Field>
          <Field label="Capacity (0 = unlimited)"><input className="input" type="number" min="0" value={form.capacity} onChange={(e) => setForm({ ...form, capacity: e.target.value })} /></Field>
          <div className="md:col-span-2"><Field label="Description"><textarea className="input min-h-20" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field></div>
          <div className="flex justify-end gap-2 md:col-span-2">
            <button type="button" className="btn-outline" onClick={() => setModal(null)}>Cancel</button>
            <button className="btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save Session'}</button>
          </div>
        </form>
      </Modal>

      <Modal open={speakerModal} onClose={() => setSpeakerModal(false)} title="Add Speaker">
        <form onSubmit={addSpeaker} className="space-y-4">
          <Field label="Name"><input className="input" required value={speakerForm.name} onChange={(e) => setSpeakerForm({ ...speakerForm, name: e.target.value })} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Title"><input className="input" value={speakerForm.title} onChange={(e) => setSpeakerForm({ ...speakerForm, title: e.target.value })} /></Field>
            <Field label="Organization"><input className="input" value={speakerForm.organization} onChange={(e) => setSpeakerForm({ ...speakerForm, organization: e.target.value })} /></Field>
          </div>
          <Field label="Email"><input className="input" type="email" value={speakerForm.email} onChange={(e) => setSpeakerForm({ ...speakerForm, email: e.target.value })} /></Field>
          <Field label="Bio"><textarea className="input min-h-20" value={speakerForm.bio} onChange={(e) => setSpeakerForm({ ...speakerForm, bio: e.target.value })} /></Field>
          <div className="flex justify-end gap-2"><button type="button" className="btn-outline" onClick={() => setSpeakerModal(false)}>Cancel</button><button className="btn-primary">Add</button></div>
        </form>
      </Modal>

      <ConfirmModal open={!!cancelTarget} onClose={() => setCancelTarget(null)} onConfirm={cancelSession} title="Cancel session?" message={`"${cancelTarget?.title}" will be cancelled and attendees notified.`} />
    </div>
  );
};

export default AdminSchedule;

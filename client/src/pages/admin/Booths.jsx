import { useEffect, useMemo, useState } from 'react';
import api from '../../services/api';
import { Badge, Card, EmptyState, Field, Modal, PageLoader, statusColor } from '../../components/ui';
import { Plus } from 'lucide-react';
import { useDispatch } from 'react-redux';
import { toast } from '../../store/slices/uiSlice';

const STATUS_STYLE = {
  available: 'bg-emerald-500', reserved: 'bg-amber-500', pending: 'bg-blue-500', occupied: 'bg-navy',
};

const AdminBooths = () => {
  const [expos, setExpos] = useState([]);
  const [expoId, setExpoId] = useState('');
  const [plan, setPlan] = useState([]);
  const [loading, setLoading] = useState(false);
  const [hallModal, setHallModal] = useState(false);
  const [bulkModal, setBulkModal] = useState(null); // hall
  const [boothModal, setBoothModal] = useState(null); // booth to edit
  const [forms, setForms] = useState({});
  const dispatch = useDispatch();

  useEffect(() => {
    api.get('/expos?limit=50').then((r) => {
      const items = r.data.data.items;
      setExpos(items);
      if (items[0]) setExpoId(items[0]._id);
    }).catch(() => {});
  }, []);

  const loadPlan = () => {
    if (!expoId) return;
    setLoading(true);
    api.get(`/booths/expo/${expoId}/floor-plan`).then((r) => setPlan(r.data.data)).catch(() => {}).finally(() => setLoading(false));
  };
  useEffect(loadPlan, [expoId]); // eslint-disable-line

  const allBooths = useMemo(() => plan.flatMap((h) => h.booths.map((b) => ({ ...b, hallName: h.hall.name }))), [plan]);

  const setForm = (key, val) => setForms((f) => ({ ...f, [key]: val }));

  const createHall = async (e) => {
    e.preventDefault();
    try {
      await api.post('/booths/halls', { ...forms, expo: expoId });
      dispatch(toast({ message: 'Hall created' })); setHallModal(false); setForms({}); loadPlan();
    } catch (err) { dispatch(toast({ type: 'error', message: err.response?.data?.message })); }
  };

  const createBooth = async (e) => {
    e.preventDefault();
    try {
      await api.post('/booths', { ...forms, hall: forms.hall });
      dispatch(toast({ message: 'Booth created' })); setBoothModal(null); setForms({}); loadPlan();
    } catch (err) { dispatch(toast({ type: 'error', message: err.response?.data?.message })); }
  };

  const bulkCreate = async (e) => {
    e.preventDefault();
    try {
      const booths = forms.boothNumbers.split(',').map((n) => n.trim()).filter(Boolean).map((boothNumber) => ({
        boothNumber, size: forms.size || 'M', type: forms.type || 'standard', price: Number(forms.price || 0),
      }));
      const r = await api.post(`/booths/expo/${expoId}/hall/${bulkModal._id}/bulk`, { booths });
      dispatch(toast({ message: `Created ${r.data.data.created}, skipped ${r.data.data.skipped}` }));
      setBulkModal(null); setForms({}); loadPlan();
    } catch (err) { dispatch(toast({ type: 'error', message: err.response?.data?.message })); }
  };

  const changeStatus = async (booth, status) => {
    try {
      await api.patch(`/booths/${booth._id}/status`, { status });
      dispatch(toast({ message: `Booth ${booth.boothNumber} → ${status}` })); loadPlan();
    } catch (err) { dispatch(toast({ type: 'error', message: err.response?.data?.message })); }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-navy">Booth Management</h1>
          <p className="text-sm text-slate-500">Halls, floor plans and booth inventory</p>
        </div>
        <div className="flex gap-2">
          <select className="input w-64" value={expoId} onChange={(e) => setExpoId(e.target.value)}>
            {expos.map((e) => <option key={e._id} value={e._id}>{e.title}</option>)}
          </select>
          <button className="btn-outline" onClick={() => setHallModal(true)}><Plus className="h-4 w-4" /> Hall</button>
        </div>
      </div>

      {loading ? <PageLoader /> : plan.length === 0 ? (
        <EmptyState title="No halls yet" message="Create a hall for this expo, then add booths." action={<button className="btn-primary" onClick={() => setHallModal(true)}>Create Hall</button>} />
      ) : (
        plan.map(({ hall, booths }) => (
          <Card key={hall._id}>
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-navy">{hall.name}</h3>
                <p className="text-xs text-slate-500">Floor {hall.floor} · {hall.capacity || '—'} capacity</p>
              </div>
              <div className="flex gap-2">
                <button className="btn-outline px-3 py-1 text-xs" onClick={() => { setBulkModal(hall); setForms({}); }}>Bulk Add</button>
                <button className="btn-outline px-3 py-1 text-xs" onClick={() => { setBoothModal({ new: true, hall }); setForms({ hall: hall._id }); }}>+ Booth</button>
              </div>
            </div>

            {/* Interactive floor plan */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="grid grid-cols-6 gap-2">
                {booths.map((b) => (
                  <button key={b._id} disabled={b.status === 'occupied'}
                    onClick={() => changeStatus(b, b.status === 'available' ? 'reserved' : 'available')}
                    title={b.status === 'occupied' ? `${b.boothNumber} — occupied (release via application)` : `${b.boothNumber} — ${b.status} (click to toggle)`}
                    className={`${STATUS_STYLE[b.status]} rounded-md px-2 py-3 text-center text-xs font-semibold text-white transition ${b.status === 'occupied' ? 'cursor-not-allowed opacity-90' : 'hover:opacity-80'}`}>
                    {b.boothNumber}
                    <div className="mt-0.5 text-[10px] font-normal opacity-80">{b.size} · ${b.price}</div>
                  </button>
                ))}
                {booths.length === 0 && <p className="col-span-6 py-6 text-center text-sm text-slate-500">No booths in this hall. Add some!</p>}
              </div>
              <div className="mt-3 flex flex-wrap gap-3 text-xs text-slate-600">
                {Object.entries(STATUS_STYLE).map(([k, cls]) => (
                  <span key={k} className="flex items-center gap-1"><span className={`inline-block h-2.5 w-2.5 rounded ${cls}`} /> {k}</span>
                ))}
              </div>
            </div>
          </Card>
        ))
      )}

      {/* Booth status quick-edit table */}
      {allBooths.length > 0 && (
        <Card className="p-0">
          <div className="border-b border-slate-100 p-4 font-semibold text-navy">All Booths ({allBooths.length})</div>
          <div className="max-h-96 overflow-auto">
            <table className="w-full">
              <thead className="sticky top-0 bg-slate-50"><tr><th className="th">Booth</th><th className="th">Hall</th><th className="th">Size</th><th className="th">Type</th><th className="th">Price</th><th className="th">Status</th><th className="th">Assigned To</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {allBooths.map((b) => (
                  <tr key={b._id} className="hover:bg-slate-50">
                    <td className="td font-medium">{b.boothNumber}</td>
                    <td className="td">{b.hallName}</td>
                    <td className="td">{b.size}</td>
                    <td className="td">{b.type}</td>
                    <td className="td">${b.price}</td>
                    <td className="td"><Badge color={statusColor(b.status)}>{b.status}</Badge></td>
                    <td className="td">{b.assignedTo?.name || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Create hall modal */}
      <Modal open={hallModal} onClose={() => setHallModal(false)} title="Create Hall">
        <form onSubmit={createHall} className="space-y-4">
          <Field label="Name"><input className="input" required value={forms.name || ''} onChange={(e) => setForm('name', e.target.value)} placeholder="Hall A - Main" /></Field>
          <Field label="Floor"><input className="input" value={forms.floor || ''} onChange={(e) => setForm('floor', e.target.value)} placeholder="Ground" /></Field>
          <Field label="Capacity"><input className="input" type="number" value={forms.capacity || ''} onChange={(e) => setForm('capacity', e.target.value)} /></Field>
          <div className="flex justify-end gap-2"><button type="button" className="btn-outline" onClick={() => setHallModal(false)}>Cancel</button><button className="btn-primary">Create</button></div>
        </form>
      </Modal>

      {/* Bulk booths modal */}
      <Modal open={!!bulkModal} onClose={() => setBulkModal(null)} title={`Bulk Add Booths — ${bulkModal?.name}`}>
        <form onSubmit={bulkCreate} className="space-y-4">
          <Field label="Booth Numbers (comma separated)"><input className="input" required value={forms.boothNumbers || ''} onChange={(e) => setForm('boothNumbers', e.target.value)} placeholder="A1, A2, A3, B1, B2" /></Field>
          <div className="grid grid-cols-3 gap-3">
            <Field label="Size"><select className="input" value={forms.size || 'M'} onChange={(e) => setForm('size', e.target.value)}>{['S', 'M', 'L', 'XL'].map((s) => <option key={s}>{s}</option>)}</select></Field>
            <Field label="Type"><select className="input" value={forms.type || 'standard'} onChange={(e) => setForm('type', e.target.value)}>{['standard', 'corner', 'island', 'premium'].map((t) => <option key={t}>{t}</option>)}</select></Field>
            <Field label="Price"><input className="input" type="number" min="0" value={forms.price || ''} onChange={(e) => setForm('price', e.target.value)} /></Field>
          </div>
          <div className="flex justify-end gap-2"><button type="button" className="btn-outline" onClick={() => setBulkModal(null)}>Cancel</button><button className="btn-primary">Add Booths</button></div>
        </form>
      </Modal>

      {/* Single booth modal */}
      <Modal open={!!boothModal} onClose={() => setBoothModal(null)} title="Add Booth">
        <form onSubmit={createBooth} className="space-y-4">
          <Field label="Booth Number"><input className="input" required value={forms.boothNumber || ''} onChange={(e) => setForm('boothNumber', e.target.value)} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Size"><select className="input" value={forms.size || 'M'} onChange={(e) => setForm('size', e.target.value)}>{['S', 'M', 'L', 'XL'].map((s) => <option key={s}>{s}</option>)}</select></Field>
            <Field label="Type"><select className="input" value={forms.type || 'standard'} onChange={(e) => setForm('type', e.target.value)}>{['standard', 'corner', 'island', 'premium'].map((t) => <option key={t}>{t}</option>)}</select></Field>
          </div>
          <Field label="Price"><input className="input" type="number" min="0" value={forms.price || ''} onChange={(e) => setForm('price', e.target.value)} /></Field>
          <div className="flex justify-end gap-2"><button type="button" className="btn-outline" onClick={() => setBoothModal(null)}>Cancel</button><button className="btn-primary">Create Booth</button></div>
        </form>
      </Modal>
    </div>
  );
};

export default AdminBooths;

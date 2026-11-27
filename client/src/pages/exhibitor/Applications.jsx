import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { Badge, Card, EmptyState, Field, formatDate, Modal, PageLoader, Pagination, statusColor } from '../../components/ui';
import { toast } from '../../store/slices/uiSlice';
import { useDispatch } from 'react-redux';

const ExhibitorApplications = () => {
  const [data, setData] = useState({ items: [], pages: 0 });
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [expoList, setExpoList] = useState([]);
  const [applyExpo, setApplyExpo] = useState('');
  const [pitch, setPitch] = useState('');
  const [applying, setApplying] = useState(false);
  const [boothPicker, setBoothPicker] = useState(null); // { app, mode: 'reserve' | 'change' }
  const [booths, setBooths] = useState([]);
  const [selectedBooths, setSelectedBooths] = useState(new Set());
  const [changeNote, setChangeNote] = useState('');
  const [requesting, setRequesting] = useState(false);
  const dispatch = useDispatch();

  const load = () => {
    setLoading(true);
    api.get(`/exhibitors/me/applications?page=${page}&limit=10`).then((r) => setData(r.data.data)).catch(() => {}).finally(() => setLoading(false));
  };
  useEffect(() => {
    load();
    api.get('/expos?status=published&limit=50').then((r) => setExpoList(r.data.data.items)).catch(() => {});
  }, [page]); // eslint-disable-line

  const apply = async (e) => {
    e.preventDefault();
    setApplying(true);
    try {
      await api.post('/exhibitors/apply', { expoId: applyExpo, pitch });
      dispatch(toast({ message: 'Application submitted! Track its status below.' }));
      setApplyExpo(''); setPitch(''); load();
    } catch (err) { dispatch(toast({ type: 'error', message: err.response?.data?.message })); }
    finally { setApplying(false); }
  };

  const appBoothIds = (a) => {
    const ids = new Set();
    if (a?.booth?._id || a?.booth) ids.add((a.booth._id || a.booth).toString());
    (a?.booths || []).forEach((b) => ids.add((b._id || b).toString()));
    return ids;
  };

  const appBoothNames = (a) => {
    const seen = new Set(); const names = [];
    [a?.booth, ...(a?.booths || [])].forEach((b) => {
      const id = (b?._id || b)?.toString();
      if (id && !seen.has(id) && b?.boothNumber) { seen.add(id); names.push(b.boothNumber); }
    });
    return names;
  };

  const openBoothPicker = async (app, mode = 'reserve') => {
    setBoothPicker({ app, mode });
    setChangeNote('');
    setSelectedBooths(new Set(appBoothIds(app)));
    const expoId = app.expo?._id || app.expo;
    const r = await api.get(`/exhibitors/admin/available-booths?expo=${expoId}&limit=200`);
    setBooths(r.data.data.items);
  };

  const toggleBooth = (id) => {
    setSelectedBooths((prev) => {
      const n = new Set(prev);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });
  };

  const submitBooths = async () => {
    const ids = [...selectedBooths];
    if (!ids.length) { dispatch(toast({ type: 'error', message: 'Select at least one booth' })); return; }
    setRequesting(true);
    try {
      if (boothPicker.mode === 'change') {
        await api.post(`/exhibitors/applications/${boothPicker.app._id}/booth-change-request`, { boothIds: ids, note: changeNote || undefined });
        dispatch(toast({ message: 'Booth change request sent — admin will review it' }));
      } else {
        await api.post(`/exhibitors/applications/${boothPicker.app._id}/booth`, { boothIds: ids });
        dispatch(toast({ message: `${ids.length} booth(s) reserved!` }));
      }
      setBoothPicker(null); load();
    } catch (err) { dispatch(toast({ type: 'error', message: err.response?.data?.message })); }
    finally { setRequesting(false); }
  };

  const appliedExpoIds = new Set(data.items.map((a) => (a.expo?._id || a.expo)?.toString()));
  const availableExpos = expoList.filter((e) => !appliedExpoIds.has(e._id));

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-navy">Expo Applications</h1>
        <p className="text-sm text-slate-500">Apply to expos and track your applications</p>
      </div>

      <Card>
        <h3 className="mb-3 font-semibold text-navy">Apply to an Expo</h3>
        {availableExpos.length === 0 ? (
          <p className="text-sm text-slate-500">No published expos available to apply to.</p>
        ) : (
          <form onSubmit={apply} className="grid gap-3 md:grid-cols-3">
            <Field label="Expo">
              <select className="input" required value={applyExpo} onChange={(e) => setApplyExpo(e.target.value)}>
                <option value="">Select expo...</option>
                {availableExpos.map((e) => <option key={e._id} value={e._id}>{e.title} — {formatDate(e.startDate)}</option>)}
              </select>
            </Field>
            <Field label="Pitch (optional)" className="md:col-span-1"><input className="input" value={pitch} onChange={(e) => setPitch(e.target.value)} placeholder="Why should we accept you?" /></Field>
            <div className="flex items-end"><button className="btn-primary" disabled={applying || !applyExpo}>{applying ? 'Submitting...' : 'Submit Application'}</button></div>
          </form>
        )}
      </Card>

      <Card className="p-0">
        {loading ? <PageLoader /> : data.items.length === 0 ? <EmptyState title="No applications yet" /> : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50"><tr><th className="th">Expo</th><th className="th">Booth</th><th className="th">Status</th><th className="th">Applied</th><th className="th text-right">Actions</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {data.items.map((a) => (
                  <tr key={a._id} className="hover:bg-slate-50">
                    <td className="td"><div className="font-medium text-navy">{a.expo?.title}</div><div className="text-xs text-slate-500">{formatDate(a.expo?.startDate)}</div></td>
                    <td className="td">
                      {(() => { const n = appBoothNames(a); return n.length ? n.join(', ') : '—'; })()}
                    </td>
                    <td className="td">
                      <Badge color={statusColor(a.status)}>{a.status}</Badge>
                      {a.boothChangeRequest?.status === 'pending' && <div className="mt-1"><Badge color="amber">change → {(a.boothChangeRequest.booths?.length || 1)} booth(s)</Badge></div>}
                      {a.rejectionReason && <div className="mt-1 text-xs text-red-500">{a.rejectionReason}</div>}
                    </td>
                    <td className="td">{formatDate(a.createdAt)}</td>
                    <td className="td text-right">
                      <div className="flex justify-end gap-2">
                        {(a.status === 'approved' || a.status === 'pending') && !a.booth && (
                          <button className="btn-outline px-2 py-1 text-xs" onClick={() => openBoothPicker(a, 'reserve')}>Choose Booth</button>
                        )}
                        {a.status === 'approved' && a.booth && a.boothChangeRequest?.status !== 'pending' && (
                          <button className="btn-outline px-2 py-1 text-xs" onClick={() => openBoothPicker(a, 'change')}>Request Booth Change</button>
                        )}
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

      <Modal open={!!boothPicker} onClose={() => setBoothPicker(null)} title={`${boothPicker?.mode === 'change' ? 'Request Booth Change' : 'Choose a Booth'} — ${boothPicker?.app?.expo?.title}`} wide>
        {boothPicker?.mode === 'change' && (
          <div className="mb-3">
            <Field label="Reason / note for admin (optional)">
              <input className="input" value={changeNote} onChange={(e) => setChangeNote(e.target.value)} placeholder="e.g. Need larger booths near the entrance" />
            </Field>
            <p className="mt-1 text-xs text-slate-500">Your current booths stay assigned until admin approves the change. Select the booths you want to end up with.</p>
          </div>
        )}
        <div className="grid max-h-[50vh] grid-cols-2 gap-2 overflow-y-auto md:grid-cols-4">
          {booths.length === 0 && <p className="col-span-4 py-8 text-center text-sm text-slate-500">No available booths.</p>}
          {booths.map((b) => {
            const sel = selectedBooths.has(b._id);
            return (
              <button key={b._id} type="button" onClick={() => toggleBooth(b._id)}
                className={`rounded-lg border p-3 text-left transition ${sel ? 'border-brand bg-brand/10 ring-2 ring-brand' : 'border-emerald-200 bg-emerald-50 hover:border-emerald-400'}`}>
                <div className="font-bold text-navy">{b.boothNumber} {sel && '✓'}</div>
                <div className="text-xs text-slate-500">{b.hall?.name} · {b.size} · ${b.price}</div>
              </button>
            );
          })}
        </div>
        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
          <span className="text-sm text-slate-600">{selectedBooths.size} booth(s) selected</span>
          <div className="flex gap-2">
            <button type="button" className="btn-outline" onClick={() => setBoothPicker(null)}>Cancel</button>
            <button type="button" className="btn-primary" onClick={submitBooths} disabled={requesting || !selectedBooths.size}>
              {requesting ? 'Submitting...' : boothPicker?.mode === 'change' ? `Request Change (${selectedBooths.size})` : `Reserve ${selectedBooths.size} Booth(s)`}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default ExhibitorApplications;

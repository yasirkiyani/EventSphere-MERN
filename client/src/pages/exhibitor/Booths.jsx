import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { Badge, Card, EmptyState, Field, formatDate, Modal, PageLoader, statusColor } from '../../components/ui';
import { toast } from '../../store/slices/uiSlice';
import { useDispatch } from 'react-redux';
import { MessageSquare } from 'lucide-react';

const STATUS_STYLE = { available: 'bg-emerald-500', reserved: 'bg-amber-500', pending: 'bg-blue-500', occupied: 'bg-navy' };

const ExhibitorBooths = () => {
  const [apps, setApps] = useState([]);
  const [selectedApp, setSelectedApp] = useState(null);
  const [plan, setPlan] = useState([]);
  const [neighbors, setNeighbors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msgTarget, setMsgTarget] = useState(null);
  const [msgBody, setMsgBody] = useState('');
  const [changeOpen, setChangeOpen] = useState(false);
  const [changeBooths, setChangeBooths] = useState([]);
  const [changeSelected, setChangeSelected] = useState(new Set());
  const [changeNote, setChangeNote] = useState('');
  const [requesting, setRequesting] = useState(false);
  const navigate = useNavigate();
  const dispatch = useDispatch();

  useEffect(() => {
    api.get('/exhibitors/me/applications?limit=20').then((r) => {
      const approved = r.data.data.items.filter((a) => a.status === 'approved' || a.booth);
      setApps(approved);
      if (approved[0]) setSelectedApp(approved[0]);
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!selectedApp) return;
    const expoId = selectedApp.expo?._id || selectedApp.expo;
    api.get(`/booths/expo/${expoId}/floor-plan`).then((r) => setPlan(r.data.data)).catch(() => {});
  }, [selectedApp]);

  const loadNeighbors = async () => {
    if (!selectedApp?.booth) return;
    const expoId = selectedApp.expo?._id || selectedApp.expo;
    const r = await api.get(`/exhibitors/expos/${expoId}/booths/${selectedApp.booth._id}/neighbors`);
    setNeighbors(r.data.data);
  };
  useEffect(() => { loadNeighbors(); }, [selectedApp]); // eslint-disable-line

  const ownedBoothIds = (app) => {
    const ids = new Set();
    if (app?.booth?._id || app?.booth) ids.add((app.booth._id || app.booth).toString());
    (app?.booths || []).forEach((b) => ids.add((b._id || b).toString()));
    return ids;
  };

  const ownedBoothNames = (app) => {
    const seen = new Set(); const names = [];
    [app?.booth, ...(app?.booths || [])].forEach((b) => {
      const id = (b?._id || b)?.toString();
      if (id && !seen.has(id) && b?.boothNumber) { seen.add(id); names.push(b.boothNumber); }
    });
    return names;
  };

  const openChangeRequest = async () => {
    setChangeOpen(true); setChangeNote('');
    setChangeSelected(ownedBoothIds(selectedApp));
    const expoId = selectedApp.expo?._id || selectedApp.expo;
    const r = await api.get(`/exhibitors/admin/available-booths?expo=${expoId}&limit=200`).catch(() => ({ data: { data: { items: [] } } }));
    setChangeBooths(r.data.data.items);
  };

  const toggleChangeBooth = (id) => {
    setChangeSelected((prev) => {
      const n = new Set(prev);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });
  };

  const submitBoothChange = async () => {
    const ids = [...changeSelected];
    if (!ids.length) { dispatch(toast({ type: 'error', message: 'Select at least one booth' })); return; }
    setRequesting(true);
    try {
      await api.post(`/exhibitors/applications/${selectedApp._id}/booth-change-request`, { boothIds: ids, note: changeNote || undefined });
      dispatch(toast({ message: 'Booth change request sent — admin will review it' }));
      setChangeOpen(false);
      const r = await api.get('/exhibitors/me/applications?limit=20');
      const approved = r.data.data.items.filter((a) => a.status === 'approved' || a.booth);
      setApps(approved);
      setSelectedApp(approved.find((a) => a._id === selectedApp._id) || approved[0]);
    } catch (err) { dispatch(toast({ type: 'error', message: err.response?.data?.message })); }
    finally { setRequesting(false); }
  };

  const sendMessage = async (e) => {
    e.preventDefault();
    try {
      await api.post('/messages', { recipientId: msgTarget.exhibitorId, expoId: selectedApp.expo?._id || selectedApp.expo, body: msgBody });
      dispatch(toast({ message: 'Message sent' }));
      setMsgTarget(null); setMsgBody(''); navigate('/exhibitor/messages');
    } catch (err) { dispatch(toast({ type: 'error', message: err.response?.data?.message })); }
  };

  if (loading) return <PageLoader />;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-navy">My Booths</h1>
        <p className="text-sm text-slate-500">Floor plans, booth assignments and neighboring exhibitors</p>
      </div>

      {apps.length === 0 ? (
        <EmptyState title="No approved applications" message="Get an application approved to see your booth." />
      ) : (
        <>
          <Field label="Select Expo/Application">
            <select className="input max-w-md" value={selectedApp?._id} onChange={(e) => setSelectedApp(apps.find((a) => a._id === e.target.value))}>
              {apps.map((a) => { const n = ownedBoothNames(a); return <option key={a._id} value={a._id}>{a.expo?.title} {n.length ? `— Booth ${n.join(', ')}` : '(no booth)'}</option>; })}
            </select>
          </Field>

          {selectedApp && (
            <div className="grid gap-6 lg:grid-cols-3">
              <div className="lg:col-span-2 space-y-4">
                {selectedApp.booth ? (
                  <Card>
                    <div className="mb-3 flex items-center justify-between">
                      <h3 className="font-semibold text-navy">{selectedApp.expo?.title} — Floor Plan</h3>
                      <div className="flex items-center gap-2">
                        <Badge color={statusColor(selectedApp.booth.status || 'occupied')}>Booth {ownedBoothNames(selectedApp).join(', ') || selectedApp.booth.boothNumber}</Badge>
                        {selectedApp.boothChangeRequest?.status === 'pending' ? (
                          <Badge color="amber">change → {(selectedApp.boothChangeRequest.booths?.length || 1)} booth(s)</Badge>
                        ) : (
                          <button className="btn-outline px-2 py-1 text-xs" onClick={openChangeRequest}>Request Booth Change</button>
                        )}
                      </div>
                    </div>
                    {plan.map(({ hall, booths }) => (
                      <div key={hall._id} className="mb-4">
                        <div className="mb-2 text-sm font-medium text-slate-600">{hall.name} ({hall.floor})</div>
                        <div className="grid grid-cols-6 gap-2">
                          {booths.map((b) => {
                            const mine = ownedBoothIds(selectedApp).has(b._id);
                            return (
                              <div key={b._id} title={`${b.boothNumber} — ${b.status}`}
                                className={`rounded-md px-2 py-3 text-center text-xs font-semibold text-white ${mine ? 'ring-4 ring-brand bg-brand' : STATUS_STYLE[b.status]}`}>
                                {b.boothNumber}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                    <div className="flex flex-wrap gap-3 text-xs text-slate-600">
                      {Object.entries(STATUS_STYLE).map(([k, cls]) => <span key={k} className="flex items-center gap-1"><span className={`inline-block h-2.5 w-2.5 rounded ${cls}`} /> {k}</span>)}
                    </div>
                  </Card>
                ) : (
                  <Card><p className="text-sm text-slate-500">No booth assigned yet. <a href="/exhibitor/applications" className="text-brand hover:underline">Choose a booth</a> from your application.</p></Card>
                )}

                <Card>
                  <h3 className="mb-3 font-semibold text-navy">Event Info</h3>
                  <dl className="grid grid-cols-2 gap-2 text-sm">
                    <dt className="text-slate-500">Dates</dt><dd>{formatDate(selectedApp.expo?.startDate)} – {formatDate(selectedApp.expo?.endDate)}</dd>
                    <dt className="text-slate-500">Venue</dt><dd>{selectedApp.expo?.venue}</dd>
                    <dt className="text-slate-500">Location</dt><dd>{selectedApp.expo?.location}</dd>
                    <dt className="text-slate-500">Application status</dt><dd><Badge color={statusColor(selectedApp.status)}>{selectedApp.status}</Badge></dd>
                  </dl>
                  {selectedApp.rejectionReason && <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">Rejection reason: {selectedApp.rejectionReason}</p>}
                </Card>
              </div>

              <Card>
                <h3 className="mb-3 font-semibold text-navy">Neighbors in Your Hall</h3>
                {neighbors.length === 0 ? <p className="text-sm text-slate-500">No neighboring exhibitors yet.</p> : (
                  <div className="space-y-2">
                    {neighbors.map((n) => (
                      <div key={n.booth} className="flex items-center justify-between rounded-lg border border-slate-100 p-3">
                        <div>
                          <div className="text-sm font-medium text-navy">Booth {n.booth}</div>
                          <div className="text-xs text-slate-500">{n.companyName}</div>
                        </div>
                        <button className="btn-outline px-2 py-1 text-xs" onClick={() => setMsgTarget(n)}><MessageSquare className="h-3.5 w-3.5" /></button>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </div>
          )}
        </>
      )}

      <Modal open={changeOpen} onClose={() => setChangeOpen(false)} title={`Request Booth Change — ${selectedApp?.expo?.title}`} wide>
        <div className="mb-3">
          <Field label="Reason / note for admin (optional)">
            <input className="input" value={changeNote} onChange={(e) => setChangeNote(e.target.value)} placeholder="e.g. Need a larger booth near the entrance" />
          </Field>
          <p className="mt-1 text-xs text-slate-500">Your current booth stays assigned until admin approves the change.</p>
        </div>
        <div className="grid max-h-[50vh] grid-cols-2 gap-2 overflow-y-auto md:grid-cols-4">
          {changeBooths.length === 0 && <p className="col-span-4 py-8 text-center text-sm text-slate-500">No available booths.</p>}
          {changeBooths.map((b) => {
            const sel = changeSelected.has(b._id);
            return (
              <button key={b._id} type="button" onClick={() => toggleChangeBooth(b._id)}
                className={`rounded-lg border p-3 text-left transition ${sel ? 'border-brand bg-brand/10 ring-2 ring-brand' : 'border-emerald-200 bg-emerald-50 hover:border-emerald-400'}`}>
                <div className="font-bold text-navy">{b.boothNumber} {sel && '✓'}</div>
                <div className="text-xs text-slate-500">{b.hall?.name} · {b.size} · ${b.price}</div>
              </button>
            );
          })}
        </div>
        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
          <span className="text-sm text-slate-600">{changeSelected.size} booth(s) selected</span>
          <div className="flex gap-2">
            <button type="button" className="btn-outline" onClick={() => setChangeOpen(false)}>Cancel</button>
            <button type="button" className="btn-primary" onClick={submitBoothChange} disabled={requesting || !changeSelected.size}>
              {requesting ? 'Submitting...' : `Request Change (${changeSelected.size})`}
            </button>
          </div>
        </div>
      </Modal>

      <Modal open={!!msgTarget} onClose={() => setMsgTarget(null)} title={`Message ${msgTarget?.companyName}`}>
        <form onSubmit={sendMessage} className="space-y-4">
          <textarea className="input min-h-24" required value={msgBody} onChange={(e) => setMsgBody(e.target.value)} placeholder="Type your message..." />
          <div className="flex justify-end gap-2">
            <button type="button" className="btn-outline" onClick={() => setMsgTarget(null)}>Cancel</button>
            <button className="btn-primary"><MessageSquare className="h-4 w-4" /> Send</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default ExhibitorBooths;

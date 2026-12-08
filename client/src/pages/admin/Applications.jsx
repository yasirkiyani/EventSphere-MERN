import { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import api from '../../services/api';
import { Badge, Card, EmptyState, Field, formatDate, Modal, PageLoader, Pagination, statusColor } from '../../components/ui';
import { toast } from '../../store/slices/uiSlice';
import { useDispatch } from 'react-redux';

// Group booth details [{ num, hall }] by hall name, preserving order.
const groupByHall = (details) => {
  const map = new Map();
  details.forEach((d) => {
    const hall = d.hall || 'General';
    if (!map.has(hall)) map.set(hall, []);
    map.get(hall).push(d.num);
  });
  return [...map.entries()].map(([hall, nums]) => ({ hall, nums }));
};

// Booth column cell. Each instance owns its expand/collapse state, so rows
// toggle independently. `booking` = requested booths on a non-approved app,
// `changeReq` = pending boothChangeRequest booths, `assigned` = current booths.
const BoothCell = ({ booking, changeReq, assigned }) => {
  const [open, setOpen] = useState(false);
  const cellStyle = { minWidth: 180 };

  // C. Approved booth with a pending change request
  if (changeReq.length) {
    const halls = [...new Set(assigned.map((d) => d.hall).filter(Boolean))];
    return (
      <td className="td" style={cellStyle}>
        <div className="font-semibold text-navy">{assigned.map((d) => d.num).join(', ') || '—'}</div>
        {halls.length > 0 && <div className="text-xs text-slate-500">{halls.join(' · ')}</div>}
        <div className="mt-1 text-xs font-medium text-red-600">→ Requested: {changeReq.map((d) => d.num).join(', ')}</div>
      </td>
    );
  }

  // A/B. Pending booking request (1+ booths, one or more halls)
  if (booking.length) {
    const groups = groupByHall(booking);
    const multiHall = groups.length > 1;
    return (
      <td className="td" style={cellStyle}>
        <div className="text-sm font-semibold text-navy">
          {booking.length} booth{booking.length > 1 ? 's' : ''} requested
        </div>
        <div className="text-xs text-slate-500">{multiHall ? `${groups.length} halls` : groups[0].hall}</div>
        {open && (
          <div className="mt-2">
            <div className="flex flex-wrap gap-1.5">
              {booking.map((d) => (
                <span key={d.num} className="rounded-md bg-red-100 px-1.5 py-0.5 text-[13px] font-medium text-red-700">
                  {d.num}
                </span>
              ))}
            </div>
            {multiHall ? (
              <div className="mt-1.5 space-y-0.5">
                {groups.map((g) => (
                  <div key={g.hall} className="text-xs text-slate-500">
                    <span className="font-medium text-slate-600">{g.hall}:</span> {g.nums.join(', ')}
                  </div>
                ))}
              </div>
            ) : (
              <div className="mt-1.5 text-xs text-slate-500">{groups[0].hall}</div>
            )}
          </div>
        )}
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="mt-1.5 inline-flex items-center gap-1 rounded-md border border-slate-300 px-2 py-1 text-xs font-medium text-slate-600 transition hover:border-brand hover:text-brand"
        >
          {open ? 'Hide details' : 'View details'}
          {open ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        </button>
      </td>
    );
  }

  // D. Approved / assigned booths with no pending request
  if (assigned.length) {
    const halls = [...new Set(assigned.map((d) => d.hall).filter(Boolean))];
    return (
      <td className="td" style={cellStyle}>
        <div className="font-semibold text-navy">{assigned.map((d) => d.num).join(', ')}</div>
        {halls.length > 0 && <div className="text-xs text-slate-500">{halls.join(' · ')}</div>}
      </td>
    );
  }

  return <td className="td" style={cellStyle}>—</td>;
};

const AdminApplications = () => {
  const [data, setData] = useState({ items: [], pages: 0 });
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [reviewing, setReviewing] = useState(null); // { app, action }
  const [form, setForm] = useState({ boothId: '', reason: '', notes: '' });
  const [availableBooths, setAvailableBooths] = useState([]);
  const [saving, setSaving] = useState(false);
  const [reassigning, setReassigning] = useState(null); // application
  const [reassignBooths, setReassignBooths] = useState([]);
  const [reassignBoothIds, setReassignBoothIds] = useState(new Set());
  const [reassignNote, setReassignNote] = useState('');
  const [reassignSaving, setReassignSaving] = useState(false);
  const dispatch = useDispatch();

  const load = () => {
    setLoading(true);
    api.get(`/exhibitors/admin/applications?page=${page}&limit=10&status=${status}`).then((r) => setData(r.data.data)).catch(() => {}).finally(() => setLoading(false));
  };
  useEffect(load, [page, status]); // eslint-disable-line

  const openReview = async (app, action) => {
    setReviewing({ app, action });
    setForm({ boothId: app.booth?._id || '', reason: '', notes: '' });
    if (action === 'approved') {
      const r = await api.get(`/exhibitors/admin/available-booths?expo=${app.expo._id}&limit=100`);
      setAvailableBooths(r.data.data.items);
    }
  };

  const appBoothIdSet = (a) => {
    const ids = new Set();
    if (a?.booth?._id || a?.booth) ids.add((a.booth._id || a.booth).toString());
    (a?.booths || []).forEach((b) => ids.add((b._id || b).toString()));
    return ids;
  };

  const appBoothNameList = (a) => {
    const seen = new Set(); const names = [];
    [a?.booth, ...(a?.booths || [])].forEach((b) => {
      const id = (b?._id || b)?.toString();
      if (id && !seen.has(id) && b?.boothNumber) { seen.add(id); names.push(b.boothNumber); }
    });
    return names;
  };

  // Rich booth details: [{ num, hall }] for an application or a boothChangeRequest
  const boothDetails = (list) => {
    const seen = new Set(); const out = [];
    (list || []).forEach((b) => {
      const id = (b?._id || b)?.toString();
      if (id && !seen.has(id) && b?.boothNumber) {
        seen.add(id);
        out.push({ num: b.boothNumber, hall: b.hall?.name || '' });
      }
    });
    return out;
  };
  const appBoothDetails = (a) => boothDetails([a?.booth, ...(a?.booths || [])]);
  const reqBoothDetails = (a) => {
    const r = a?.boothChangeRequest;
    if (!r || r.status !== 'pending') return [];
    return boothDetails(r.booths?.length ? r.booths : [r.booth]);
  };

  const openReassign = async (app) => {
    setReassigning(app);
    // Preselect: requested booths if a change is pending, otherwise current booths
    const req = app.boothChangeRequest;
    const pre = new Set();
    if (req?.status === 'pending') {
      const reqIds = req.booths?.length ? req.booths : [req.booth];
      reqIds.forEach((b) => pre.add((b?._id || b).toString()));
    } else {
      appBoothIdSet(app).forEach((id) => pre.add(id));
    }
    setReassignBoothIds(pre);
    setReassignNote('');
    const expoId = app.expo?._id || app.expo;
    const r = await api.get(`/booths/expo/${expoId}/floor-plan`).catch(() => ({ data: { data: [] } }));
    const flat = (r.data.data || []).flatMap(({ hall, booths }) =>
      (booths || []).map((b) => ({ ...b, hallName: hall?.name }))
    );
    setReassignBooths(flat);
  };

  const toggleReassignBooth = (id) => {
    setReassignBoothIds((prev) => {
      const n = new Set(prev);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });
  };

  const submitReassign = async (e) => {
    e.preventDefault();
    const ids = [...reassignBoothIds];
    if (!ids.length) { dispatch(toast({ type: 'error', message: 'Select at least one booth' })); return; }
    setReassignSaving(true);
    try {
      await api.post(`/exhibitors/admin/applications/${reassigning._id}/reassign-booth`, { boothIds: ids, note: reassignNote || undefined });
      dispatch(toast({ message: `${ids.length} booth(s) assigned — exhibitor notified` }));
      setReassigning(null); load();
    } catch (err) {
      dispatch(toast({ type: 'error', message: err.response?.data?.message || 'Reassign failed' }));
    } finally { setReassignSaving(false); }
  };

  // One-click approve: backend assigns the application's reserved booths automatically.
  const quickApprove = async (a) => {
    try {
      await api.post(`/exhibitors/admin/applications/${a._id}/review`, { action: 'approved' });
      dispatch(toast({ message: 'Application approved — booth(s) assigned' }));
      load();
    } catch (e) {
      dispatch(toast({ type: 'error', message: e.response?.data?.message || 'Approve failed' }));
    }
  };

  // One-click approve of a pending booth change: assigns the requested booths.
  const quickApproveChange = async (a) => {
    const req = a.boothChangeRequest;
    const ids = (req?.booths?.length ? req.booths : [req?.booth])
      .map((b) => (b?._id || b)?.toString()).filter(Boolean);
    if (!ids.length) { openReassign(a); return; }
    try {
      await api.post(`/exhibitors/admin/applications/${a._id}/reassign-booth`, { boothIds: ids });
      dispatch(toast({ message: 'Booth change approved — exhibitor notified' }));
      load();
    } catch (e) {
      dispatch(toast({ type: 'error', message: e.response?.data?.message || 'Approve failed' }));
    }
  };

  const submitReview = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post(`/exhibitors/admin/applications/${reviewing.app._id}/review`, {
        action: reviewing.action, boothId: form.boothId || undefined, reason: form.reason || undefined, notes: form.notes || undefined,
      });
      dispatch(toast({ message: `Application ${reviewing.action === 'approved' ? 'approved' : reviewing.action === 'rejected' ? 'rejected' : 'moved to review'}` }));
      setReviewing(null); load();
    } catch (err) {
      dispatch(toast({ type: 'error', message: err.response?.data?.message || 'Review failed' }));
    } finally { setSaving(false); }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-navy">Exhibitor Applications</h1>
          <p className="text-sm text-slate-500">Review and manage exhibitor applications</p>
        </div>
        <select className="input w-48" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
          <option value="">All statuses</option>
          {['pending', 'under_review', 'approved', 'rejected', 'withdrawn'].map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      {data.items.some((a) => (a.status !== 'approved' && appBoothDetails(a).length > 0) || reqBoothDetails(a).length > 0) && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-75" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-red-500" />
          </span>
          <strong>Booth requests pending:</strong>
          {data.items.filter((a) => a.status !== 'approved' && appBoothDetails(a).length > 0).length} booking request(s),{' '}
          {data.items.filter((a) => reqBoothDetails(a).length > 0).length} change request(s) — review the highlighted rows below.
        </div>
      )}

      <Card className="p-0">
        {loading ? <PageLoader /> : data.items.length === 0 ? <EmptyState title="No applications" /> : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50"><tr>
                <th className="th">Company</th><th className="th">Expo</th><th className="th">Category</th><th className="th" style={{ minWidth: 180 }}>Booth</th><th className="th">Status</th><th className="th">Applied</th><th className="th text-right">Actions</th>
              </tr></thead>
              <tbody className="divide-y divide-slate-100">
                {data.items.map((a) => (
                  <tr key={a._id} className={`hover:bg-slate-50 ${(a.status !== 'approved' && appBoothDetails(a).length > 0) || reqBoothDetails(a).length > 0 ? 'bg-red-50/60' : ''}`}>
                    <td className="td">
                      <div className="font-medium text-navy">{a.companyName}</div>
                      <div className="text-xs text-slate-500">{a.exhibitor?.email}</div>
                    </td>
                    <td className="td">{a.expo?.title}</td>
                    <td className="td"><Badge color="blue">{a.category}</Badge></td>
                    <BoothCell
                      booking={a.status !== 'approved' ? appBoothDetails(a) : []}
                      changeReq={reqBoothDetails(a)}
                      assigned={appBoothDetails(a)}
                    />
                    <td className="td"><Badge color={statusColor(a.status)}>{a.status}</Badge></td>
                    <td className="td">{formatDate(a.createdAt)}</td>
                    <td className="td text-right">
                      <div className="flex justify-end gap-2">
                        {a.status !== 'approved' && <button className="btn-outline px-2 py-1 text-xs" onClick={() => quickApprove(a)}>Approve</button>}
                        {a.status !== 'rejected' && <button className="btn-danger px-2 py-1 text-xs" onClick={() => openReview(a, 'rejected')}>Reject</button>}
                        {a.status === 'pending' && <button className="btn-outline px-2 py-1 text-xs" onClick={() => openReview(a, 'under_review')}>Review</button>}
                        {a.status === 'approved' && (
                          <button className="btn-outline px-2 py-1 text-xs" onClick={() => (a.boothChangeRequest?.status === 'pending' ? quickApproveChange(a) : openReassign(a))}>
                            {a.boothChangeRequest?.status === 'pending' ? 'Approve Change' : 'Change Booth'}
                          </button>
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

      <Modal open={!!reviewing} onClose={() => setReviewing(null)} title={`${reviewing?.action === 'approved' ? 'Approve' : reviewing?.action === 'rejected' ? 'Reject' : 'Review'} — ${reviewing?.app?.companyName}`}>
        {reviewing?.app?.pitch && <p className="mb-4 rounded-lg bg-slate-50 p-3 text-sm text-slate-600">"{reviewing.app.pitch}"</p>}
        <form onSubmit={submitReview} className="space-y-4">
          {reviewing?.action === 'approved' && (
            <Field label="Assign Booth (optional)">
              <select className="input" value={form.boothId} onChange={(e) => setForm({ ...form, boothId: e.target.value })}>
                <option value="">No booth</option>
                {availableBooths.map((b) => <option key={b._id} value={b._id}>{b.boothNumber} — {b.hall?.name} ({b.size}, ${b.price})</option>)}
              </select>
            </Field>
          )}
          {reviewing?.action === 'rejected' && (
            <Field label="Rejection Reason"><input className="input" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} placeholder="Reason for rejection" /></Field>
          )}
          <Field label="Internal Notes"><textarea className="input" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></Field>
          <div className="flex justify-end gap-2">
            <button type="button" className="btn-outline" onClick={() => setReviewing(null)}>Cancel</button>
            <button className="btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Submit'}</button>
          </div>
        </form>
      </Modal>

      <Modal open={!!reassigning} onClose={() => setReassigning(null)} title={`Change Booth — ${reassigning?.companyName}`} wide>
        {reassigning?.boothChangeRequest?.note && (
          <p className="mb-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">Exhibitor's request: "{reassigning.boothChangeRequest.note}"</p>
        )}
        <form onSubmit={submitReassign} className="space-y-4">
          <div>
            <p className="mb-2 text-sm font-medium text-navy">Current booths: {appBoothNameList(reassigning || {}).join(', ') || 'none'} — select the booths this exhibitor should have:</p>
            <div className="grid max-h-[45vh] grid-cols-2 gap-2 overflow-y-auto md:grid-cols-4">
              {reassignBooths.length === 0 && <p className="col-span-4 py-6 text-center text-sm text-slate-500">No booths found for this expo.</p>}
              {reassignBooths.map((b) => {
                const own = appBoothIdSet(reassigning || {}).has(b._id);
                const disabled = (b.status === 'occupied' && !own) || b.status === 'reserved';
                const sel = reassignBoothIds.has(b._id);
                return (
                  <button key={b._id} type="button" disabled={disabled}
                    onClick={() => toggleReassignBooth(b._id)}
                    className={`rounded-lg border p-3 text-left transition ${sel ? 'border-brand bg-brand/10 ring-2 ring-brand' : 'border-slate-200 bg-white'} ${disabled ? 'cursor-not-allowed opacity-50' : 'hover:border-brand'}`}>
                    <div className="font-bold text-navy">{b.boothNumber}{own ? ' (current)' : ''} {sel && '✓'}</div>
                    <div className="text-xs text-slate-500">{b.hallName || b.hall?.name} · {b.size} · ${b.price}</div>
                    <div className="mt-1 text-xs capitalize text-slate-500">{b.status}</div>
                  </button>
                );
              })}
            </div>
          </div>
          <Field label="Note (optional)"><input className="input" value={reassignNote} onChange={(e) => setReassignNote(e.target.value)} placeholder="Reason for booth change" /></Field>
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-600">{reassignBoothIds.size} booth(s) selected</span>
            <div className="flex gap-2">
              <button type="button" className="btn-outline" onClick={() => setReassigning(null)}>Cancel</button>
              <button className="btn-primary" disabled={reassignSaving || !reassignBoothIds.size}>{reassignSaving ? 'Saving...' : `Assign ${reassignBoothIds.size} Booth(s)`}</button>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default AdminApplications;

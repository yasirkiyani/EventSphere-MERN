import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Building2, CalendarDays, LayoutGrid, MessageSquare } from 'lucide-react';
import api from '../../services/api';
import { Badge, Card, formatDate, PageLoader, statusColor } from '../../components/ui';

const ExhibitorDashboard = () => {
  const [profile, setProfile] = useState(null);
  const [apps, setApps] = useState([]);
  const [expos, setExpos] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get('/exhibitors/me/profile'),
      api.get('/exhibitors/me/applications?limit=5'),
      api.get('/expos?status=published&limit=5'),
    ]).then(([p, a, e]) => {
      setProfile(p.data.data);
      setApps(a.data.data.items);
      setExpos(e.data.data.items);
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  if (loading) return <PageLoader />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy">Exhibitor Dashboard</h1>
        <p className="text-sm text-slate-500">Welcome, {profile?.companyName}</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card><div className="flex items-center gap-3"><Building2 className="h-8 w-8 text-brand" /><div><div className="text-2xl font-bold text-navy">{apps.filter((a) => a.status === 'approved').length}</div><div className="text-xs text-slate-500">Approved Expos</div></div></div></Card>
        <Card><div className="flex items-center gap-3"><CalendarDays className="h-8 w-8 text-brand" /><div><div className="text-2xl font-bold text-navy">{apps.filter((a) => a.status === 'pending').length}</div><div className="text-xs text-slate-500">Pending Applications</div></div></div></Card>
        <Card><div className="flex items-center gap-3"><LayoutGrid className="h-8 w-8 text-brand" /><div><div className="text-2xl font-bold text-navy">{apps.filter((a) => a.booth).length}</div><div className="text-xs text-slate-500">Booths Assigned</div></div></div></Card>
        <Card><div className="flex items-center gap-3"><MessageSquare className="h-8 w-8 text-brand" /><div><div className="text-2xl font-bold text-navy">—</div><div className="text-xs text-slate-500">Messages</div></div></div></Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-semibold text-navy">My Applications</h3>
            <Link to="/exhibitor/applications" className="flex items-center gap-1 text-xs text-brand hover:underline">View all <ArrowRight className="h-3 w-3" /></Link>
          </div>
          <div className="space-y-3">
            {apps.length === 0 && <p className="text-sm text-slate-500">No applications yet. <Link to="/exhibitor/expos" className="text-brand hover:underline">Browse expos</Link> to apply.</p>}
            {apps.map((a) => (
              <div key={a._id} className="flex items-center justify-between rounded-lg border border-slate-100 p-3">
                <div>
                  <div className="font-medium text-navy">{a.expo?.title}</div>
                  <div className="text-xs text-slate-500">{formatDate(a.expo?.startDate)} {a.booth ? `· Booth ${a.booth.boothNumber}` : ''}</div>
                </div>
                <Badge color={statusColor(a.status)}>{a.status}</Badge>
              </div>
            ))}
          </div>
        </Card>
        <Card>
          <h3 className="mb-4 font-semibold text-navy">Open for Applications</h3>
          <div className="space-y-3">
            {expos.filter((e) => !apps.some((a) => a.expo?._id === e._id || a.expo === e._id)).length === 0 && <p className="text-sm text-slate-500">You've applied to all published expos.</p>}
            {expos.filter((e) => !apps.some((a) => (a.expo?._id || a.expo) === e._id)).map((e) => (
              <div key={e._id} className="flex items-center justify-between rounded-lg border border-slate-100 p-3">
                <div>
                  <div className="font-medium text-navy">{e.title}</div>
                  <div className="text-xs text-slate-500">{formatDate(e.startDate)} · {e.location}</div>
                </div>
                <Link to="/exhibitor/applications" className="btn-outline px-3 py-1 text-xs">Apply</Link>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
};

export default ExhibitorDashboard;

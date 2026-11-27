import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CalendarDays, Ticket } from 'lucide-react';
import api from '../../services/api';
import { Badge, Card, EmptyState, formatDate, PageLoader, statusColor } from '../../components/ui';

const AttendeeDashboard = () => {
  const [regs, setRegs] = useState(null);
  const [expos, setExpos] = useState([]);

  useEffect(() => {
    api.get('/registrations/me?limit=5').then((r) => setRegs(r.data.data.items)).catch(() => setRegs([]));
    api.get('/expos?status=published&upcoming=true&limit=6').then((r) => setExpos(r.data.data.items)).catch(() => {});
  }, []);

  if (!regs) return <PageLoader />;
  const registeredIds = new Set(regs.map((r) => (r.expo?._id || r.expo)?.toString()));
  const upcoming = expos.filter((e) => !registeredIds.has(e._id));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy">Attendee Dashboard</h1>
        <p className="text-sm text-slate-500">Your expos, tickets and schedule</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Link to="/attendee/tickets"><Card className="flex items-center gap-4 transition hover:shadow-md"><Ticket className="h-10 w-10 text-brand" /><div><div className="text-2xl font-bold text-navy">{regs.length}</div><div className="text-xs text-slate-500">My Registrations</div></div></Card></Link>
        <Link to="/attendee/sessions"><Card className="flex items-center gap-4 transition hover:shadow-md"><CalendarDays className="h-10 w-10 text-brand" /><div><div className="text-2xl font-bold text-navy">{upcoming.length}</div><div className="text-xs text-slate-500">Expos to Explore</div></div></Card></Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-semibold text-navy">My Registrations</h3>
            <Link to="/attendee/tickets" className="flex items-center gap-1 text-xs text-brand hover:underline">Tickets <ArrowRight className="h-3 w-3" /></Link>
          </div>
          {regs.length === 0 ? <EmptyState title="No registrations" message="Browse expos and register to get your digital ticket." /> : (
            <div className="space-y-3">
              {regs.map((r) => (
                <Link key={r._id} to="/attendee/tickets" className="flex items-center justify-between rounded-lg border border-slate-100 p-3 hover:bg-slate-50">
                  <div>
                    <div className="font-medium text-navy">{r.expo?.title}</div>
                    <div className="text-xs text-slate-500">{formatDate(r.expo?.startDate)} · {r.expo?.venue}</div>
                  </div>
                  <Badge color={statusColor(r.status)}>{r.status.replace('_', ' ')}</Badge>
                </Link>
              ))}
            </div>
          )}
        </Card>
        <Card>
          <h3 className="mb-4 font-semibold text-navy">Discover Expos</h3>
          <div className="space-y-3">
            {upcoming.length === 0 && <p className="text-sm text-slate-500">You're registered for all upcoming expos!</p>}
            {upcoming.map((e) => (
              <Link key={e._id} to={`/expos/${e._id}`} className="flex items-center justify-between rounded-lg border border-slate-100 p-3 hover:bg-slate-50">
                <div>
                  <div className="font-medium text-navy">{e.title}</div>
                  <div className="text-xs text-slate-500">{formatDate(e.startDate)} · {e.location}</div>
                </div>
                <ArrowRight className="h-4 w-4 text-brand" />
              </Link>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
};

export default AttendeeDashboard;

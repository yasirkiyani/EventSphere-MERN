import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import api from '../../services/api';
import { Badge, Card, formatDate, formatDateTime, PageLoader, statusColor } from '../../components/ui';
import { ArrowRight, CalendarDays, LayoutGrid, Ticket, Users } from 'lucide-react';

const StatCard = ({ icon: Icon, label, value, sub, to }) => (
  <Link to={to || '#'}>
    <Card className="flex items-center gap-4 transition hover:shadow-md">
      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand/10 text-brand"><Icon className="h-6 w-6" /></div>
      <div>
        <div className="text-2xl font-bold text-navy">{value ?? '—'}</div>
        <div className="text-xs text-slate-500">{label}{sub ? ` · ${sub}` : ''}</div>
      </div>
    </Card>
  </Link>
);

const AdminDashboard = () => {
  const [data, setData] = useState(null);
  const [chart, setChart] = useState([]);
  const [perf, setPerf] = useState([]);

  useEffect(() => {
    Promise.all([
      api.get('/analytics/overview'),
      api.get('/analytics/registration-chart?days=30'),
      api.get('/analytics/expo-performance'),
    ]).then(([o, c, p]) => {
      setData(o.data.data);
      setChart(c.data.data);
      setPerf(p.data.data);
    }).catch(() => {});
  }, []);

  if (!data) return <PageLoader />;

  const boothPie = Object.entries(data.booths.byStatus || {}).map(([name, value]) => ({ name, value }));
  const PIE_COLORS = ['#2868D7', '#142B4A', '#f59e0b', '#10b981', '#94a3b8'];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy">Admin Dashboard</h1>
        <p className="text-sm text-slate-500">Platform overview and performance</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={CalendarDays} label="Total Expos" value={data.events} to="/admin/expos" />
        <StatCard icon={Users} label="Attendees" value={data.attendees} />
        <StatCard icon={Users} label="Exhibitors" value={data.exhibitors} />
        <StatCard icon={LayoutGrid} label="Booths" value={data.booths.total} sub={`${data.booths.available || 0} available`} to="/admin/booths" />
        <StatCard icon={Ticket} label="Pending Applications" value={data.pendingApplications} to="/admin/applications" />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <h3 className="mb-4 font-semibold text-navy">Registrations — last 30 days</h3>
          <div className="h-64">
            <ResponsiveContainer>
              <AreaChart data={chart}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Area type="monotone" dataKey="count" stroke="#2868D7" fill="#2868D7" fillOpacity={0.15} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card>
          <h3 className="mb-4 font-semibold text-navy">Booth Occupancy</h3>
          <div className="h-64">
            <ResponsiveContainer>
              <PieChart>
                <Pie data={boothPie} dataKey="value" nameKey="name" innerRadius={50} outerRadius={80} label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                  {boothPie.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-semibold text-navy">Upcoming Events</h3>
            <Link to="/admin/expos" className="flex items-center gap-1 text-xs text-brand hover:underline">All <ArrowRight className="h-3 w-3" /></Link>
          </div>
          <div className="space-y-3">
            {data.upcomingEvents.length === 0 && <p className="text-sm text-slate-500">No upcoming published events.</p>}
            {data.upcomingEvents.map((e) => (
              <div key={e._id} className="flex items-center justify-between rounded-lg border border-slate-100 p-3">
                <div>
                  <div className="font-medium text-navy">{e.title}</div>
                  <div className="text-xs text-slate-500">{formatDate(e.startDate)} · {e.location}</div>
                </div>
                <Badge color={statusColor(e.status)}>{e.status}</Badge>
              </div>
            ))}
          </div>
        </Card>
        <Card>
          <h3 className="mb-4 font-semibold text-navy">Event Performance</h3>
          <div className="h-64">
            <ResponsiveContainer>
              <BarChart data={perf}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="title" tick={{ fontSize: 10 }} interval={0} angle={-20} textAnchor="end" height={60} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="registrations" fill="#2868D7" name="Registrations" />
                <Bar dataKey="exhibitors" fill="#142B4A" name="Exhibitors" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <Card>
        <h3 className="mb-4 font-semibold text-navy">Recent Activity</h3>
        <div className="space-y-2">
          {data.recentActivity.length === 0 && <p className="text-sm text-slate-500">No activity yet.</p>}
          {data.recentActivity.map((a) => (
            <div key={a._id} className="flex items-center justify-between border-b border-slate-50 py-2 text-sm last:border-0">
              <span><span className="font-medium text-navy">{a.actor?.name || 'System'}</span> <span className="text-slate-500">{a.action}</span></span>
              <span className="text-xs text-slate-400">{formatDateTime(a.createdAt)}</span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
};

export default AdminDashboard;

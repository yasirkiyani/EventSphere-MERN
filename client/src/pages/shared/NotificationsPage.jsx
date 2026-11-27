import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { Badge, Card, EmptyState, PageLoader } from '../../components/ui';
import { CheckCheck } from 'lucide-react';
import { useDispatch } from 'react-redux';
import { toast } from '../../store/slices/uiSlice';

const NotificationsPage = () => {
  const [data, setData] = useState(null);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const portal = `/${pathname.split('/')[1] || ''}`;

  const load = () => api.get('/notifications?limit=50').then((r) => setData(r.data.data)).catch(() => setData({ items: [] }));
  useEffect(() => { load(); const t = setInterval(load, 10000); return () => clearInterval(t); }, []);

  const markAll = async () => {
    await api.patch('/notifications/read-all');
    dispatch(toast({ message: 'All notifications marked as read' }));
    load();
  };

  const typeFallback = {
    application: '/applications',
    booth: portal === '/admin' ? '/booths' : '/booths',
    schedule: portal === '/attendee' ? '/sessions' : '/schedule',
    message: '/messages',
    registration: portal === '/admin' ? '/attendees' : '/tickets',
    announcement: '/expos',
    feedback: '/feedback', system: '/feedback',
  };
  const linkFor = (n) => n.link || `${portal}${typeFallback[n.type] || ''}` || null;

  const openNotification = async (n) => {
    if (!n.read) await api.patch(`/notifications/${n._id}/read`).catch(() => {});
    load();
    const link = linkFor(n);
    if (link) navigate(link);
  };

  if (!data) return <PageLoader />;

  return (
    <Card className="p-0">
      <div className="flex items-center justify-between border-b border-slate-100 p-4">
        <h2 className="font-semibold text-navy">Notifications {data.unread > 0 && <Badge color="red">{data.unread} new</Badge>}</h2>
        <button className="btn-outline px-3 py-1 text-xs" onClick={markAll}><CheckCheck className="h-3.5 w-3.5" /> Mark all read</button>
      </div>
      <div className="divide-y divide-slate-50">
        {data.items.length === 0 && <EmptyState title="No notifications" />}
        {data.items.map((n) => (
          <button key={n._id} onClick={() => openNotification(n)}
            className={`flex w-full items-start gap-3 px-5 py-4 text-left hover:bg-slate-50 ${n.read ? 'opacity-70' : 'bg-brand/5'}`}>
            <div className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.read ? 'bg-slate-300' : 'bg-brand'}`} />
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <span className="font-medium text-navy">{n.title}</span>
                <Badge color="slate">{n.type}</Badge>
              </div>
              {n.body && <p className="mt-0.5 text-sm text-slate-600">{n.body}</p>}
              <p className="mt-1 text-xs text-slate-400">{new Date(n.createdAt).toLocaleString()}</p>
            </div>
            {linkFor(n) && <Link to={linkFor(n)} className="shrink-0 text-xs text-brand hover:underline" onClick={(e) => e.stopPropagation()}>View</Link>}
          </button>
        ))}
      </div>
    </Card>
  );
};

export default NotificationsPage;

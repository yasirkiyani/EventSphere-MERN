import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Bell, CalendarDays, LogOut, Menu, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { logout } from '../store/slices/authSlice';
import api, { socketOrigin } from '../services/api';
import { io } from 'socket.io-client';
import { toast } from '../store/slices/uiSlice';

// Generic dashboard shell used by Admin, Exhibitor and Attendee portals.
// `nav` items: [{ to, label, icon, end? }]
const DashboardLayout = ({ title, nav, basePath, children }) => {
  const { user } = useSelector((s) => s.auth);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    const refreshUnread = () => api.get('/notifications?limit=1').then((r) => setUnread(r.data.data.unread)).catch(() => {});
    refreshUnread();
    const poll = setInterval(refreshUnread, 30000);
    const socket = io(socketOrigin() || undefined, {
      auth: { token: localStorage.getItem('token') },
      withCredentials: true,
      transports: ['websocket', 'polling'],
    });
    socket.on('notification', (n) => {
      setUnread((u) => u + 1);
      dispatch(toast({ type: 'info', message: n.title }));
    });
    socket.on('message', () => dispatch(toast({ type: 'info', message: 'New message received' })));
    return () => { socket.disconnect(); clearInterval(poll); };
  }, [dispatch]);

  const handleLogout = async () => {
    try { await api.post('/auth/logout'); } catch {}
    dispatch(logout());
    navigate('/login');
  };

  const sidebar = (
    <div className="flex h-full flex-col bg-navy text-slate-300">
      <div className="flex h-16 items-center gap-2 border-b border-navy-700 px-5 text-white">
        <CalendarDays className="h-6 w-6 text-brand" />
        <div>
          <div className="font-bold leading-tight">EventSphere</div>
          <div className="text-xs text-slate-400">{title}</div>
        </div>
      </div>
      <nav className="flex-1 space-y-1 overflow-y-auto p-3">
        {nav.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={() => setOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                isActive ? 'bg-gradient-to-r from-brand to-indigo-600 text-white shadow-md' : 'hover:bg-navy-700 hover:text-white'
              }`
            }
          >
            <span className={`flex h-7 w-7 items-center justify-center rounded-lg ${isActive ? 'bg-white/20' : 'bg-white/5'}`}>
              <item.icon className="h-4 w-4" />
            </span>
            {item.label}
            {item.to === `${basePath}/notifications` && unread > 0 && (
              <span className="ml-auto rounded-full bg-red-500 px-2 py-0.5 text-xs text-white">{unread}</span>
            )}
          </NavLink>
        ))}
      </nav>
      <div className="border-t border-navy-700 p-3">
        <div className="mb-2 px-2 text-xs text-slate-400">{user?.name} · {user?.role}</div>
        <button onClick={handleLogout} className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm hover:bg-navy-700 hover:text-white">
          <LogOut className="h-4 w-4" /> Logout
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block">{sidebar}</aside>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-64">{sidebar}</aside>
        </div>
      )}
      <div className="flex min-h-screen flex-1 flex-col lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white/90 px-4 backdrop-blur lg:px-8">
          <button className="lg:hidden" onClick={() => setOpen(true)}><Menu className="h-6 w-6 text-navy" /></button>
          <div className="hidden text-sm text-slate-500 lg:block">Welcome back, <span className="font-semibold text-navy">{user?.name}</span></div>
          <div className="flex items-center gap-3">
            <NavLink to={`${basePath}/notifications`} className="relative rounded-lg p-2 hover:bg-slate-100">
              <Bell className="h-5 w-5 text-slate-600" />
              {unread > 0 && (
                <span className="absolute right-1 top-1 flex h-2.5 w-2.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-75" />
                  <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-red-500" />
                </span>
              )}
            </NavLink>
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-navy text-sm font-bold text-white">
              {user?.name?.charAt(0)?.toUpperCase()}
            </div>
          </div>
        </header>
        <main className="flex-1 p-4 lg:p-8">{children || <Outlet />}</main>
      </div>
    </div>
  );
};

export default DashboardLayout;

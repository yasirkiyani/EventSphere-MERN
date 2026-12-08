import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { CalendarDays, LogOut, Menu, X } from 'lucide-react';
import { useState } from 'react';
import { logout } from '../store/slices/authSlice';
import api from '../services/api';

export const PublicLayout = () => {
  const { user } = useSelector((s) => s.auth);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const handleLogout = async () => {
    try { await api.post('/auth/logout'); } catch {}
    dispatch(logout());
    navigate('/');
  };

  const portalLink = user ? { admin: '/admin', exhibitor: '/exhibitor', attendee: '/attendee' }[user.role] : null;

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4">
          <Link to="/" className="flex items-center gap-2 text-navy">
            <CalendarDays className="h-7 w-7 text-brand" />
            <span className="text-xl font-bold text-gradient">EventSphere</span>
          </Link>
          <nav className="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex">
            <NavLink to="/expos" className={({ isActive }) => `nav-link ${isActive ? 'active text-brand' : 'text-slate-600'}`}>Expos</NavLink>
            <NavLink to="/exhibitors" className={({ isActive }) => `nav-link ${isActive ? 'active text-brand' : 'text-slate-600'}`}>Exhibitors</NavLink>
            <NavLink to="/contact" className={({ isActive }) => `nav-link ${isActive ? 'active text-brand' : 'text-slate-600'}`}>Contact</NavLink>
          </nav>
          <div className="hidden items-center gap-3 md:flex">
            {user ? (
              <>
                <Link to={portalLink} className="btn-navy">Dashboard</Link>
                <button onClick={handleLogout} className="btn-ghost"><LogOut className="h-4 w-4" /> Logout</button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn-ghost">Login</Link>
                <Link to="/register" className="btn-primary">Get Started</Link>
              </>
            )}
          </div>
          <button className="md:hidden" onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button>
        </div>
        {open && (
          <div className="border-t border-slate-200 bg-white px-4 py-3 md:hidden">
            <Link to="/expos" className="block py-2 text-slate-700" onClick={() => setOpen(false)}>Expos</Link>
            <Link to="/exhibitors" className="block py-2 text-slate-700" onClick={() => setOpen(false)}>Exhibitors</Link>
            <Link to="/contact" className="block py-2 text-slate-700" onClick={() => setOpen(false)}>Contact</Link>
            {user ? (
              <Link to={portalLink} className="btn-navy mt-2 w-full">Dashboard</Link>
            ) : (
              <div className="mt-2 flex gap-2">
                <Link to="/login" className="btn-outline flex-1">Login</Link>
                <Link to="/register" className="btn-primary flex-1">Register</Link>
              </div>
            )}
          </div>
        )}
      </header>
      <main className="flex-1"><Outlet /></main>
      <footer className="bg-navy text-slate-300">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 md:grid-cols-4">
          <div>
            <div className="flex items-center gap-2 text-white">
              <CalendarDays className="h-6 w-6 text-brand" />
              <span className="text-lg font-bold">EventSphere</span>
            </div>
            <p className="mt-3 text-sm">The modern platform for expos, exhibitors and attendees.</p>
          </div>
          <div>
            <h4 className="mb-3 font-semibold text-white">Platform</h4>
            <ul className="space-y-2 text-sm">
              <li><Link to="/expos" className="hover:text-white">Browse Expos</Link></li>
              <li><Link to="/exhibitors" className="hover:text-white">Exhibitor Directory</Link></li>
              <li><Link to="/register?role=exhibitor" className="hover:text-white">Become an Exhibitor</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="mb-3 font-semibold text-white">Account</h4>
            <ul className="space-y-2 text-sm">
              <li><Link to="/login" className="hover:text-white">Login</Link></li>
              <li><Link to="/register" className="hover:text-white">Create Account</Link></li>
              <li><Link to="/forgot-password" className="hover:text-white">Forgot Password</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="mb-3 font-semibold text-white">Contact</h4>
            <p className="text-sm">hello@eventsphere.demo</p>
            <p className="text-sm">+1 (555) 000-0000</p>
          </div>
        </div>
        <div className="border-t border-navy-700 py-4 text-center text-xs text-slate-400">
          © {new Date().getFullYear()} EventSphere. All rights reserved.
        </div>
      </footer>
    </div>
  );
};

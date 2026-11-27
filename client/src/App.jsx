import { Routes, Route, Navigate } from 'react-router-dom';
import { PublicLayout } from './layouts/PublicLayout';
import DashboardLayout from './layouts/DashboardLayout';
import ProtectedRoute from './routes/ProtectedRoute';
import Toasts from './components/Toasts';

import Home from './pages/public/Home';
import Expos from './pages/public/Expos';
import ExpoDetail from './pages/public/ExpoDetail';
import Exhibitors from './pages/public/Exhibitors';
import ExhibitorProfile from './pages/public/ExhibitorProfile';
import Contact from './pages/public/Contact';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import ForgotPassword from './pages/auth/ForgotPassword';
import ResetPassword from './pages/auth/ResetPassword';

import AdminDashboard from './pages/admin/Dashboard';
import AdminExpos from './pages/admin/Expos';
import AdminApplications from './pages/admin/Applications';
import AdminBooths from './pages/admin/Booths';
import AdminSchedule from './pages/admin/Schedule';
import AdminAttendees from './pages/admin/Attendees';
import AdminReports from './pages/admin/Reports';
import AdminFeedback from './pages/admin/Feedback';

import ExhibitorDashboard from './pages/exhibitor/Dashboard';
import ExhibitorProfilePage from './pages/exhibitor/Profile';
import ExhibitorApplications from './pages/exhibitor/Applications';
import ExhibitorBooths from './pages/exhibitor/Booths';
import ExhibitorSchedule from './pages/exhibitor/Schedule';

import AttendeeDashboard from './pages/attendee/Dashboard';
import AttendeeTickets from './pages/attendee/Tickets';
import AttendeeSessions from './pages/attendee/Sessions';

import MessagesPage from './pages/shared/MessagesPage';
import NotificationsPage from './pages/shared/NotificationsPage';
import FeedbackPage from './pages/shared/FeedbackPage';

import {
  LayoutDashboard, CalendarDays, Users, Grid3X3, CalendarClock, Ticket,
  BarChart3, MessageSquareWarning, Building2, Store, MapPin, ClipboardList,
  Bookmark, Bell, MessageCircle,
} from 'lucide-react';

const adminNav = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/expos', label: 'Expos', icon: CalendarDays },
  { to: '/admin/applications', label: 'Applications', icon: ClipboardList },
  { to: '/admin/booths', label: 'Booths', icon: Grid3X3 },
  { to: '/admin/schedule', label: 'Schedule', icon: CalendarClock },
  { to: '/admin/attendees', label: 'Attendees', icon: Users },
  { to: '/admin/reports', label: 'Reports', icon: BarChart3 },
  { to: '/admin/feedback', label: 'Feedback', icon: MessageSquareWarning },
  { to: '/admin/messages', label: 'Messages', icon: MessageCircle },
  { to: '/admin/notifications', label: 'Notifications', icon: Bell },
];

const exhibitorNav = [
  { to: '/exhibitor', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/exhibitor/profile', label: 'Company Profile', icon: Building2 },
  { to: '/exhibitor/applications', label: 'Applications', icon: ClipboardList },
  { to: '/exhibitor/booths', label: 'My Booths', icon: Store },
  { to: '/exhibitor/schedule', label: 'Schedule', icon: CalendarClock },
  { to: '/exhibitor/messages', label: 'Messages', icon: MessageCircle },
  { to: '/exhibitor/feedback', label: 'Feedback', icon: MessageSquareWarning },
  { to: '/exhibitor/notifications', label: 'Notifications', icon: Bell },
];

const attendeeNav = [
  { to: '/attendee', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/attendee/tickets', label: 'My Tickets', icon: Ticket },
  { to: '/attendee/sessions', label: 'Sessions', icon: Bookmark },
  { to: '/attendee/expos', label: 'Browse Expos', icon: MapPin },
  { to: '/attendee/messages', label: 'Messages', icon: MessageCircle },
  { to: '/attendee/feedback', label: 'Feedback', icon: MessageSquareWarning },
  { to: '/attendee/notifications', label: 'Notifications', icon: Bell },
];

const App = () => (
  <>
    <Routes>
      {/* Public */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/expos" element={<Expos />} />
        <Route path="/expos/:id" element={<ExpoDetail />} />
        <Route path="/exhibitors" element={<Exhibitors />} />
        <Route path="/exhibitors/:id" element={<ExhibitorProfile />} />
        <Route path="/contact" element={<Contact />} />
      </Route>

      {/* Auth */}
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />

      {/* Admin */}
      <Route path="/admin" element={<ProtectedRoute roles={['admin']}><DashboardLayout title="Admin Portal" nav={adminNav} basePath="/admin" /></ProtectedRoute>}>
        <Route index element={<AdminDashboard />} />
        <Route path="expos" element={<AdminExpos />} />
        <Route path="applications" element={<AdminApplications />} />
        <Route path="booths" element={<AdminBooths />} />
        <Route path="schedule" element={<AdminSchedule />} />
        <Route path="attendees" element={<AdminAttendees />} />
        <Route path="reports" element={<AdminReports />} />
        <Route path="feedback" element={<AdminFeedback />} />
        <Route path="messages" element={<MessagesPage />} />
        <Route path="notifications" element={<NotificationsPage />} />
      </Route>

      {/* Exhibitor */}
      <Route path="/exhibitor" element={<ProtectedRoute roles={['exhibitor']}><DashboardLayout title="Exhibitor Portal" nav={exhibitorNav} basePath="/exhibitor" /></ProtectedRoute>}>
        <Route index element={<ExhibitorDashboard />} />
        <Route path="profile" element={<ExhibitorProfilePage />} />
        <Route path="applications" element={<ExhibitorApplications />} />
        <Route path="booths" element={<ExhibitorBooths />} />
        <Route path="schedule" element={<ExhibitorSchedule />} />
        <Route path="messages" element={<MessagesPage />} />
        <Route path="feedback" element={<FeedbackPage title="Feedback & Support" subtitle="Share feedback, ask questions or report an issue" />} />
        <Route path="notifications" element={<NotificationsPage />} />
      </Route>

      {/* Attendee */}
      <Route path="/attendee" element={<ProtectedRoute roles={['attendee']}><DashboardLayout title="Attendee Portal" nav={attendeeNav} basePath="/attendee" /></ProtectedRoute>}>
        <Route index element={<AttendeeDashboard />} />
        <Route path="tickets" element={<AttendeeTickets />} />
        <Route path="sessions" element={<AttendeeSessions />} />
        <Route path="expos" element={<Expos />} />
        <Route path="messages" element={<MessagesPage />} />
        <Route path="feedback" element={<FeedbackPage title="Event Feedback" subtitle="Rate your experience and share feedback with the organizers" />} />
        <Route path="notifications" element={<NotificationsPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    <Toasts />
  </>
);

export default App;

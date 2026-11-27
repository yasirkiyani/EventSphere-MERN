import { Navigate, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';

const ProtectedRoute = ({ roles, children }) => {
  const { user } = useSelector((s) => s.auth);
  const location = useLocation();
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;
  if (roles && !roles.includes(user.role)) {
    const home = { admin: '/admin', exhibitor: '/exhibitor', attendee: '/attendee' }[user.role] || '/';
    return <Navigate to={home} replace />;
  }
  return children;
};

export default ProtectedRoute;

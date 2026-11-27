import { render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import authReducer from '../store/slices/authSlice';
import uiReducer from '../store/slices/uiSlice';
import ProtectedRoute from '../routes/ProtectedRoute';

const makeStore = (user = null) => configureStore({
  reducer: { auth: authReducer, ui: uiReducer },
  preloadedState: {
    auth: { user, token: user ? 't' : null, loading: false, error: null },
    ui: { toasts: [], sidebarOpen: false },
  },
});

const TestRoutes = () => (
  <Routes>
    <Route path="/login" element={<div>Login Page</div>} />
    <Route path="/attendee" element={<div>Attendee Portal</div>} />
    <Route
      path="/admin"
      element={
        <ProtectedRoute roles={['admin']}>
          <div>Admin Area</div>
        </ProtectedRoute>
      }
    />
  </Routes>
);

const renderWith = ({ user, route = '/admin' } = {}) => {
  const store = makeStore(user);
  return render(
    <Provider store={store}>
      <MemoryRouter initialEntries={[route]}>
        <TestRoutes />
      </MemoryRouter>
    </Provider>
  );
};

describe('ProtectedRoute', () => {
  it('redirects unauthenticated users to /login', () => {
    renderWith({ route: '/admin' });
    expect(screen.queryByText('Admin Area')).not.toBeInTheDocument();
    expect(screen.getByText('Login Page')).toBeInTheDocument();
  });

  it('renders children for authorized role', () => {
    renderWith({ user: { _id: '1', name: 'Admin', role: 'admin' }, route: '/admin' });
    expect(screen.getByText('Admin Area')).toBeInTheDocument();
  });

  it('redirects wrong role to their portal', () => {
    renderWith({ user: { _id: '2', name: 'Attendee', role: 'attendee' }, route: '/admin' });
    expect(screen.queryByText('Admin Area')).not.toBeInTheDocument();
    expect(screen.getByText('Attendee Portal')).toBeInTheDocument();
  });
});

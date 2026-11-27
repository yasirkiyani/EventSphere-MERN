import React, { forwardRef, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

export const Spinner = ({ className = '' }) => (
  <div className={`animate-spin rounded-full border-2 border-slate-300 border-t-brand ${className}`} />
);

export const PageLoader = () => (
  <div className="flex h-64 items-center justify-center"><Spinner className="h-10 w-10" /></div>
);

export const Skeleton = ({ className = '' }) => (
  <div className={`animate-pulse rounded-lg bg-slate-200/70 ${className}`} />
);

export const Card = ({ children, className = '' }) => (
  <div className={`card p-5 ${className}`}>{children}</div>
);

export const Badge = ({ children, color = 'slate' }) => {
  const colors = {
    slate: 'bg-slate-100 text-slate-700', green: 'bg-emerald-100 text-emerald-700',
    red: 'bg-red-100 text-red-700', amber: 'bg-amber-100 text-amber-700',
    blue: 'bg-blue-100 text-blue-700', navy: 'bg-navy-50 text-navy',
  };
  return <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${colors[color] || colors.slate}`}>{children}</span>;
};

export const EmptyState = ({ title = 'Nothing here yet', message, action }) => (
  <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white/60 py-14 text-center">
    <p className="text-lg font-semibold text-slate-700">{title}</p>
    {message && <p className="mt-1 text-sm text-slate-500">{message}</p>}
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export const Modal = ({ open, onClose, title, children, wide }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-900/50 p-4" onClick={onClose}>
      <div className={`card w-full ${wide ? 'max-w-3xl' : 'max-w-lg'} max-h-[90vh] overflow-y-auto p-6`} onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-navy">{title}</h3>
          <button onClick={onClose} className="btn-ghost rounded-lg px-2 py-1 text-xl leading-none">&times;</button>
        </div>
        {children}
      </div>
    </div>
  );
};

export const ConfirmModal = ({ open, onClose, onConfirm, title = 'Are you sure?', message = 'This action cannot be undone.', loading }) => (
  <Modal open={open} onClose={onClose} title={title}>
    <p className="text-sm text-slate-600">{message}</p>
    <div className="mt-6 flex justify-end gap-2">
      <button className="btn-outline" onClick={onClose}>Cancel</button>
      <button className="btn-danger" onClick={onConfirm} disabled={loading}>{loading ? 'Working...' : 'Confirm'}</button>
    </div>
  </Modal>
);

export const Field = ({ label, error, children }) => (
  <div className="mb-4">
    {label && <label className="label">{label}</label>}
    {children}
    {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
  </div>
);

export const PasswordInput = forwardRef(({ className = 'input', ...props }, ref) => {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input ref={ref} type={show ? 'text' : 'password'} className={`${className} pr-10`} {...props} />
      <button
        type="button"
        tabIndex={-1}
        onClick={() => setShow((s) => !s)}
        aria-label={show ? 'Hide password' : 'Show password'}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
      >
        {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
});
PasswordInput.displayName = 'PasswordInput';

export const Pagination = ({ page, pages, onChange }) => {
  if (!pages || pages <= 1) return null;
  return (
    <div className="mt-4 flex items-center justify-between text-sm text-slate-600">
      <span>Page {page} of {pages}</span>
      <div className="flex gap-2">
        <button className="btn-outline px-3 py-1" disabled={page <= 1} onClick={() => onChange(page - 1)}>Prev</button>
        <button className="btn-outline px-3 py-1" disabled={page >= pages} onClick={() => onChange(page + 1)}>Next</button>
      </div>
    </div>
  );
};

export const statusColor = (status) => ({
  published: 'green', draft: 'slate', completed: 'blue', cancelled: 'red',
  pending: 'amber', under_review: 'blue', approved: 'green', rejected: 'red', withdrawn: 'slate',
  available: 'green', reserved: 'amber', occupied: 'navy', checked_in: 'blue', registered: 'slate',
  valid: 'green', used: 'slate', scheduled: 'blue', open: 'amber', responded: 'blue', resolved: 'green',
}[status] || 'slate');

export const formatDate = (d) => (d ? new Date(d).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : '—');
export const formatDateTime = (d) => (d ? new Date(d).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—');

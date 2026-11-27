import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { removeToast } from '../store/slices/uiSlice';

const Toasts = () => {
  const { toasts } = useSelector((s) => s.ui);
  const dispatch = useDispatch();
  useEffect(() => {
    toasts.forEach((t) => setTimeout(() => dispatch(removeToast(t.id)), 4000));
  }, [toasts, dispatch]);
  return (
    <div className="fixed bottom-4 right-4 z-[100] flex w-80 flex-col gap-2">
      {toasts.map((t) => (
        <div key={t.id} className={`rounded-lg px-4 py-3 text-sm text-white shadow-lg ${t.type === 'error' ? 'bg-red-600' : t.type === 'info' ? 'bg-navy' : 'bg-emerald-600'}`}>
          {t.message}
        </div>
      ))}
    </div>
  );
};

export default Toasts;

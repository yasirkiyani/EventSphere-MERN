import { useEffect, useRef, useState } from 'react';
import api from '../../services/api';
import { Card, EmptyState, PageLoader } from '../../components/ui';
import { Send } from 'lucide-react';
import { useDispatch } from 'react-redux';
import { toast } from '../../store/slices/uiSlice';

const MessagesPage = () => {
  const [threads, setThreads] = useState(null);
  const [active, setActive] = useState(null); // userId
  const [messages, setMessages] = useState([]);
  const [body, setBody] = useState('');
  const bottomRef = useRef(null);
  const dispatch = useDispatch();

  const loadThreads = () => api.get('/messages/threads').then((r) => setThreads(r.data.data)).catch(() => setThreads([]));
  useEffect(() => { loadThreads(); }, []);

  useEffect(() => {
    if (!active) return;
    const load = () => api.get(`/messages/conversations/${active}`).then((r) => setMessages(r.data.data.items)).catch(() => {});
    load();
    const t = setInterval(load, 5000); // simple polling fallback alongside sockets
    return () => clearInterval(t);
  }, [active]);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  const send = async (e) => {
    e.preventDefault();
    if (!body.trim() || !active) return;
    try {
      await api.post('/messages', { recipientId: active, body });
      setBody('');
      const r = await api.get(`/messages/conversations/${active}`);
      setMessages(r.data.data.items);
    } catch (err) {
      dispatch(toast({ type: 'error', message: err.response?.data?.message || 'Failed to send' }));
    }
  };

  if (threads === null) return <PageLoader />;

  return (
    <div className="grid gap-4 lg:grid-cols-3" style={{ minHeight: '60vh' }}>
      <Card className="p-0 lg:col-span-1">
        <div className="border-b border-slate-100 p-4 font-semibold text-navy">Conversations</div>
        <div className="max-h-[60vh] overflow-y-auto">
          {threads.length === 0 && <EmptyState title="No messages" message="Start a conversation from an exhibitor profile or booth neighbors." />}
          {threads.map((t) => (
            <button key={t._id} onClick={() => setActive(t._id)}
              className={`flex w-full items-center gap-3 border-b border-slate-50 px-4 py-3 text-left hover:bg-slate-50 ${active === t._id ? 'bg-brand/5' : ''}`}>
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-navy text-sm font-bold text-white">
                {(t.user?.name || '?')[0].toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex justify-between text-sm">
                  <span className="truncate font-medium text-navy">{t.user?.name || 'Unknown'}</span>
                  {t.unread > 0 && <span className="rounded-full bg-red-500 px-1.5 text-xs text-white">{t.unread}</span>}
                </div>
                <div className="truncate text-xs text-slate-500">{t.lastMessage}</div>
              </div>
            </button>
          ))}
        </div>
      </Card>
      <Card className="flex flex-col p-0 lg:col-span-2">
        {!active ? (
          <EmptyState title="Select a conversation" message="Choose a thread on the left to start messaging." />
        ) : (
          <>
            <div className="max-h-[55vh] flex-1 space-y-3 overflow-y-auto p-4">
              {messages.map((m, i) => {
                const senderId = typeof m.sender === 'object' ? m.sender._id : m.sender;
                const myId = JSON.parse(localStorage.getItem('user') || '{}')._id;
                const mine = String(senderId) === String(myId);
                return (
                  <div key={i} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[75%] rounded-2xl px-4 py-2 text-sm ${mine ? 'bg-brand text-white' : 'bg-slate-100 text-slate-800'}`}>
                      {m.body}
                      <div className={`mt-1 text-[10px] ${mine ? 'text-white/70' : 'text-slate-400'}`}>{new Date(m.createdAt).toLocaleTimeString()}</div>
                    </div>
                  </div>
                );
              })}
              <div ref={bottomRef} />
            </div>
            <form onSubmit={send} className="flex gap-2 border-t border-slate-100 p-3">
              <input className="input flex-1" value={body} onChange={(e) => setBody(e.target.value)} placeholder="Type a message..." />
              <button className="btn-primary" type="submit"><Send className="h-4 w-4" /></button>
            </form>
          </>
        )}
      </Card>
    </div>
  );
};

export default MessagesPage;

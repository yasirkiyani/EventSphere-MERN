import { useEffect, useState } from 'react';
import QRCode from 'react-qr-code';
import api from '../../services/api';
import { Badge, Card, EmptyState, Modal, PageLoader, formatDate, statusColor } from '../../components/ui';

const AttendeeTickets = () => {
  const [regs, setRegs] = useState(null);
  const [ticket, setTicket] = useState(null); // { registration, ticket }

  useEffect(() => {
    api.get('/registrations/me?limit=50').then((r) => setRegs(r.data.data.items)).catch(() => setRegs([]));
  }, []);

  const viewTicket = async (regId) => {
    try {
      const r = await api.get(`/registrations/${regId}/ticket`);
      setTicket(r.data.data);
    } catch (err) {
      setTicket({ error: err.response?.data?.message || 'Could not load ticket' });
    }
  };

  if (!regs) return <PageLoader />;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-navy">My Tickets</h1>
        <p className="text-sm text-slate-500">Digital tickets with QR codes for check-in</p>
      </div>
      {regs.length === 0 ? (
        <EmptyState title="No tickets yet" message="Register for an expo to receive your digital ticket." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {regs.map((r) => (
            <Card key={r._id} className="flex items-center justify-between">
              <div>
                <div className="font-semibold text-navy">{r.expo?.title}</div>
                <div className="mt-1 text-sm text-slate-500">{formatDate(r.expo?.startDate)} · {r.expo?.venue}</div>
                <div className="mt-2 flex gap-2"><Badge color="blue">{r.ticketType}</Badge><Badge color={statusColor(r.status)}>{r.status.replace('_', ' ')}</Badge></div>
              </div>
              <button className="btn-primary" onClick={() => viewTicket(r._id)}>View Ticket</button>
            </Card>
          ))}
        </div>
      )}

      <Modal open={!!ticket} onClose={() => setTicket(null)} title="Digital Ticket">
        {ticket?.error && <p className="py-6 text-center text-sm text-red-600">{ticket.error}</p>}
        {ticket && !ticket.error && (
          <div className="text-center">
            <div className="rounded-xl border-2 border-dashed border-navy/30 bg-slate-50 p-6">
              <QRCode value={ticket.ticket.qrCode} size={180} className="mx-auto" />
            </div>
            <div className="mt-4">
              <div className="text-lg font-bold text-navy">{ticket.registration.expo.title}</div>
              <div className="text-sm text-slate-500">{formatDate(ticket.registration.expo.startDate)} · {ticket.registration.expo.venue}</div>
            </div>
            <div className="mx-auto mt-4 w-fit rounded-lg bg-navy px-4 py-2 font-mono text-sm tracking-widest text-white">
              {ticket.ticket.ticketNumber}
            </div>
            <p className="mt-3 text-xs text-slate-400">Present this QR code at the entrance for check-in.</p>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default AttendeeTickets;

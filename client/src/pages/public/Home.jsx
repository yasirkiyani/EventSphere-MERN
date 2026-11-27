import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CalendarDays, MapPin, ShieldCheck, Sparkles, Users, Zap } from 'lucide-react';
import api from '../../services/api';
import { Card, formatDate, PageLoader } from '../../components/ui';
import { fileUrl } from '../../utils/fileUrl';

const categories = ['Technology', 'Healthcare', 'Education', 'Manufacturing', 'Finance', 'Retail', 'Automotive', 'Other'];

const Home = () => {
  const [expos, setExpos] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/expos?status=published&limit=6').then((r) => setExpos(r.data.data.items)).catch(() => {}).finally(() => setLoading(false));
  }, []);

  return (
    <div>
      {/* Hero */}
      <section className="bg-gradient-to-br from-navy via-navy-800 to-navy-900 text-white">
        <div className="mx-auto max-w-7xl px-4 py-24 text-center">
          <div className="mx-auto mb-6 inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 text-sm">
            <Sparkles className="h-4 w-4 text-brand" /> The modern expo management platform
          </div>
          <h1 className="mx-auto max-w-3xl text-4xl font-bold leading-tight md:text-6xl">
            Run world-class expos, end to end.
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-slate-300">
            EventSphere connects organizers, exhibitors and attendees — with digital tickets, interactive floor plans, real-time notifications and powerful analytics.
          </p>
          <div className="mt-10 flex flex-wrap justify-center gap-4">
            <Link to="/expos" className="btn bg-brand px-6 py-3 text-base text-white hover:bg-brand-600">Browse Expos <ArrowRight className="h-4 w-4" /></Link>
            <Link to="/register?role=exhibitor" className="btn border border-white/30 px-6 py-3 text-base text-white hover:bg-white/10">Become an Exhibitor</Link>
            <Link to="/register?role=attendee" className="btn bg-white/10 px-6 py-3 text-base text-white hover:bg-white/20">Register as Attendee</Link>
          </div>
        </div>
      </section>

      {/* Upcoming expos */}
      <section className="mx-auto max-w-7xl px-4 py-16">
        <div className="mb-8 flex items-end justify-between">
          <div>
            <h2 className="text-2xl font-bold text-navy">Upcoming Expos</h2>
            <p className="text-slate-500">Discover events happening near you</p>
          </div>
          <Link to="/expos" className="text-sm font-medium text-brand hover:underline">View all</Link>
        </div>
        {loading ? <PageLoader /> : expos.length === 0 ? (
          <Card><p className="py-10 text-center text-slate-500">No upcoming expos published yet.</p></Card>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {expos.map((e) => (
              <Link key={e._id} to={`/expos/${e._id}`} className="group">
                <Card className="h-full overflow-hidden transition group-hover:shadow-lg">
                  <div className="h-40 bg-gradient-to-br from-brand to-navy relative">
                    {e.banner && <img src={fileUrl(e.banner)} alt="" className="h-full w-full object-cover" />}
                    <span className="absolute left-3 top-3 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-navy">{e.category}</span>
                  </div>
                  <div className="p-5">
                    <h3 className="font-semibold text-navy group-hover:text-brand">{e.title}</h3>
                    <p className="mt-2 line-clamp-2 text-sm text-slate-500">{e.description}</p>
                    <div className="mt-4 flex items-center gap-4 text-xs text-slate-500">
                      <span className="flex items-center gap-1"><CalendarDays className="h-3.5 w-3.5" /> {formatDate(e.startDate)}</span>
                      {e.location && <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {e.location}</span>}
                    </div>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Categories */}
      <section className="bg-white py-16">
        <div className="mx-auto max-w-7xl px-4">
          <h2 className="mb-8 text-center text-2xl font-bold text-navy">Expo Categories</h2>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {categories.map((c) => (
              <Link key={c} to={`/expos?category=${c}`} className="card p-5 text-center font-medium text-navy transition hover:border-brand hover:text-brand">
                {c}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Why choose */}
      <section className="mx-auto max-w-7xl px-4 py-16">
        <h2 className="mb-10 text-center text-2xl font-bold text-navy">Why EventSphere?</h2>
        <div className="grid gap-6 md:grid-cols-3">
          {[
            { icon: Zap, title: 'Real-time everything', text: 'Live notifications, messaging and booth updates powered by Socket.IO.' },
            { icon: Users, title: 'Three connected portals', text: 'Dedicated dashboards for organizers, exhibitors and attendees.' },
            { icon: ShieldCheck, title: 'Secure by design', text: 'JWT auth, bcrypt hashing, RBAC, rate limiting and validated uploads.' },
          ].map(({ icon: Icon, title, text }) => (
            <Card key={title} className="text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-brand/10 text-brand"><Icon className="h-6 w-6" /></div>
              <h3 className="font-semibold text-navy">{title}</h3>
              <p className="mt-2 text-sm text-slate-500">{text}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="bg-navy py-16 text-center text-white">
        <div className="mx-auto max-w-3xl px-4">
          <h2 className="text-3xl font-bold">Ready to exhibit or attend?</h2>
          <p className="mt-3 text-slate-300">Create a free account and get started in minutes.</p>
          <div className="mt-8 flex justify-center gap-4">
            <Link to="/register?role=exhibitor" className="btn bg-brand px-6 py-3 hover:bg-brand-600">Exhibitor Sign Up</Link>
            <Link to="/register?role=attendee" className="btn border border-white/30 px-6 py-3 hover:bg-white/10">Attendee Sign Up</Link>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;

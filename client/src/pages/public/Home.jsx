import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, BellRing, Car, CalendarDays, Cpu, Factory, GraduationCap,
  HeartPulse, Landmark, LayoutDashboard, MapPin, QrCode, ShieldCheck,
  ShoppingBag, Sparkles, Ticket, Users,
} from 'lucide-react';
import api from '../../services/api';
import { Card, formatDate, PageLoader } from '../../components/ui';
import { fileUrl } from '../../utils/fileUrl';
import { expoTheme } from '../../utils/expoTheme';

const categoryIcons = {
  Technology: Cpu,
  Healthcare: HeartPulse,
  Education: GraduationCap,
  Manufacturing: Factory,
  Finance: Landmark,
  Retail: ShoppingBag,
  Automotive: Car,
  Other: Sparkles,
};

const features = [
  {
    icon: BellRing,
    gradient: 'from-sky-500 to-blue-600',
    title: 'Stay in the loop',
    text: 'Instant alerts for your ticket, messages and schedule changes — no refreshing needed.',
  },
  {
    icon: LayoutDashboard,
    gradient: 'from-emerald-500 to-teal-600',
    title: 'One home for everyone',
    text: 'Organizers, exhibitors and attendees each get a simple dashboard made just for them.',
  },
  {
    icon: ShieldCheck,
    gradient: 'from-rose-500 to-pink-600',
    title: 'Safe & private',
    text: 'Your data is encrypted and protected, so you can relax and enjoy the event.',
  },
];

const Home = () => {
  const [expos, setExpos] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/expos?status=published&limit=6').then((r) => setExpos(r.data.data.items)).catch(() => {}).finally(() => setLoading(false));
  }, []);

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-navy via-navy-800 to-navy-900 text-white">
        <div className="pointer-events-none absolute -left-24 -top-24 h-96 w-96 rounded-full bg-brand/30 blur-3xl animate-blob" />
        <div className="pointer-events-none absolute -bottom-32 -right-24 h-[28rem] w-[28rem] rounded-full bg-fuchsia-500/20 blur-3xl animate-blob-alt" />
        <div className="pointer-events-none absolute left-1/3 top-10 h-40 w-40 rounded-full bg-cyan-400/20 blur-2xl animate-blob-alt" />

        {/* Floating 3D icon chips */}
        <div className="pointer-events-none absolute left-[8%] top-24 hidden lg:block">
          <div className="icon-tile h-16 w-16 animate-float bg-gradient-to-br from-violet-500 to-purple-700"><Ticket className="h-7 w-7" /></div>
        </div>
        <div className="pointer-events-none absolute right-[10%] top-32 hidden lg:block">
          <div className="icon-tile h-14 w-14 animate-float-delay bg-gradient-to-br from-sky-400 to-blue-600"><QrCode className="h-6 w-6" /></div>
        </div>
        <div className="pointer-events-none absolute bottom-24 left-[14%] hidden lg:block">
          <div className="icon-tile h-14 w-14 animate-float-slow bg-gradient-to-br from-amber-400 to-orange-600"><Users className="h-6 w-6" /></div>
        </div>
        <div className="pointer-events-none absolute bottom-32 right-[16%] hidden lg:block">
          <div className="icon-tile h-16 w-16 animate-float bg-gradient-to-br from-emerald-400 to-teal-600"><MapPin className="h-7 w-7" /></div>
        </div>

        <div className="relative mx-auto max-w-7xl px-4 py-24 text-center">
          <div className="mx-auto mb-6 inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 text-sm backdrop-blur">
            <Sparkles className="h-4 w-4 text-amber-300" /> The fun way to run expos
          </div>
          <h1 className="mx-auto max-w-3xl text-4xl font-bold leading-tight md:text-6xl">
            Expos that feel like <span className="text-gradient">a celebration</span>, not a chore.
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-slate-300">
            Discover events, grab digital tickets with QR codes, explore exhibitor booths and never miss a session — all in one place.
          </p>
          <div className="mt-10 flex flex-wrap justify-center gap-4">
            <Link to="/expos" className="btn bg-brand px-6 py-3 text-base text-white shadow-lg shadow-brand/30 hover:bg-brand-600">Browse Expos <ArrowRight className="h-4 w-4" /></Link>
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
            <p className="text-slate-500">Something exciting is always happening</p>
          </div>
          <Link to="/expos" className="text-sm font-medium text-brand hover:underline">View all</Link>
        </div>
        {loading ? <PageLoader /> : expos.length === 0 ? (
          <Card><p className="py-10 text-center text-slate-500">No upcoming expos published yet — check back soon!</p></Card>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {expos.map((e) => {
              const theme = expoTheme(e.category);
              return (
                <Link key={e._id} to={`/expos/${e._id}`} className="group">
                  <Card className="h-full overflow-hidden transition duration-300 group-hover:-translate-y-1 group-hover:shadow-xl">
                    <div className={`relative h-44 bg-gradient-to-br ${theme.gradient}`}>
                      {e.banner && <img src={fileUrl(e.banner)} alt="" className="h-full w-full object-cover" />}
                      <span className="absolute left-3 top-3 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-navy">{e.category}</span>
                      <span className="absolute bottom-3 right-3 rounded-full bg-black/30 px-3 py-1 text-xs font-medium text-white backdrop-blur">{formatDate(e.startDate)}</span>
                    </div>
                    <div className="p-5">
                      <h3 className="font-semibold text-navy transition group-hover:text-brand">{e.title}</h3>
                      <p className="mt-2 line-clamp-2 text-sm text-slate-500">{e.description}</p>
                      <div className="mt-4 flex items-center gap-4 text-xs text-slate-500">
                        <span className="flex items-center gap-1"><CalendarDays className="h-3.5 w-3.5" /> {formatDate(e.startDate)}</span>
                        {e.location && <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {e.location}</span>}
                      </div>
                    </div>
                  </Card>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* Categories */}
      <section className="bg-white py-16">
        <div className="mx-auto max-w-7xl px-4">
          <h2 className="mb-8 text-center text-2xl font-bold text-navy">Pick your vibe</h2>
          <p className="mb-8 text-center text-slate-500">Every expo has its own color — find yours</p>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {Object.entries(categoryIcons).map(([name, Icon]) => {
              const theme = expoTheme(name);
              return (
                <Link
                  key={name}
                  to={`/expos?category=${name}`}
                  className={`card group flex flex-col items-center gap-3 p-5 text-center transition duration-300 hover:-translate-y-1 hover:shadow-lg ${theme.soft}`}
                >
                  <span className={`icon-tile h-12 w-12 bg-gradient-to-br ${theme.gradient} transition duration-300 group-hover:scale-110 group-hover:rotate-6`}>
                    <Icon className="h-6 w-6 icon-wiggle" />
                  </span>
                  <span className="font-semibold text-navy">{name}</span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Why choose — plain-language cards */}
      <section className="mx-auto max-w-7xl px-4 py-16">
        <h2 className="mb-10 text-center text-2xl font-bold text-navy">Why people love EventSphere</h2>
        <div className="grid gap-6 md:grid-cols-3">
          {features.map(({ icon: Icon, gradient, title, text }) => (
            <Card key={title} className="group text-center transition duration-300 hover:-translate-y-1 hover:shadow-xl">
              <div className={`icon-tile mx-auto mb-4 h-14 w-14 bg-gradient-to-br ${gradient} transition duration-300 group-hover:scale-110 group-hover:-rotate-6`}>
                <Icon className="h-7 w-7 icon-wiggle" />
              </div>
              <h3 className="font-semibold text-navy">{title}</h3>
              <p className="mt-2 text-sm text-slate-500">{text}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="relative overflow-hidden bg-gradient-to-r from-brand via-indigo-600 to-fuchsia-600 py-16 text-center text-white">
        <div className="pointer-events-none absolute -left-20 -top-20 h-64 w-64 rounded-full bg-white/10 blur-3xl animate-blob" />
        <div className="pointer-events-none absolute -bottom-20 -right-20 h-64 w-64 rounded-full bg-white/10 blur-3xl animate-blob-alt" />
        <div className="relative mx-auto max-w-3xl px-4">
          <h2 className="text-3xl font-bold">Ready to exhibit or attend?</h2>
          <p className="mt-3 text-white/80">Create a free account and get started in minutes.</p>
          <div className="mt-8 flex justify-center gap-4">
            <Link to="/register?role=exhibitor" className="btn bg-white px-6 py-3 text-brand shadow-lg hover:bg-slate-100">Exhibitor Sign Up</Link>
            <Link to="/register?role=attendee" className="btn border border-white/40 px-6 py-3 text-white hover:bg-white/10">Attendee Sign Up</Link>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;

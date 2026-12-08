import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api from '../../services/api';
import { Badge, Card, EmptyState, Field, formatDate, PageLoader, Pagination, statusColor } from '../../components/ui';
import { Search } from 'lucide-react';
import { fileUrl } from '../../utils/fileUrl';
import { expoTheme } from '../../utils/expoTheme';

const Expos = () => {
  const [params, setParams] = useSearchParams();
  const [data, setData] = useState({ items: [], pages: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(params.get('search') || '');
  const page = parseInt(params.get('page') || '1', 10);

  const fetchExpos = () => {
    setLoading(true);
    const q = new URLSearchParams(params); q.set('page', page);
    api.get(`/expos?${q}`).then((r) => setData(r.data.data)).catch(() => {}).finally(() => setLoading(false));
  };
  useEffect(fetchExpos, [params]); // eslint-disable-line

  const applyFilter = (key, value) => {
    const q = new URLSearchParams(params);
    if (value) q.set(key, value); else q.delete(key);
    q.set('page', '1');
    setParams(q);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <h1 className="text-3xl font-bold text-navy">Browse Expos</h1>
      <div className="mt-6 grid gap-4 md:grid-cols-4">
        <form onSubmit={(e) => { e.preventDefault(); applyFilter('search', search); }} className="md:col-span-2">
          <Field label="Search">
            <div className="relative">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input className="input pl-9" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by title, venue, location..." />
            </div>
          </Field>
        </form>
        <Field label="Category">
          <select className="input" value={params.get('category') || ''} onChange={(e) => applyFilter('category', e.target.value)}>
            <option value="">All categories</option>
            {['Technology', 'Healthcare', 'Education', 'Manufacturing', 'Finance', 'Retail', 'Automotive', 'Other'].map((c) => <option key={c}>{c}</option>)}
          </select>
        </Field>
        <Field label="Status">
          <select className="input" value={params.get('status') || ''} onChange={(e) => applyFilter('status', e.target.value)}>
            <option value="">All statuses</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </Field>
      </div>

      {loading ? <PageLoader /> : data.items.length === 0 ? (
        <EmptyState title="No expos found" message="Try adjusting your filters." />
      ) : (
        <>
          <div className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {data.items.map((e) => (
              <Link key={e._id} to={`/expos/${e._id}`} className="group">
                <Card className="h-full overflow-hidden transition duration-300 group-hover:-translate-y-1 group-hover:shadow-xl">
                  <div className={`relative h-44 bg-gradient-to-br ${expoTheme(e.category).gradient}`}>
                    {e.banner && <img src={fileUrl(e.banner)} alt="" className="h-full w-full object-cover" />}
                    <Badge color={statusColor(e.status)} className="absolute right-3 top-3">{e.status}</Badge>
                  </div>
                  <div className="p-5">
                    <h3 className="font-semibold text-navy group-hover:text-brand">{e.title}</h3>
                    <p className="mt-1 line-clamp-2 text-sm text-slate-500">{e.description}</p>
                    <div className="mt-4 flex flex-wrap gap-3 text-xs text-slate-500">
                      <span>{formatDate(e.startDate)} – {formatDate(e.endDate)}</span>
                      <span>{e.location || e.venue}</span>
                      <Badge color="blue">{e.category}</Badge>
                    </div>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
          <Pagination page={data.page} pages={data.pages} onChange={(p) => { const q = new URLSearchParams(params); q.set('page', p); setParams(q); }} />
        </>
      )}
    </div>
  );
};

export default Expos;

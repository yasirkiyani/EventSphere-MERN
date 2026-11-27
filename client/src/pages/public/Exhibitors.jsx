import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api from '../../services/api';
import { Badge, Card, EmptyState, Field, PageLoader, Pagination } from '../../components/ui';
import { Search } from 'lucide-react';
import { fileUrl } from '../../utils/fileUrl';

const Exhibitors = () => {
  const [params, setParams] = useSearchParams();
  const [data, setData] = useState({ items: [], pages: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const page = parseInt(params.get('page') || '1', 10);

  useEffect(() => {
    setLoading(true);
    const q = new URLSearchParams(params); q.set('page', page);
    api.get(`/exhibitors/profiles?${q}`).then((r) => setData(r.data.data)).catch(() => {}).finally(() => setLoading(false));
  }, [params]); // eslint-disable-line

  const apply = (key, value) => {
    const q = new URLSearchParams(params);
    if (value) q.set(key, value); else q.delete(key);
    q.set('page', '1'); setParams(q);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <h1 className="text-3xl font-bold text-navy">Exhibitor Directory</h1>
      <div className="mt-6 grid gap-4 md:grid-cols-3">
        <Field label="Search">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input className="input pl-9" value={search} onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && apply('search', search)} placeholder="Company or product..." />
          </div>
        </Field>
        <Field label="Category">
          <select className="input" value={params.get('category') || ''} onChange={(e) => apply('category', e.target.value)}>
            <option value="">All categories</option>
            {['Technology', 'Healthcare', 'Education', 'Manufacturing', 'Finance', 'Retail', 'Automotive', 'Other'].map((c) => <option key={c}>{c}</option>)}
          </select>
        </Field>
        <div className="flex items-end"><button className="btn-primary" onClick={() => apply('search', search)}>Search</button></div>
      </div>

      {loading ? <PageLoader /> : data.items.length === 0 ? (
        <EmptyState title="No exhibitors found" />
      ) : (
        <>
          <div className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {data.items.map((p) => (
              <Link key={p._id} to={`/exhibitors/${p._id}`} className="group">
                <Card className="h-full transition group-hover:shadow-lg">
                  <div className="flex items-center gap-4">
                    {p.logo ? <img src={fileUrl(p.logo)} alt="" className="h-14 w-14 rounded-xl object-cover" />
                      : <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-brand/10 text-xl font-bold text-brand">{p.companyName[0]}</div>}
                    <div>
                      <h3 className="font-semibold text-navy group-hover:text-brand">{p.companyName}</h3>
                      <p className="text-sm text-slate-500">{p.user?.name}</p>
                    </div>
                  </div>
                  <p className="mt-3 line-clamp-2 text-sm text-slate-600">{p.description}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Badge color="blue">{p.category}</Badge>
                    {p.products?.slice(0, 2).map((prod) => <Badge key={prod.name}>{prod.name}</Badge>)}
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

export default Exhibitors;

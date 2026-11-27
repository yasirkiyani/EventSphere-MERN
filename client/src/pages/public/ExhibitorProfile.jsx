import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import api from '../../services/api';
import { Badge, Card, PageLoader } from '../../components/ui';
import { Mail, MapPin, Phone, Globe } from 'lucide-react';
import { fileUrl } from '../../utils/fileUrl';

const ExhibitorProfile = () => {
  const { id } = useParams();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get(`/exhibitors/profiles/${id}`).then((r) => setProfile(r.data.data)).catch(() => {}).finally(() => setLoading(false));
  }, [id]);

  if (loading) return <PageLoader />;
  if (!profile) return <div className="p-10 text-center text-slate-500">Exhibitor not found.</div>;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <Card className="flex flex-col gap-6 md:flex-row md:items-center">
        {profile.logo ? <img src={fileUrl(profile.logo)} alt="" className="h-24 w-24 rounded-2xl object-cover" />
          : <div className="flex h-24 w-24 items-center justify-center rounded-2xl bg-brand/10 text-3xl font-bold text-brand">{profile.companyName[0]}</div>}
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-navy">{profile.companyName}</h1>
            <Badge color={profile.isVerified ? 'green' : 'slate'}>{profile.isVerified ? 'Verified' : 'Unverified'}</Badge>
            <Badge color="blue">{profile.category}</Badge>
          </div>
          <p className="mt-1 text-sm text-slate-500">Contact: {profile.user?.name}</p>
          <div className="mt-3 flex flex-wrap gap-4 text-sm text-slate-600">
            {profile.website && <a href={profile.website} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-brand hover:underline"><Globe className="h-4 w-4" /> Website</a>}
            {profile.email && <span className="flex items-center gap-1"><Mail className="h-4 w-4" /> {profile.email}</span>}
            {profile.phone && <span className="flex items-center gap-1"><Phone className="h-4 w-4" /> {profile.phone}</span>}
            {profile.address && <span className="flex items-center gap-1"><MapPin className="h-4 w-4" /> {profile.address}</span>}
          </div>
        </div>
      </Card>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <Card>
          <h2 className="font-semibold text-navy">About</h2>
          <p className="mt-2 whitespace-pre-line text-sm text-slate-600">{profile.description || 'No description provided.'}</p>
        </Card>
        <Card>
          <h2 className="font-semibold text-navy">Products & Services</h2>
          {profile.products?.length ? (
            <ul className="mt-3 space-y-3">
              {profile.products.map((p, i) => (
                <li key={i} className="rounded-lg border border-slate-100 p-3">
                  <div className="font-medium text-navy">{p.name}</div>
                  <div className="text-sm text-slate-500">{p.description}</div>
                </li>
              ))}
            </ul>
          ) : <p className="mt-2 text-sm text-slate-500">No products listed.</p>}
        </Card>
      </div>
    </div>
  );
};

export default ExhibitorProfile;

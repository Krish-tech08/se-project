import { Link, useSearchParams } from 'react-router';
import { useApi } from '../lib/api';
import { rupees, SPECIALIZATIONS } from '../lib/format';
import { Avatar, Empty, ErrorBox, Field, Loading, PageTitle } from '../components/ui';

export default function Doctors() {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const department = params.get('department') ?? '';
  const { data, error, reload } = useApi(`/doctors${department ? `?specialization=${encodeURIComponent(department)}` : ''}`);

  const set = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value); else next.delete(key);
    setParams(next, { replace: true });
  };
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const list = data?.filter((d) => {
    const text = `${d.name} ${d.specialization} ${d.qualification} ${d.bio}`.toLowerCase();
    return words.every((w) => text.includes(w));
  });

  return (
    <div className="wrap py-10">
      <PageTitle title="Find a doctor" />
      <form role="search" className="panel mb-6 grid gap-4 p-4 sm:grid-cols-[2fr_1fr]" onSubmit={(e) => e.preventDefault()}>
        <Field label="Name or symptom" type="search" placeholder="For example, Rao or migraine" value={q} onChange={(e) => set('q', e.target.value)} />
        <Field label="Department" as="select" value={department} onChange={(e) => set('department', e.target.value)}>
          <option value="">All departments</option>
          {SPECIALIZATIONS.map((s) => <option key={s}>{s}</option>)}
        </Field>
      </form>
      {error ? <ErrorBox retry={reload}>{error}</ErrorBox> : !list ? <Loading /> : (
        <>
          <p role="status" className="mb-3 text-muted">{list.length} {list.length === 1 ? 'doctor' : 'doctors'}</p>
          {list.length === 0 && (
            <Empty title="No doctors match">
              Try a different name, or <button className="link" onClick={() => setParams({})}>show all doctors</button>.
            </Empty>
          )}
          <ul className="grid gap-4 md:grid-cols-2">
            {list.map((d) => (
              <li key={d.id} className="panel flex flex-col p-5">
                <div className="flex gap-4">
                  <Avatar name={d.name} />
                  <div className="min-w-0">
                    <h2 className="text-xl">{d.name}</h2>
                    <p className="font-semibold text-brand">{d.specialization}</p>
                    <p className="text-sm text-muted">{d.qualification}, {d.experience} years' experience</p>
                  </div>
                </div>
                <p className="mt-3 line-clamp-2 flex-1 text-muted">{d.bio}</p>
                <div className="mt-4 flex items-center justify-between border-t border-line pt-4">
                  <p><span className="text-xl font-bold">{rupees(d.fee)}</span> <span className="text-sm text-muted">per visit</span></p>
                  <Link to={`/doctors/${d.id}`} className="btn btn-main" aria-label={`See times for ${d.name}`}>See times</Link>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";

type Lead = { id: string; name: string; mobile: string; city: string; serviceId: number; description: string; createdAt: string; pendingReason: string | null };
type Provider = { id: number; name: string; services: number[]; quota: number; remaining: number; total: number; leads: Lead[] };
type Data = { providers: Provider[]; pending: Lead[]; pages: number };

export default function Dashboard() {
  const [q, setQ] = useState("");
  const [service, setService] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await fetch(`/api/dashboard?${new URLSearchParams({ q, service, page: String(page) })}`);
        if (!res.ok) throw new Error();
        const json = await res.json();
        if (active) { setData(json); setError(""); }
      } catch {
        if (active) setError("Could not load the latest data. Retrying...");
      }
    }
    load();
    const timer = setInterval(load, 3000);
    return () => { active = false; clearInterval(timer); };
  }, [q, service, page]);

  return (
    <main className="mx-auto max-w-6xl px-6 py-8">
      <h1 className="text-2xl font-bold">Provider dashboard</h1>
      <p className="muted mb-5">Updates every 3 seconds.</p>
      <div className="mb-5 flex flex-wrap gap-3">
        <input placeholder="Search name, mobile or city" aria-label="Search leads" value={q}
          onChange={(e) => { setQ(e.target.value); setPage(1); }} />
        {["", "1", "2", "3"].map((s) => (
          <button key={s} className={service === s ? "primary" : ""} aria-pressed={service === s}
            onClick={() => { setService(s); setPage(1); }}>{s ? `Service ${s}` : "All"}</button>
        ))}
      </div>
      {error && <p role="alert">{error}</p>}
      {!data ? <p>Loading...</p> : (
        <>
          <div className="mb-5 grid grid-cols-3 gap-3">
            <div className="stat"><b>{data.providers.reduce((sum, p) => sum + p.total, 0)}</b>Assignments</div>
            <div className="stat"><b>{data.providers.filter((p) => p.remaining <= 0).length}</b>Providers full</div>
            <div className="stat"><b>{data.pending.length}</b>Pending leads</div>
          </div>
          {data.pending.length > 0 && (
            <section className="pending mb-5 p-4">
              <h2 className="font-semibold">Waiting for allocation</h2>
              {data.pending.map((l) => (
                <p key={l.id}>{l.name}, Service {l.serviceId}: {l.pendingReason ?? "Not allocated yet"}</p>
              ))}
            </section>
          )}
          <div className="grid gap-4 md:grid-cols-2">
            {data.providers.map((p) => (
              <section key={p.id} className="p-4">
                <div className="flex justify-between">
                  <h2 className="font-semibold">{p.name}</h2>
                  <span className="muted text-sm">Services {p.services.join(" and ")}</span>
                </div>
                <div className="bar my-2"><div className={p.remaining <= 0 ? "full" : ""}
                  style={{ width: `${((p.quota - p.remaining) / p.quota) * 100}%` }} /></div>
                <p className="text-sm">Quota {p.quota}, remaining {p.remaining}, total received {p.total}</p>
                {p.leads.length === 0 && <p className="muted mt-2 text-sm">No leads match yet.</p>}
                {p.leads.map((l) => (
                  <details key={l.id} className="mt-2 border-t border-gray-300 pt-2 text-sm">
                    <summary>{l.name}, {l.city}, Service {l.serviceId}</summary>
                    <p>Mobile: {l.mobile}</p>
                    <p>Received: {new Date(l.createdAt).toLocaleString()}</p>
                    <p>{l.description}</p>
                  </details>
                ))}
              </section>
            ))}
          </div>
          <div className="mt-5 flex items-center gap-3">
            <button disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
            <span>Page {page} of {data.pages}</span>
            <button disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next</button>
          </div>
        </>
      )}
    </main>
  );
}

"use client";

import { useEffect, useState } from "react";

type Lead = { id: string; name: string; mobile: string; city: string; serviceId: number; description: string; createdAt: string; pendingReason: string | null };
type Provider = { id: number; name: string; services: number[]; quota: number; remaining: number; total: number; leads: Lead[] };
type Data = { providers: Provider[]; pending: Lead[]; pages: number };

const box = "rounded-md border border-gray-400 bg-transparent px-3 py-2";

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
    const timer = setInterval(load, 3000); // polling: ask again every 3 seconds
    return () => { active = false; clearInterval(timer); };
  }, [q, service, page]);

  return (
    <main className="mx-auto max-w-6xl p-6">
      <h1 className="mb-4 text-2xl font-semibold">Provider dashboard</h1>
      <div className="mb-4 flex flex-wrap gap-3">
        <input className={box} placeholder="Search name, mobile or city" value={q}
          onChange={(e) => { setQ(e.target.value); setPage(1); }} />
        <select className={box} value={service}
          onChange={(e) => { setService(e.target.value); setPage(1); }}>
          <option value="">All services</option>
          <option value="1">Service 1</option>
          <option value="2">Service 2</option>
          <option value="3">Service 3</option>
        </select>
      </div>
      {error && <p role="alert">{error}</p>}
      {!data ? <p>Loading...</p> : (
        <>
          {data.pending.length > 0 && (
            <section className="mb-4 rounded-md border border-amber-500 p-4">
              <h2 className="font-semibold">Pending allocation ({data.pending.length})</h2>
              {data.pending.map((l) => (
                <p key={l.id}>{l.name}, Service {l.serviceId}: {l.pendingReason ?? "Waiting to be allocated"}</p>
              ))}
            </section>
          )}
          <div className="grid gap-4 md:grid-cols-2">
            {data.providers.map((p) => (
              <section key={p.id} className="rounded-md border border-gray-400 p-4">
                <h2 className="font-semibold">{p.name}</h2>
                <p className="text-sm">Services {p.services.join(", ")} | Quota {p.quota} | Total received {p.total} | Remaining {p.remaining}</p>
                {p.leads.length === 0 && <p className="mt-2 text-sm">No leads to show.</p>}
                {p.leads.map((l) => (
                  <div key={l.id} className="mt-2 border-t border-gray-400 pt-2 text-sm">
                    <p className="font-medium">{l.name} ({l.mobile})</p>
                    <p>{l.city}, Service {l.serviceId}, {new Date(l.createdAt).toLocaleString()}</p>
                    <p>{l.description}</p>
                  </div>
                ))}
              </section>
            ))}
          </div>
          <div className="mt-4 flex items-center gap-3">
            <button className={box} disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
            <span>Page {page} of {data.pages}</span>
            <button className={box} disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next</button>
          </div>
        </>
      )}
    </main>
  );
}

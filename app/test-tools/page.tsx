"use client";

import { useState } from "react";

const box = "rounded-md border border-gray-400 bg-transparent px-3 py-2";

export default function TestTools() {
  const [key, setKey] = useState("");
  const [unlocked, setUnlocked] = useState(false);
  const [providerId, setProviderId] = useState("1");
  const [output, setOutput] = useState("");
  const [busy, setBusy] = useState(false);

  async function call(action: string) {
    const res = await fetch("/api/test-tools", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-admin-key": key },
      body: JSON.stringify({ action, providerId }),
    });
    setUnlocked(res.ok);
    return res.json();
  }

  async function generate(count: number) {
    const results = await Promise.all(Array.from({ length: count }, async (_, i) => {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: `Test ${i + 1}`, city: "Pune", description: "Generated test lead",
          mobile: String(Math.floor(6000000000 + Math.random() * 4000000000)),
          serviceId: (i % 3) + 1,
        }),
      });
      const data = await res.json();
      return data.status ?? data.error;
    }));
    const summary: Record<string, number> = {};
    for (const r of results) summary[r] = (summary[r] ?? 0) + 1;
    return summary;
  }

  async function run(task: () => Promise<unknown>) {
    setBusy(true);
    setOutput("Working...");
    try { setOutput(JSON.stringify(await task(), null, 2)); }
    catch { setOutput("Request failed. Check the server logs."); }
    finally { setBusy(false); }
  }

  const button = (label: string, task: () => Promise<unknown>) => (
    <button className={box} disabled={busy} onClick={() => run(task)}>{label}</button>
  );

  return (
    <main className="mx-auto max-w-3xl p-6">
      <h1 className="mb-4 text-2xl font-semibold">Test tools</h1>
      {!unlocked ? (
        <div className="flex gap-3">
          <input className={box} type="password" placeholder="Admin password" value={key} onChange={(e) => setKey(e.target.value)} />
          {button("Unlock", () => call("overview"))}
        </div>
      ) : (
        <div className="flex flex-wrap gap-3">
          {button("1 lead", () => generate(1))}
          {button("10 leads at once", () => generate(10))}
          {button("20 leads at once", () => generate(20))}
          <select className={box} value={providerId} onChange={(e) => setProviderId(e.target.value)}>
            {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => <option key={n} value={n}>Provider {n}</option>)}
          </select>
          {button("Successful payment", () => call("success"))}
          {button("Failed payment", () => call("failed"))}
          {button("Duplicate webhook", () => call("duplicate"))}
          {button("Invalid signature", () => call("invalid"))}
          {button("Fail notifications", () => call("failNotification"))}
          {button("Retry failed", () => call("retry"))}
          {button("Quotas and pending", () => call("overview"))}
        </div>
      )}
      <pre className="mt-4 overflow-x-auto whitespace-pre-wrap text-sm">{output}</pre>
    </main>
  );
}

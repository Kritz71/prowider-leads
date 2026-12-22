import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto max-w-md p-6">
      <h1 className="mb-2 text-2xl font-semibold">Prowider</h1>
      <p className="mb-6">Lead generation and automatic distribution.</p>
      <ul className="space-y-3">
        <li><Link className="underline" href="/request-service">Request a service</Link></li>
        <li><Link className="underline" href="/dashboard">Provider dashboard</Link></li>
      </ul>
    </main>
  );
}

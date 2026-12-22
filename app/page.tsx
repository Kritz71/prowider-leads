import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto max-w-2xl px-6 py-12">
      <h1 className="text-3xl font-bold">Tell us what you need. Three providers get your request.</h1>
      <p className="muted mt-3">One short form, no account needed.</p>
      <Link href="/request-service" className="primary mt-6 inline-block rounded px-4 py-2">Request a service</Link>
      <h2 className="mt-12 text-lg font-semibold">Who receives your request</h2>
      <ul className="mt-3 divide-y divide-gray-300 border-y border-gray-300">
        <li className="py-3">Service 1: Provider 1, plus two of Providers 2, 3 and 4 in turn</li>
        <li className="py-3">Service 2: Provider 5, plus two of Providers 6, 7 and 8 in turn</li>
        <li className="py-3">Service 3: Providers 1 and 4, plus one other provider in turn</li>
      </ul>
    </main>
  );
}

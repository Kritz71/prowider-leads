"use client";

import { FormEvent, useState } from "react";

const field = "w-full rounded-md border border-gray-400 bg-transparent px-3 py-2";

export default function RequestService() {
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setSending(true);
    setMessage("");

    try {
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(new FormData(form))),
      });
      const result = await response.json();

      if (!response.ok) setMessage(result.error);
      else {
        form.reset();
        setMessage(result.status === "ALLOCATED"
          ? "Enquiry received and sent to providers."
          : "Enquiry received. Waiting for provider availability.");
      }
    } catch {
      setMessage("Something went wrong. Please try again.");
    } finally {
      setSending(false);
    }
  }

  return (
    <main className="mx-auto max-w-md p-6">
      <h1 className="mb-4 text-2xl font-semibold">Request a service</h1>
      <form onSubmit={submit} className="space-y-3">
        <input className={field} name="name" placeholder="Your name" minLength={2} required />
        <input className={field} name="mobile" placeholder="10-digit mobile number" pattern="[0-9]{10}" required />
        <input className={field} name="city" placeholder="City" minLength={2} required />
        <select className={field} name="serviceId" defaultValue="" required>
          <option value="" disabled>Select a service</option>
          <option value="1">Service 1</option>
          <option value="2">Service 2</option>
          <option value="3">Service 3</option>
        </select>
        <textarea className={field} name="description" placeholder="What do you need?" minLength={5} rows={4} required />
        <button className="w-full rounded-md bg-blue-700 py-2 text-white disabled:opacity-50" disabled={sending}>
          {sending ? "Sending..." : "Submit enquiry"}
        </button>
      </form>
      <p className="mt-4" role="status">{message}</p>
    </main>
  );
}

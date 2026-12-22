"use client";

import { FormEvent, useState } from "react";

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
      setMessage("Could not send your enquiry. Please try again.");
    } finally {
      setSending(false);
    }
  }

  return (
    <main className="mx-auto max-w-md px-6 py-10">
      <h1 className="text-2xl font-bold">Request a service</h1>
      <p className="muted mb-6">All fields are needed.</p>
      <form onSubmit={submit} className="request space-y-4">
        <label>Your name<input name="name" autoComplete="name" minLength={2} required /></label>
        <label>Mobile number (10 digits)<input name="mobile" type="tel" inputMode="numeric" pattern="[0-9]{10}" required /></label>
        <label>City<input name="city" minLength={2} required /></label>
        <fieldset>
          <legend className="font-semibold">Service</legend>
          <div className="choices mt-1">
            {[1, 2, 3].map((n) => (
              <label key={n} className="choice"><input type="radio" name="serviceId" value={n} required />Service {n}</label>
            ))}
          </div>
        </fieldset>
        <label>What do you need?<textarea name="description" rows={4} minLength={5} required /></label>
        <button className="primary w-full" disabled={sending}>{sending ? "Sending..." : "Send enquiry"}</button>
      </form>
      <p className="mt-4" role="status">{message}</p>
    </main>
  );
}


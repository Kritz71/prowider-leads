import { createHmac, timingSafeEqual } from "crypto";

export function sign(body: string) {
  const secret = process.env.WEBHOOK_SECRET;
  if (!secret) throw new Error("WEBHOOK_SECRET is not set");
  return createHmac("sha256", secret).update(body).digest("hex");
}

export function isValid(body: string, signature: string) {
  const expected = Buffer.from(sign(body));
  const received = Buffer.from(signature);
  return expected.length === received.length && timingSafeEqual(expected, received);
}

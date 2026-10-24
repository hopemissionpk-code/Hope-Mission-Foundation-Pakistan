import "server-only";
import { headers } from "next/headers";
import { clientIpFrom } from "@/lib/client-ip";

// The visitor's IP as the Next app has always read it, for the per-IP form rate limit.
export async function clientIp(): Promise<string> {
  return clientIpFrom(await headers());
}

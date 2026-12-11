import { createClient } from "@/lib/supabase/server";
import crypto from "node:crypto";

function serviceConfig() {
  const url = process.env.SALPA_COMPUTE_SUPABASE_URL;
  const key = process.env.SALPA_COMPUTE_SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("ALPHA_SERVICE_DATABASE_NOT_CONFIGURED");
  return { url: url.replace(/\/$/, ""), key };
}

export function signAssignment(payload: Record<string, unknown>) {
  const privatePem = process.env.SALPA_ASSIGNMENT_SIGNING_PRIVATE_KEY;
  const trustedPublic = process.env.SALPA_ASSIGNMENT_SIGNING_PUBLIC_KEY;
  if (!privatePem || !trustedPublic) throw new Error("ALPHA_ASSIGNMENT_SIGNING_NOT_CONFIGURED");
  const key = crypto.createPrivateKey(privatePem);
  if (key.asymmetricKeyType !== "ed25519") throw new Error("ALPHA_ASSIGNMENT_SIGNING_KEY_INVALID");
  const signature = crypto.sign(null, Buffer.from(JSON.stringify(payload)), key).toString("base64");
  return { payload, signature, coordinatorPublicKey: trustedPublic };
}

export async function alphaRpc<T>(name: string, body: Record<string, unknown>): Promise<T> {
  const { url, key } = serviceConfig();
  const response = await fetch(`${url}/rest/v1/rpc/${name}`, {
    method: "POST",
    headers: { apikey: key, authorization: `Bearer ${key}`, "content-type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15_000),
    cache: "no-store",
  });
  const text = await response.text();
  if (!response.ok) throw new Error(`ALPHA_RPC_${name}_${response.status}`);
  return text ? JSON.parse(text) as T : undefined as T;
}
export async function alphaTableInsert(table: string, row: Record<string, unknown>) {
  const { url, key } = serviceConfig();
  const response = await fetch(`${url}/rest/v1/${table}`, { method: "POST", headers: { apikey: key, authorization: `Bearer ${key}`, "content-type": "application/json", prefer: "return=minimal" }, body: JSON.stringify(row), signal: AbortSignal.timeout(15000), cache: "no-store" });
  if (!response.ok) throw new Error(`ALPHA_TABLE_INSERT_${response.status}`);
}

export async function alphaOwner() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || !process.env.SALPA_NETWORK_OWNER_ID || user.id !== process.env.SALPA_NETWORK_OWNER_ID) return null;
  return user;
}

export async function authenticateContributor(body: Record<string, unknown>, operation: string) {
  if (typeof body.sessionId !== "string" || typeof body.nonce !== "string" || typeof body.signature !== "string") throw new Error("AUTH_INVALID");
  const session = await alphaRpc<Array<{account_id:string;node_id:string;public_key_pem:string;key_fingerprint:string;revoked_at:string|null;expires_at:string}>>("alpha_get_https_session", { p_session_id: body.sessionId });
  const row = Array.isArray(session) ? session[0] : undefined;
  if (!row || row.revoked_at || Date.parse(row.expires_at) <= Date.now()) throw new Error("SESSION_REVOKED_OR_EXPIRED");
  const payload = { ...body, signature: undefined, op: operation };
  const key = crypto.createPublicKey(row.public_key_pem);
  if (key.asymmetricKeyType !== "ed25519" || !crypto.verify(null, Buffer.from(JSON.stringify(payload)), key, Buffer.from(body.signature, "base64"))) throw new Error("HTTPS_PROOF_REJECTED");
  return row;
}

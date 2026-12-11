import { NextResponse } from "next/server";
import { createHash, randomBytes } from "node:crypto";
import { alphaOwner, alphaRpc } from "@/lib/network/alpha-server";

export async function POST(request: Request) {
  const user = await alphaOwner();
  if (!user) return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  const body = await request.json().catch(() => null) as { prompt?: unknown; consent?: unknown } | null;
  if (!body || body.consent !== true || typeof body.prompt !== "string" || !body.prompt || body.prompt.length > 2048) return NextResponse.json({ error: "Explicit owner consent is required" }, { status: 400 });
  const consentToken = randomBytes(32).toString("base64url");
  const promptDigest = createHash("sha256").update(body.prompt).digest("hex");
  const id = `alpha-web-${randomBytes(8).toString("hex")}`;
  const expiresAt = Date.now() + 30_000;
  try {
    await alphaRpc("alpha_create_job", { p_job: { logicalJobId: id, prompt: body.prompt, promptDigest, consentToken, executionMode: "https-simulated", expiresAt }, p_account_id: user.id, p_now: Date.now() });
    return NextResponse.json({ id, logicalJobId: id, state: "QUEUED", transport: "HTTPS", simulated: true });
  } catch { return NextResponse.json({ error: "Job creation unavailable" }, { status: 503 }); }
}

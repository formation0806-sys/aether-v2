import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { alphaOwner, alphaRpc } from "@/lib/network/alpha-server";
export async function POST(request: Request) {
  const user=await alphaOwner(); if(!user)return NextResponse.json({error:"Authentication required"},{status:401});
  const body=await request.json().catch(()=>null) as Record<string,unknown>|null;
  if(!body||typeof body.nodeId!=="string"||typeof body.publicKeyPem!=="string"||typeof body.inviteToken!=="string") return NextResponse.json({error:"Invalid enrollment"},{status:400});
  try { const id=await alphaRpc<string>("alpha_enroll_https_contributor",{p_account_id:user.id,p_node_id:body.nodeId,p_public_key_pem:body.publicKeyPem,p_key_fingerprint:crypto.createHash("sha256").update(body.publicKeyPem).digest("hex"),p_expires_at:new Date(Date.now()+86400000).toISOString(),p_cpu_percent:10,p_ram_mb:1024,p_invite_hash:crypto.createHash("sha256").update(body.inviteToken).digest("hex")}); return NextResponse.json({sessionId:Array.isArray(id)?id[0]:id}); } catch { return NextResponse.json({error:"Enrollment rejected"},{status:403}); }
}

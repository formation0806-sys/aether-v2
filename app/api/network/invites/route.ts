import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { alphaOwner, alphaTableInsert } from "@/lib/network/alpha-server";
export async function POST(){const user=await alphaOwner();if(!user)return NextResponse.json({error:"Authentication required"},{status:401});const token=crypto.randomBytes(32).toString("base64url");const inviteHash=crypto.createHash("sha256").update(token).digest("hex");try{await alphaTableInsert("alpha_https_enrollment_invites",{invite_hash:inviteHash,account_id:user.id,expires_at:new Date(Date.now()+15*60_000).toISOString()});return NextResponse.json({invite:token,expiresAt:Date.now()+15*60_000});}catch{return NextResponse.json({error:"Invite creation unavailable"},{status:503});}}

"use client";
import { useState } from "react";
export default function InviteControl(){const [invite,setInvite]=useState<string|null>(null);const [busy,setBusy]=useState(false);async function create(){setBusy(true);try{const r=await fetch("/api/network/invites",{method:"POST"});const b=await r.json();if(r.ok)setInvite(b.invite);}finally{setBusy(false);}}return <section><button onClick={create} disabled={busy}>{busy?"Creating…":"Create contributor invite"}</button>{invite&&<code>{invite}</code>}</section>}

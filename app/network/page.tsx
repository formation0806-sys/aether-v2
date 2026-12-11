import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import NetworkClient from "./NetworkClient";
import InviteControl from "./InviteControl";
export default async function NetworkPage() { const supabase = await createClient(); const { data: { user } } = await supabase.auth.getUser(); if (!user) redirect("/signin?next=/network"); return <><InviteControl /><NetworkClient /></>; }

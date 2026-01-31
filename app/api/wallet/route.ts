import { createSupabaseClient } from "@/lib/supabase";
import { getBalance } from "@/lib/rpc";
import { NextResponse } from "next/server";

const CACHE_TTL_SEC = 60;
const REFERENCE_WALLET = "0x002624Fa55DFf0ca53aF9166B4d44c16a294C4e0";

/**
 * Fetch wallet balance via QUAI RPC (quai_getBalance).
 * Uses Supabase cache when fresh (<60s).
 * Query: ?address=0x...
 */
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const address = searchParams.get("address")?.trim() || REFERENCE_WALLET;

    if (!/^0x[a-fA-F0-9]{40}$/.test(address)) {
      return NextResponse.json({ status: "error", message: "Invalid address" }, { status: 400 });
    }

    const supabase = createSupabaseClient();

    if (supabase) {
      const { data: cached } = await supabase
        .from("wallets")
        .select("address, balance, updated_at")
        .eq("address", address.toLowerCase())
        .maybeSingle();

      if (cached) {
        const updated = new Date(cached.updated_at).getTime();
        if (Date.now() - updated < CACHE_TTL_SEC * 1000) {
          return NextResponse.json({
            status: "ok",
            address: cached.address,
            balance: cached.balance,
            balanceQuai: cached.balance,
            cached: true,
          });
        }
      }
    }

    const balanceQuai = await getBalance(address);

    if (supabase) {
      await supabase.from("wallets").upsert(
        { address: address.toLowerCase(), balance: balanceQuai, updated_at: new Date().toISOString() },
        { onConflict: "address" }
      );
    }

    return NextResponse.json({
      status: "ok",
      address,
      balance: balanceQuai,
      balanceQuai,
      cached: false,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("[api/wallet]", message);
    return NextResponse.json({ status: "error", message }, { status: 500 });
  }
}

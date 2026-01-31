import { createSupabaseClient } from "@/lib/supabase";
import { getBlockByNumber, getBlockNumber } from "@/lib/rpc";
import { NextResponse } from "next/server";

const CACHE_TTL_SEC = 60;

/**
 * Fetch latest N blocks via QUAI RPC.
 * Uses Supabase cache when data is fresh (<60s).
 */
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const limit = Math.min(Math.max(parseInt(searchParams.get("limit") ?? "5", 10), 1), 50);

    const supabase = createSupabaseClient();

    const latestBlockNum = await getBlockNumber();

    if (supabase) {
      const startNum = Math.max(0, latestBlockNum - limit + 1);
      const { data: cached, error: supabaseError } = await supabase
        .from("blocks")
        .select("block_number, timestamp, tx_count, created_at")
        .gte("block_number", startNum)
        .lte("block_number", latestBlockNum)
        .order("block_number", { ascending: false })
        .limit(limit);

      type CachedBlock = { block_number: number; timestamp: string | null; tx_count: number; created_at: string };
      const newest = (cached as CachedBlock[] | null)?.[0];
      const created = newest?.created_at ? new Date(newest.created_at).getTime() : 0;
      const now = Date.now();
      if (cached && cached.length >= Math.min(limit, latestBlockNum + 1) && now - created < CACHE_TTL_SEC * 1000) {
        return NextResponse.json({
          status: "ok",
          latestBlock: latestBlockNum,
          blocks: cached,
          cached: true,
        });
      }
    }

    const blocks: { block_number: number; timestamp: string | null; tx_count: number }[] = [];
    for (let i = 0; i < limit && latestBlockNum - i >= 0; i++) {
      const num = latestBlockNum - i;
      const block = await getBlockByNumber(num);
      if (!block) continue;
      const woHeader = block.woHeader as { number?: string; timestamp?: string } | undefined;
      const tsHex = woHeader?.timestamp ?? block.timestamp;
      const ts = tsHex ? new Date(parseInt(String(tsHex), 16) * 1000).toISOString() : null;
      const txs = Array.isArray(block.transactions) ? block.transactions.length : 0;
      const etx = Array.isArray(block.outboundEtxs) ? block.outboundEtxs.length : 0;
      const txCount = txs + etx;
      blocks.push({ block_number: num, timestamp: ts, tx_count: txCount });

      if (supabase) {
        await supabase.from("blocks").upsert(
          { block_number: num, timestamp: ts, tx_count: txCount },
          { onConflict: "block_number" }
        );
      }
    }

    return NextResponse.json({
      status: "ok",
      latestBlock: latestBlockNum,
      blocks,
      cached: false,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("[api/blocks]", message);
    return NextResponse.json({ status: "error", message }, { status: 500 });
  }
}

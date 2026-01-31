import { getBlockNumber } from "@/lib/rpc";
import { NextResponse } from "next/server";

/**
 * Network stats via QUAI RPC (no QuaiScan REST - blocked)
 * Uses: quai_blockNumber
 */
export async function GET() {
  try {
    const latestBlock = await getBlockNumber();
    const fetchedAt = new Date().toISOString();
    return NextResponse.json({
      status: "ok",
      latestBlock,
      fetchedAt,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("[api/network]", message);
    return NextResponse.json(
      {
        status: "error",
        message,
      },
      { status: 500 }
    );
  }
}

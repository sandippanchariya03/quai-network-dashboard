/**
 * QUAI Network RPC client - uses JSON-RPC 2.0
 * DO NOT use QuaiScan REST APIs - they are blocked (Cloudflare returns HTML)
 */

const RPC_URL = process.env.QUAI_RPC_URL ?? "https://rpc.quai.network/cyprus1/";
const DEFAULT_CHAIN = "cyprus1";

export interface RpcRequest {
  jsonrpc: "2.0";
  method: string;
  params: unknown[];
  id: number;
}

export interface RpcResponse<T = string> {
  jsonrpc: "2.0";
  result?: T;
  error?: { code: number; message: string };
  id: number;
}

let requestId = 0;

async function rpcCall<T>(method: string, params: unknown[]): Promise<T> {
  const res = await fetch(RPC_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      jsonrpc: "2.0",
      method,
      params,
      id: ++requestId,
    } as RpcRequest),
    cache: "no-store",
  });
  const rawText = await res.text();
  let data: RpcResponse<T>;
  try {
    data = JSON.parse(rawText) as RpcResponse<T>;
  } catch (parseErr) {
    throw new Error(`Invalid JSON from RPC: ${String(parseErr)}`);
  }
  if (data.error) {
    throw new Error(data.error.message ?? "RPC error");
  }
  if (data.result === undefined) {
    throw new Error("Empty RPC response");
  }
  return data.result;
}

/** Parse hex string to decimal number */
export function hexToDecimal(hex: string): number {
  return parseInt(hex, 16);
}

/** Parse hex Wei to QUAI (18 decimals) */
export function weiToQuai(hexWei: string): string {
  const wei = BigInt(hexWei);
  const divisor = BigInt(10 ** 18);
  const whole = wei / divisor;
  const frac = wei % divisor;
  const fracStr = frac.toString().padStart(18, "0").slice(0, 6);
  return `${whole}.${fracStr}`;
}

export async function getBlockNumber(): Promise<number> {
  const hex = await rpcCall<string>("quai_blockNumber", []);
  return hexToDecimal(hex);
}

export async function getBlockByNumber(blockNumber: number | "latest"): Promise<BlockData | null> {
  const param = blockNumber === "latest" ? "latest" : `0x${blockNumber.toString(16)}`;
  const result = await rpcCall<BlockData | null>("quai_getBlockByNumber", [param, false]);
  return result;
}

export async function getBalance(address: string): Promise<string> {
  const hexWei = await rpcCall<string>("quai_getBalance", [address, "latest"]);
  return weiToQuai(hexWei);
}

export interface BlockData {
  number?: string;
  timestamp?: string;
  transactions?: unknown[];
  [key: string]: unknown;
}

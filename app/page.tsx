"use client";

import { useEffect, useState } from "react";

const REFERENCE_WALLET = "0x002624Fa55DFf0ca53aF9166B4d44c16a294C4e0";
const REFRESH_INTERVAL_MS = 10000;

interface NetworkData {
  status: string;
  latestBlock?: number;
  fetchedAt?: string;
  timestamp?: string;
  message?: string;
}

interface BlocksData {
  status: string;
  latestBlock?: number;
  blocks?: { block_number: number; timestamp: string | null; tx_count: number }[];
  message?: string;
}

interface WalletData {
  status: string;
  address?: string;
  balance?: string;
  balanceQuai?: string;
  message?: string;
}

type NetworkStatus = "healthy" | "busy" | "congested" | "error";

function formatTimeAgo(iso: string): string {
  const sec = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (sec < 60) return `${sec}s ago`;
  if (sec < 3600) return `${Math.floor(sec / 60)}m ago`;
  if (sec < 86400) return `${Math.floor(sec / 3600)}h ago`;
  if (sec < 2592000) return `${Math.floor(sec / 86400)}d ago`;
  return new Date(iso).toLocaleDateString();
}

function computeAvgBlockTime(blocks: { timestamp: string | null }[]): number | null {
  const withTs = blocks.filter((b) => b.timestamp).sort((a, b) => new Date(a.timestamp!).getTime() - new Date(b.timestamp!).getTime());
  if (withTs.length < 2) return null;
  let total = 0;
  for (let i = 1; i < withTs.length; i++) {
    total += new Date(withTs[i].timestamp!).getTime() - new Date(withTs[i - 1].timestamp!).getTime();
  }
  return Math.round((total / (withTs.length - 1)) / 1000);
}

export default function Home() {
  const [network, setNetwork] = useState<NetworkData | null>(null);
  const [blocks, setBlocks] = useState<BlocksData | null>(null);
  const [wallet, setWallet] = useState<WalletData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);

  useEffect(() => {
    async function fetchData() {
      if (loading) {
        setLoading(true);
      } else {
        setIsUpdating(true);
      }
      setError(null);
      try {
        const [networkRes, blocksRes, walletRes] = await Promise.all([
          fetch("/api/network"),
          fetch("/api/blocks?limit=10"),
          fetch(`/api/wallet?address=${encodeURIComponent(REFERENCE_WALLET)}`),
        ]);

        const networkData: NetworkData = await networkRes.json();
        const blocksData: BlocksData = await blocksRes.json();
        const walletData: WalletData = await walletRes.json();

        setNetwork(networkData);
        setBlocks(blocksData);
        setWallet(walletData);
        setLastUpdated(new Date());

        if (networkData.status === "error" || blocksData.status === "error" || walletData.status === "error") {
          setError(networkData.message ?? blocksData.message ?? walletData.message ?? "Failed to fetch data");
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Network error");
        setLastUpdated(new Date());
      } finally {
        setLoading(false);
        setIsUpdating(false);
      }
    }

    fetchData();
    const interval = setInterval(fetchData, REFRESH_INTERVAL_MS);
    return () => clearInterval(interval);
  }, []);

  const avgBlockTime = blocks?.blocks?.length ? computeAvgBlockTime(blocks.blocks) : null;
  const recentTxCount = blocks?.blocks?.reduce((acc, b) => acc + (b.tx_count ?? 0), 0) ?? 0;

  const status: NetworkStatus = error
    ? "error"
    : loading
      ? "busy"
      : recentTxCount > 80
        ? "congested"
        : "healthy";

  const shortAddress = wallet?.address
    ? `${wallet.address.slice(0, 6)}…${wallet.address.slice(-6)}`
    : null;

  return (
    <main className="min-h-screen bg-black text-slate-200 font-sans selection:bg-blue-500/30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">

        {/* Header */}
        <header className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-800 pb-6">
          <div>
            <h1 className="text-3xl font-bold text-white tracking-tight">
              QUAI Network Dashboard
            </h1>
            <p className="mt-2 text-slate-400">
              Live network statistics and block explorer
            </p>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-900 border border-slate-800">
              <div className={`w-2 h-2 rounded-full ${loading ? "bg-amber-500 animate-pulse" : "bg-emerald-500"}`} />
              <span className="text-sm font-medium text-slate-300">
                {loading ? "Connecting..." : "Cyprus 1 Connected"}
              </span>
            </div>
          </div>
        </header>

        {error && (
          <div className="p-4 rounded-lg bg-red-900/20 border border-red-900/50 text-red-200">
            Error: {error}
          </div>
        )}

        {/* Stat Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="Latest Block"
            value={loading ? undefined : network?.latestBlock}
            loading={loading}
          />
          <StatCard
            title="Total Blocks"
            value={loading ? undefined : (blocks?.latestBlock ?? network?.latestBlock)}
            loading={loading}
          />
          <StatCard
            title="Avg Block Time"
            value={loading ? undefined : avgBlockTime}
            suffix="s"
            loading={loading}
          />
          <StatCard
            title="Network Status"
            value={null}
            custom={
              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize
                ${status === 'healthy' ? 'bg-emerald-900/30 text-emerald-400 border border-emerald-900/50' :
                  status === 'busy' ? 'bg-amber-900/30 text-amber-400 border border-amber-900/50' :
                    'bg-red-900/30 text-red-400 border border-red-900/50'}`}>
                {status}
              </span>
            }
            loading={loading}
          />
        </div>

        {/* Reference Wallet */}
        <section className="rounded-xl border border-slate-800 bg-gradient-to-br from-slate-900/50 to-slate-950/50 p-6 backdrop-blur-sm">
          <h2 className="text-lg font-semibold text-white mb-4">Reference Wallet</h2>
          {loading ? (
            <div className="animate-pulse space-y-3">
              <div className="h-4 w-48 bg-slate-800 rounded" />
              <div className="h-8 w-32 bg-slate-800 rounded" />
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <p className="text-sm text-slate-500 uppercase tracking-wider mb-1">Address</p>
                <div className="font-mono text-slate-300 break-all">{wallet?.address || REFERENCE_WALLET}</div>
              </div>
              <div>
                <p className="text-sm text-slate-500 uppercase tracking-wider mb-1">Balance</p>
                <div className="text-2xl font-bold text-white tabular-nums">
                  {wallet?.balanceQuai ?? wallet?.balance ?? "0"} <span className="text-slate-500 text-lg">QUAI</span>
                </div>
              </div>
              <div>
                <p className="text-sm text-slate-500 uppercase tracking-wider mb-1">Status</p>
                <div className="text-slate-300">
                  {recentTxCount > 0 ? "Active" : "Idle"} ({recentTxCount} txns recently)
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Latest Blocks Table */}
        <section className="rounded-xl border border-slate-800 bg-slate-900/20 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-800 bg-slate-900/50">
            <h2 className="text-lg font-semibold text-white">Latest Blocks</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-900/50 text-slate-400 uppercase text-xs font-medium">
                <tr>
                  <th className="px-6 py-3">Block Height</th>
                  <th className="px-6 py-3">Time</th>
                  <th className="px-6 py-3">Transactions</th>
                  <th className="px-6 py-3 text-right">Age</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {loading ? (
                  [...Array(5)].map((_, i) => (
                    <tr key={i} className="animate-pulse">
                      <td className="px-6 py-4"><div className="h-4 w-24 bg-slate-800 rounded" /></td>
                      <td className="px-6 py-4"><div className="h-4 w-32 bg-slate-800 rounded" /></td>
                      <td className="px-6 py-4"><div className="h-4 w-12 bg-slate-800 rounded" /></td>
                      <td className="px-6 py-4"><div className="h-4 w-16 bg-slate-800 rounded ml-auto" /></td>
                    </tr>
                  ))
                ) : blocks?.blocks?.length ? (
                  blocks.blocks.map((b) => (
                    <tr key={b.block_number} className="hover:bg-slate-800/30 transition-colors">
                      <td className="px-6 py-4 font-mono text-blue-400 font-medium">#{b.block_number.toLocaleString()}</td>
                      <td className="px-6 py-4 text-slate-300">{b.timestamp ? new Date(b.timestamp).toLocaleString() : "—"}</td>
                      <td className="px-6 py-4 text-slate-300">{b.tx_count}</td>
                      <td className="px-6 py-4 text-right text-slate-500 table-cell">
                        {b.timestamp ? formatTimeAgo(b.timestamp) : ""}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={4} className="px-6 py-8 text-center text-slate-500">No blocks found</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

      </div>
    </main>
  );
}

function StatCard({
  title,
  value,
  suffix = "",
  custom,
  loading
}: {
  title: string;
  value?: number | null;
  suffix?: string;
  custom?: React.ReactNode;
  loading?: boolean;
}) {
  return (
    <div className="p-6 rounded-xl border border-slate-800 bg-gradient-to-br from-slate-900 to-slate-950 shadow-xl">
      <h3 className="text-sm font-medium text-slate-500 uppercase tracking-wider mb-2">{title}</h3>
      {loading ? (
        <div className="h-8 w-24 bg-slate-800 rounded animate-pulse" />
      ) : custom ? (
        custom
      ) : (
        <div className="text-2xl font-bold text-white tabular-nums">
          {value != null ? value.toLocaleString() : "—"}{suffix}
        </div>
      )}
    </div>
  );
}

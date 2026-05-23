import { useState, useEffect } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { formatDistanceToNow, shortAddr } from "./utils";

const ADDR = import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`;
const ABI = [
  { name: "broadcast", type: "function", stateMutability: "nonpayable", inputs: [{ name: "status", type: "string" }, { name: "message", type: "string" }, { name: "urgency", type: "uint8" }], outputs: [] },
  { name: "getLatest", type: "function", stateMutability: "view", inputs: [{ name: "who", type: "address" }], outputs: [{ name: "status", type: "string" }, { name: "message", type: "string" }, { name: "urgency", type: "uint8" }, { name: "timestamp", type: "uint256" }] },
  { name: "getRecent", type: "function", stateMutability: "view", inputs: [{ name: "count", type: "uint256" }], outputs: [{ name: "senders", type: "address[]" }, { name: "statuses", type: "string[]" }, { name: "messages", type: "string[]" }, { name: "urgencies", type: "uint8[]" }, { name: "timestamps", type: "uint256[]" }] },
  { name: "getActiveBeacons", type: "function", stateMutability: "view", inputs: [{ name: "count", type: "uint256" }], outputs: [{ name: "", type: "address[]" }] },
  { name: "hasSignal", type: "function", stateMutability: "view", inputs: [{ name: "", type: "address" }], outputs: [{ name: "", type: "bool" }] },
  { name: "totalSignals", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "uint256" }] },
] as const;

const ACCENT = "#38bdf8";
const URGENCY_CONFIG = [
  { label: "Info", icon: "ℹ️", color: "#38bdf8" },
  { label: "Attention", icon: "👀", color: "#fbbf24" },
  { label: "Urgent", icon: "⚡", color: "#f97316" },
  { label: "Critical", icon: "🚨", color: "#ef4444" },
];
const QUICK_STATUSES = ["✅ All good", "🛠 Building", "🌐 Online", "💤 Away", "🚀 Launching", "📞 Available", "🔒 Offline"];

export default function App() {
  const { address } = useAccount();
  const [tab, setTab] = useState<"feed" | "broadcast" | "lookup">("feed");
  const [status, setStatus] = useState("");
  const [message, setMessage] = useState("");
  const [urgency, setUrgency] = useState<number>(1);
  const [lookupAddr, setLookupAddr] = useState("");
  const [txHash, setTxHash] = useState<`0x${string}` | undefined>();

  const { writeContract, isPending } = useWriteContract();
  const { isSuccess } = useWaitForTransactionReceipt({ hash: txHash });
  const { data: totalData } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalSignals" });
  const { data: recent, refetch } = useReadContract({ address: ADDR, abi: ABI, functionName: "getRecent", args: [BigInt(20)] });
  const { data: lookupData } = useReadContract({ address: ADDR, abi: ABI, functionName: "getLatest", args: lookupAddr.length === 42 ? [lookupAddr as `0x${string}`] : undefined, query: { enabled: lookupAddr.length === 42 } });
  const { data: mySignal } = useReadContract({ address: ADDR, abi: ABI, functionName: "getLatest", args: address ? [address] : undefined, query: { enabled: !!address } });

  useEffect(() => { if (isSuccess) { refetch(); setStatus(""); setMessage(""); setTxHash(undefined); setTab("feed"); } }, [isSuccess]);

  function doBroadcast() {
    writeContract({ address: ADDR, abi: ABI, functionName: "broadcast", args: [status, message, urgency] }, { onSuccess: h => setTxHash(h) });
  }

  const senders = (recent as any)?.[0] ?? [];
  const statuses = (recent as any)?.[1] ?? [];
  const messages = (recent as any)?.[2] ?? [];
  const urgencies = (recent as any)?.[3] ?? [];
  const timestamps = (recent as any)?.[4] ?? [];

  return (
    <div style={{ minHeight: "100vh", background: "#080b14" }}>
      <div style={{ maxWidth: 600, margin: "0 auto", padding: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
          <div>
            <div style={{ fontSize: 22, fontWeight: 700, color: ACCENT }}>🔦 Beacon</div>
            <div style={{ fontSize: 12, color: "#64748b" }}>{totalData?.toString() ?? "0"} signals broadcast</div>
          </div>
          <ConnectButton />
        </div>

        {address && mySignal && (mySignal as any)[3] > 0 && (
          <div style={{ background: "#1e293b", borderRadius: 10, padding: "12px 16px", marginBottom: 16, borderLeft: `3px solid ${URGENCY_CONFIG[(mySignal as any)[2] - 1]?.color ?? ACCENT}` }}>
            <div style={{ fontSize: 11, color: "#64748b", marginBottom: 4 }}>Your beacon</div>
            <div style={{ fontSize: 15, fontWeight: 600, color: "#e2e8f0" }}>{(mySignal as any)[0]}</div>
            {(mySignal as any)[1] && <div style={{ fontSize: 12, color: "#94a3b8", marginTop: 4 }}>{(mySignal as any)[1]}</div>}
            <div style={{ fontSize: 11, color: "#475569", marginTop: 4 }}>{formatDistanceToNow(Number((mySignal as any)[3]))}</div>
          </div>
        )}

        <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
          {(["feed", "broadcast", "lookup"] as const).map(t => (
            <button key={t} onClick={() => setTab(t)} style={{ flex: 1, padding: 8, borderRadius: 8, border: "none", cursor: "pointer", background: tab === t ? ACCENT : "#1e293b", color: tab === t ? "#000" : "#94a3b8", fontWeight: 600, fontSize: 12, textTransform: "capitalize" }}>
              {t === "broadcast" ? "📡 Broadcast" : t === "lookup" ? "🔍 Lookup" : "📻 Feed"}
            </button>
          ))}
        </div>

        {tab === "feed" && (
          <div>
            {senders.length === 0 ? (
              <div style={{ textAlign: "center", color: "#64748b", padding: 40 }}>No signals yet. Be the first to broadcast!</div>
            ) : (
              senders.map((_: any, i: number) => {
                const u = urgencies[i];
                const cfg = URGENCY_CONFIG[u - 1] ?? URGENCY_CONFIG[0];
                return (
                  <div key={i} style={{ background: "#1e293b", borderRadius: 10, padding: "12px 16px", marginBottom: 8, borderLeft: `3px solid ${cfg.color}` }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <span>{cfg.icon}</span>
                        <span style={{ color: "#e2e8f0", fontWeight: 600, fontSize: 14 }}>{statuses[i]}</span>
                      </div>
                      <span style={{ fontSize: 11, color: cfg.color, fontWeight: 600 }}>{cfg.label}</span>
                    </div>
                    {messages[i] && <div style={{ fontSize: 12, color: "#94a3b8", marginBottom: 6 }}>{messages[i]}</div>}
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "#475569" }}>
                      <span style={{ color: ACCENT }}>{shortAddr(senders[i])}</span>
                      <span>{formatDistanceToNow(Number(timestamps[i]))}</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {tab === "broadcast" && (
          <div style={{ background: "#1e293b", borderRadius: 12, padding: 20 }}>
            {!address ? <div style={{ textAlign: "center", color: "#64748b", padding: 24 }}>Connect wallet to broadcast</div> : (
              <>
                <div style={{ marginBottom: 14 }}>
                  <div style={{ color: "#94a3b8", fontSize: 13, marginBottom: 8 }}>Quick status</div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 10 }}>
                    {QUICK_STATUSES.map(s => (
                      <button key={s} onClick={() => setStatus(s)} style={{ padding: "5px 10px", borderRadius: 16, border: "1px solid", borderColor: status === s ? ACCENT : "#334155", background: status === s ? ACCENT + "22" : "transparent", color: status === s ? ACCENT : "#64748b", cursor: "pointer", fontSize: 12 }}>{s}</button>
                    ))}
                  </div>
                  <input value={status} onChange={e => setStatus(e.target.value)} placeholder="Or type custom status..." maxLength={50} style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 13, boxSizing: "border-box" }} />
                </div>
                <div style={{ marginBottom: 14 }}>
                  <div style={{ color: "#94a3b8", fontSize: 13, marginBottom: 6 }}>Message (optional)</div>
                  <input value={message} onChange={e => setMessage(e.target.value)} placeholder="Extra details..." maxLength={140} style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 13, boxSizing: "border-box" }} />
                </div>
                <div style={{ marginBottom: 18 }}>
                  <div style={{ color: "#94a3b8", fontSize: 13, marginBottom: 8 }}>Urgency</div>
                  <div style={{ display: "flex", gap: 8 }}>
                    {URGENCY_CONFIG.map((cfg, idx) => (
                      <button key={idx} onClick={() => setUrgency(idx + 1)} style={{ flex: 1, padding: "8px 4px", borderRadius: 8, border: "2px solid", borderColor: urgency === idx + 1 ? cfg.color : "#334155", background: urgency === idx + 1 ? cfg.color + "22" : "transparent", cursor: "pointer", fontSize: 16, display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
                        <span>{cfg.icon}</span>
                        <span style={{ fontSize: 10, color: urgency === idx + 1 ? cfg.color : "#64748b" }}>{cfg.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
                <button onClick={doBroadcast} disabled={!status || isPending} style={{ width: "100%", padding: 12, background: status ? ACCENT : "#334155", color: "#000", border: "none", borderRadius: 8, cursor: status ? "pointer" : "not-allowed", fontWeight: 700, fontSize: 15 }}>
                  {isPending ? "Broadcasting..." : isSuccess ? "✅ Broadcast!" : "📡 Broadcast"}
                </button>
              </>
            )}
          </div>
        )}

        {tab === "lookup" && (
          <div>
            <div style={{ background: "#1e293b", borderRadius: 12, padding: 16, marginBottom: 12 }}>
              <input value={lookupAddr} onChange={e => setLookupAddr(e.target.value)} placeholder="0x... address to check beacon" style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 13, boxSizing: "border-box" }} />
            </div>
            {lookupData && (lookupData as any)[3] > 0 && (
              <div style={{ background: "#1e293b", borderRadius: 10, padding: 16, borderLeft: `3px solid ${URGENCY_CONFIG[(lookupData as any)[2] - 1]?.color ?? ACCENT}` }}>
                <div style={{ fontSize: 18, fontWeight: 700, color: "#e2e8f0", marginBottom: 6 }}>{(lookupData as any)[0]}</div>
                {(lookupData as any)[1] && <div style={{ fontSize: 13, color: "#94a3b8", marginBottom: 8 }}>{(lookupData as any)[1]}</div>}
                <div style={{ fontSize: 12, color: "#64748b" }}>
                  {URGENCY_CONFIG[(lookupData as any)[2] - 1]?.icon} {URGENCY_CONFIG[(lookupData as any)[2] - 1]?.label} • {formatDistanceToNow(Number((lookupData as any)[3]))}
                </div>
              </div>
            )}
            {lookupData && (lookupData as any)[3] === BigInt(0) && (
              <div style={{ textAlign: "center", color: "#64748b", padding: 20 }}>No beacon found for this address</div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

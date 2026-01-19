// src/pages/student.jsx
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getContract, getSigner } from "../web3/contract";
import {
  getEduVaultPublicKeyBase64,
  decryptEnvelopeLocal,
  getOrCreateStudentKeypair,
} from "../crypto/eduvaultCrypto";

/* ────────────────────────────────────────────────────────────────────────────
   Small helpers (kept minimal, no external deps)
   ──────────────────────────────────────────────────────────────────────────── */
const PROFILE_KEY = "STUDENT_PROFILE_V1";
const REQ_KEY = "EDUVAULT_REQUESTS_V1";   // requests from verifiers (local)
const RESP_KEY = "EDUVAULT_RESPONSES_V1";  // responses by student (local)

const isEthAddress = (a = "") => /^0x[a-fA-F0-9]{40}$/.test(String(a).trim());
const fmtDate = (ts) => (ts ? new Date(ts * 1000).toLocaleString() : "");

const normalizeCiphertext = (enc) => {
  if (!enc) return "";
  if (typeof enc === "string") {
    try { return JSON.stringify(JSON.parse(enc)); } catch { return enc.trim(); }
  }
  if (typeof enc === "object") return JSON.stringify(enc);
  return String(enc);
};

const isMMCipherText = (s) => {
  try {
    const t = typeof s === "string" ? JSON.parse(s) : s;
    return !!(t && t.version === "x25519-xsalsa20-poly1305" && t.nonce && t.ephemPublicKey && t.ciphertext);
  } catch { return false; }
};

const smartCopy = async (text) => {
  try { await navigator.clipboard.writeText(text); return true; }
  catch {
    try {
      const ta = document.createElement("textarea");
      ta.value = text; ta.style.position = "fixed"; ta.style.left = "-9999px";
      document.body.appendChild(ta); ta.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return ok;
    } catch { return false; }
  }
};

const SmallBadge = ({ ok, unknown }) => {
  if (unknown) return <span className="text-xs px-2 py-1 rounded bg-yellow-600/20 text-yellow-300">Unknown</span>;
  return ok
    ? <span className="text-xs px-2 py-1 rounded bg-green-600/20 text-green-300">Valid</span>
    : <span className="text-xs px-2 py-1 rounded bg-red-600/20 text-red-300">Invalid</span>;
};

/* Local request/response “bus” (localStorage) */
const _readAll = (k) => { try { return JSON.parse(localStorage.getItem(k) || "[]"); } catch { return []; } };
const _writeAll = (k, v) => localStorage.setItem(k, JSON.stringify(v));
const _filterRequestsFor = (address) => _readAll(REQ_KEY).filter(r => r.student === (address || "").toLowerCase());
const _removeRequest = (id) => _writeAll(REQ_KEY, _readAll(REQ_KEY).filter(r => r.id !== id));
const _pushResponse = (resp) => _writeAll(RESP_KEY, [..._readAll(RESP_KEY), resp]);

/* ────────────────────────────────────────────────────────────────────────────
   Component
   ──────────────────────────────────────────────────────────────────────────── */
export default function Student() {
  const navigate = useNavigate();

  // Left sidebar navigation
  // dashboard | certs | share | logs | view | profile
  const [active, setActive] = useState("dashboard");

  // Wallet & general UI
  const [addr, setAddr] = useState("");
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState("");

  // Certificates (from chain) + decrypt state
  const [items, setItems] = useState([]);         // [{ certId, encryptedCID, isValid, issuer, uniName, uniContact, issuedAt }]
  const [dec, setDec] = useState({});             // certId -> decrypted CID
  const [decPkg, setDecPkg] = useState({});       // certId -> full JSON package (if any)
  const [sig, setSig] = useState({});             // certId -> personal_sign signature on CID
  const [decBusy, setDecBusy] = useState({});     // certId -> boolean

  // Requests from verifiers (local)
  const [requests, setRequests] = useState([]);
  const [search, setSearch] = useState("");

  // Profile
  const [profile, setProfile] = useState({
    name: "",
    email: "",
    password: "",
    contactNumber: "",
    postalAddress: "",
    avatarDataUrl: "",
  });

  // Share: encryption public key (base64)
  const [encPubKey, setEncPubKey] = useState("");

  // View File
  const [viewFileCID, setViewFileCID] = useState("");

  /* ── Mount: load wallet + certificates + profile ───────────────────────── */
  useEffect(() => {
    (async () => {
      try {
        const signer = await getSigner();
        const a = await signer.getAddress();
        setAddr(a);
        await loadAll(a);
      } catch (e) {
        setMsg(e?.message || "Connect MetaMask.");
      }
      // profile local restore
      try {
        const raw = localStorage.getItem(PROFILE_KEY);
        if (raw) setProfile((p) => ({ ...p, ...JSON.parse(raw) }));
      } catch {}
    })();
  }, []);

  /* ── Watch address: keep local requests list live ──────────────────────── */
  useEffect(() => {
    if (!addr) return;
    const update = () => setRequests(_filterRequestsFor(addr));
    update();
    const onStorage = (e) => { if (e.key === REQ_KEY || e.key === RESP_KEY) update(); };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [addr]);

  /* ── Derived: filter certificates with search ──────────────────────────── */
  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter((it) =>
      String(it.certId).includes(q) ||
      (it.issuer || "").toLowerCase().includes(q) ||
      (it.uniName || "").toLowerCase().includes(q) ||
      (it.encryptedCID || "").toLowerCase().includes(q)
    );
  }, [items, search]);

  /* ── Load certificates from chain (supports multiple ABIs) ─────────────── */
  async function loadAll(a = addr) {
    setLoading(true);
    setMsg("");
    setItems([]); setDec({}); setDecPkg({}); setSig({});
    try {
      const c = await getContract();

      // Newer multi-credential API
      if (typeof c.getCredentialCount === "function" && typeof c.verifyAndGetCIDAt === "function") {
        const count = Number(await c.getCredentialCount(a));
        if (!count) { setMsg("No certificates for this wallet yet."); return; }
        const rows = [];
        for (let i = 0; i < count; i++) {
          const r = await c.verifyAndGetCIDAt(a, i);
          rows.push({
            certId: i,
            encryptedCID: r[0],
            isValid: r[1],
            issuer: r[2],
            uniName: r[3],
            uniContact: r[4],
            issuedAt: Number(r[5] || 0),
          });
        }
        setItems(rows);
        return;
      }

      // Single credential API
      if (typeof c.verifyAndGetCID === "function") {
        const r = await c.verifyAndGetCID(a);
        if (!r[0]) { setMsg("No certificates for this wallet yet."); return; }
        setItems([{
          certId: 0, encryptedCID: r[0], isValid: r[1], issuer: r[2], uniName: r[3], uniContact: r[4], issuedAt: 0,
        }]);
        return;
      }

      // Very old API
      if (typeof c.getEncryptedCID === "function") {
        const r = await c.getEncryptedCID();
        if (!r[0]) { setMsg("No certificates for this wallet yet."); return; }
        setItems([{
          certId: 0, encryptedCID: r[0], isValid: null, issuer: r[1], uniName: "(unknown)", uniContact: "", issuedAt: 0,
        }]);
        return;
      }

      setMsg("ABI mismatch. Update src/abi/EduVault.json.");
    } catch (e) {
      setMsg(e?.error?.message || e.message || "Failed to load certificates.");
    } finally {
      setLoading(false);
    }
  }

  /* ── Actions: decrypt (local first, then MetaMask fallback) ────────────── */
  async function handleDecrypt(certId, encryptedCID) {
    if (decBusy[certId]) return;
    setDecBusy((p) => ({ ...p, [certId]: true }));
    try {
      const ciphertext = normalizeCiphertext(encryptedCID);

      // Try local (EduVault keypair)
      try {
        const plaintext = decryptEnvelopeLocal(ciphertext);
        let cid = plaintext, pkg = null;
        try { const o = JSON.parse(plaintext); if (o && o.cid) { cid = String(o.cid); pkg = o; } } catch {}
        setDec((p) => ({ ...p, [certId]: cid }));
        if (pkg) setDecPkg((p) => ({ ...p, [certId]: pkg }));
        return;
      } catch {}

      // Fallback: MetaMask eth_decrypt
      if (!window.ethereum) throw new Error("MetaMask not found.");
      const [selected] = await window.ethereum.request({ method: "eth_requestAccounts" });
      if (!addr) throw new Error("Connect your wallet first.");
      if (selected.toLowerCase() !== addr.toLowerCase())
        throw new Error(`Switch MetaMask to your student wallet.\nSelected: ${selected}\nExpected: ${addr}`);

      const plaintext = await window.ethereum.request({
        method: "eth_decrypt",
        params: [ciphertext, selected],
      });
      let cid = plaintext, pkg = null;
      try { const o = JSON.parse(plaintext); if (o && o.cid) { cid = String(o.cid); pkg = o; } } catch {}
      setDec((p) => ({ ...p, [certId]: cid }));
      if (pkg) setDecPkg((p) => ({ ...p, [certId]: pkg }));
    } catch (e) {
      const msg = String(e?.message || e);
      alert(
        msg.includes("User denied") || msg.includes("User rejected")
          ? "Decrypt request rejected."
          : "Decrypt failed. If this is a new EduVault credential, ensure you generated your local key and shared its public key with the University."
      );
    } finally {
      setDecBusy((p) => ({ ...p, [certId]: false }));
    }
  }

  async function handleSignCID(certId) {
    try {
      const cid = dec[certId] || "";
      if (!cid) return alert("No CID to sign. Decrypt first.");
      if (!window.ethereum) return alert("MetaMask not found.");
      const [account] = await window.ethereum.request({ method: "eth_requestAccounts" });
      const signature = await window.ethereum.request({
        method: "personal_sign",
        params: [cid, account],
      });
      setSig((prev) => ({ ...prev, [certId]: signature }));
      alert("Signed! Share this signature with the verifier if requested.");
    } catch {
      alert("Signing failed or was rejected.");
    }
  }

  /* ── Share: generate/copy encryption public key ────────────────────────── */
  async function generateAndCopyEncKey() {
    try {
      getOrCreateStudentKeypair(); // ensure exists
      const pubKey = getEduVaultPublicKeyBase64();
      setEncPubKey(pubKey);
      const ok = await smartCopy(pubKey);
      alert(ok ? "Encryption public key copied!" : "Copied to box below — copy manually.");
    } catch {
      alert("Failed to generate your EduVault encryption key.");
    }
  }

  async function shareWithUniversity() {
    if (!addr) return alert("Connect your wallet first.");
    const key = encPubKey || getEduVaultPublicKeyBase64?.() || "";
    if (!key) return alert("Generate/copy your encryption public key first.");

    const text = `EDUVAULT — Student Encryption Details

Student Wallet:
${addr}

Encryption Public Key (base64):
${key}

Use this key to encrypt my credential package.`;
    try {
      if (navigator.share) {
        await navigator.share({ title: "My EduVault Encryption Key", text });
        alert("Shared successfully.");
      } else {
        const mailto = `mailto:?subject=${encodeURIComponent("My EduVault Encryption Key")}&body=${encodeURIComponent(text)}`;
        window.open(mailto, "_self");
      }
    } catch {
      const ok = await smartCopy(text);
      alert(ok ? "Details copied — paste into email/WhatsApp." : "Copy failed — please copy manually.");
    }
  }

  /* ── Requests from verifiers (local flow) ──────────────────────────────── */
  async function respondToRequest(req) {
    const it = items.find((x) => x.certId === req.certId);
    if (!it) return alert("This certificate is not loaded. Click Refresh and try again.");
    const el = document.getElementById(`cert-${req.certId}`);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
    await handleDecrypt(req.certId, it.encryptedCID);
  }

  async function copyDecryptedPackage(certId) {
    const pkg = decPkg[certId];
    if (!pkg) return alert("Decrypt first; the full package will appear, then copy.");
    const ok = await smartCopy(JSON.stringify(pkg));
    alert(ok ? "Package copied!" : "Copy failed.");
  }

  async function doneAndSend(req) {
    let body = decPkg[req.certId] || (dec[req.certId] ? { cid: dec[req.certId] } : null);
    if (!body) { await respondToRequest(req); body = decPkg[req.certId] || (dec[req.certId] ? { cid: dec[req.certId] } : null); }
    if (!body) return alert("Please decrypt first, then press Done & Send again.");

    const resp = {
      id: `${Date.now()}-${(addr || "").toLowerCase()}-${req.certId}`,
      requestId: req.id,
      student: (addr || "").toLowerCase(),
      certId: req.certId,
      package: body,
      createdAt: Date.now(),
    };
    _pushResponse(resp);
    _removeRequest(req.id);
    setRequests(_filterRequestsFor(addr));

    try { await navigator.clipboard.writeText(JSON.stringify(body)); } catch {}
    alert("Sent to verifier inbox (local) and copied to clipboard.");
  }

  function dismissRequest(id) {
    _removeRequest(id);
    setRequests(_filterRequestsFor(addr));
  }

  /* ── Profile helpers ───────────────────────────────────────────────────── */
  function saveProfile() {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
    alert("Profile saved (locally).");
  }

  const walletShort = addr ? `${addr.slice(0, 6)}...${addr.slice(-4)}` : "—";

  /* ────────────────────────────────────────────────────────────────────────
     UI
     ─────────────────────────────────────────────────────────────────────── */
  return (
    <div className="min-h-screen flex relative" style={{ background: "#0f1f3d" }}>
      {/* Sidebar */}
      <div className="w-64 bg-gray-900 p-4 text-white flex flex-col">
        <div className="mb-6">
          <h2 className="text-xl font-bold mb-2">Student Portal</h2>
          {[
            ["dashboard", "Dashboard"],
            ["certs", "Certificates"],
            ["share", "Share Details"],
            ["logs", "Requests & Logs"],
            ["view", "View File"],
            ["profile", "Profile"],
          ].map(([k, label]) => (
            <button
              key={k}
              onClick={() => setActive(k)}
              className={`w-full text-left py-2 px-4 rounded mb-1 ${active === k ? "bg-blue-700" : "hover:bg-gray-800"}`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Bottom-left profile */}
        <div className="mt-auto pt-4 border-t border-gray-800">
          <button
            onClick={() => setActive("profile")}
            className="w-full flex items-center gap-3 p-2 rounded hover:bg-gray-800"
            title="Profile"
          >
            <div className="w-9 h-9 rounded-full bg-gray-700 overflow-hidden flex items-center justify-center">
              {profile.avatarDataUrl ? (
                <img src={profile.avatarDataUrl} alt="avatar" className="w-full h-full object-cover" />
              ) : (
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-gray-300" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zM3 17a7 7 0 1114 0H3z" clipRule="evenodd" />
                </svg>
              )}
            </div>
            <div>
              <div className="text-sm font-medium">{profile.name || "Profile"}</div>
              <div className="text-xs text-white/70">{profile.email || "Update your info"}</div>
            </div>
          </button>
        </div>
      </div>

      {/* Main */}
      <div className="flex-1 p-8 overflow-y-auto">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-white mb-1">EDUVAULT 3.0</h1>
          <p className="text-sm text-gray-300">Decentralized Student Data Wallet</p>
        </div>

        {/* DASHBOARD */}
        {active === "dashboard" && (
          <>
            <h2 className="text-2xl font-bold text-white mb-4">Welcome to Student Portal</h2>
            <div className="grid gap-4 md:grid-cols-3 mb-8">
              <div className="bg-gray-800 p-4 rounded">
                <div className="text-gray-300">Certificates Loaded</div>
                <div className="text-2xl text-white font-bold">{items.length}</div>
              </div>
              <div className="bg-gray-800 p-4 rounded">
                <div className="text-gray-300">Pending Requests</div>
                <div className="text-2xl text-white font-bold">{requests.length}</div>
              </div>
              <div className="bg-gray-800 p-4 rounded">
                <div className="text-gray-300">Wallet</div>
                <div className="text-xl text-white font-bold">{walletShort}</div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button onClick={() => setActive("certs")} className="bg-cyan-600 hover:bg-cyan-500 text-white px-4 py-2 rounded">
                Manage Certificates
              </button>
              <button onClick={() => setActive("share")} className="bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2 rounded">
                Share Details
              </button>
              <button onClick={() => setActive("logs")} className="bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2 rounded">
                Requests & Logs
              </button>
              <button onClick={() => setActive("profile")} className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded">
                Profile
              </button>
            </div>
          </>
        )}

        {/* CERTIFICATES */}
        {active === "certs" && (
          <div className="mb-8">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xl font-bold text-white">Certificates</h3>
              <div className="flex gap-2">
                <input
                  placeholder="Search certs / issuer / CID…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="bg-gray-700 text-white rounded px-2 py-1"
                />
                <button onClick={() => loadAll()} className="text-sm bg-gray-700 hover:bg-gray-600 text-white px-3 py-1 rounded">
                  Refresh
                </button>
              </div>
            </div>

            <div className="bg-gray-800 p-6 rounded">
              {loading && <div className="text-gray-300">Loading…</div>}
              {!loading && msg && <div className="text-gray-300">{msg}</div>}

              {!loading && filteredItems.length > 0 && (
                <div className="space-y-4">
                  {filteredItems.map((it) => {
                    const decrypted = dec[it.certId] || "";
                    const pkg = decPkg[it.certId];
                    const signature = sig[it.certId] || "";
                    const cipherIsJSON = isMMCipherText(normalizeCiphertext(it.encryptedCID));
                    const hasReq = requests.some((r) => r.certId === it.certId);

                    return (
                      <div
                        key={it.certId}
                        id={`cert-${it.certId}`}
                        className={`bg-gray-900 p-4 rounded text-sm ${hasReq ? "ring-2 ring-purple-500" : ""}`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="text-white font-medium">
                            Certificate #{it.certId + 1}
                            {hasReq && <span className="ml-2 text-xs text-purple-300">requested</span>}
                          </div>
                          <div className="flex items-center gap-2">
                            {it.isValid === null ? <SmallBadge unknown /> : <SmallBadge ok={!!it.isValid} />}
                            {it.issuedAt ? <span className="text-xs text-gray-400">Issued: {fmtDate(it.issuedAt)}</span> : null}
                          </div>
                        </div>

                        <div className="mt-2">
                          <span className="text-white font-medium">Encrypted CID: </span>
                          <span className="text-gray-300 break-all">{it.encryptedCID}</span>
                        </div>
                        <div className="mt-1">
                          <span className="text-white font-medium">Issuer: </span>
                          <span className="text-gray-300 break-all">{it.issuer}</span>
                        </div>
                        <div className="mt-1">
                          <span className="text-white font-medium">University: </span>
                          <span className="text-gray-300">
                            {it.uniName || "(unknown)"} {it.uniContact ? ` — ${it.uniContact}` : ""}
                          </span>
                        </div>

                        <div className="flex flex-wrap gap-2 pt-3">
                          <button
                            onClick={() => handleDecrypt(it.certId, it.encryptedCID)}
                            disabled={!!decBusy[it.certId] || !cipherIsJSON}
                            className={`text-white px-3 py-2 rounded ${
                              cipherIsJSON
                                ? "bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60"
                                : "bg-indigo-600/30 cursor-not-allowed opacity-60"
                            }`}
                            title={cipherIsJSON ? "" : "Legacy format; ask university to re-issue"}
                          >
                            {decBusy[it.certId] ? "Decrypting…" : "Decrypt"}
                          </button>

                          <button
                            onClick={() => smartCopy(it.encryptedCID).then(ok => alert(ok ? "Copied!" : "Copy failed"))}
                            className="bg-gray-700 hover:bg-gray-600 text-white px-3 py-2 rounded"
                          >
                            Copy Encrypted CID
                          </button>

                          <button
                            onClick={async () => {
                              if (!decrypted) return alert("No decrypted value. Decrypt first.");
                              const ok = await smartCopy(decrypted);
                              alert(ok ? "Copied!" : "Copy failed — copy manually from below.");
                            }}
                            className="bg-gray-700 hover:bg-gray-600 text-white px-3 py-2 rounded"
                          >
                            Copy Decrypted
                          </button>

                          <button
                            onClick={() => handleSignCID(it.certId)}
                            className="bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-2 rounded"
                            disabled={!decrypted}
                            title={!decrypted ? "Decrypt first" : ""}
                          >
                            Sign CID
                          </button>

                          <button
                            onClick={() => navigate("/view_file", { state: { cid: decrypted } })}
                            className="bg-green-600 hover:bg-green-700 text-white px-3 py-2 rounded"
                            disabled={!decrypted}
                            title={!decrypted ? "Decrypt to reveal CID" : ""}
                          >
                            View File
                          </button>

                          {pkg && (
                            <button
                              onClick={() => copyDecryptedPackage(it.certId)}
                              className="bg-purple-600 hover:bg-purple-500 text-white px-3 py-2 rounded"
                              title="Copy full decrypted package (JSON)"
                            >
                              Copy Package
                            </button>
                          )}
                        </div>

                        {decrypted && (
                          <div className="text-gray-200 mt-2 space-y-1">
                            <div>
                              <span className="text-white font-medium">Decrypted CID: </span>
                              <span className="break-all">{decrypted}</span>
                            </div>
                            {pkg && (
                              <div>
                                <span className="text-white font-medium">Decrypted Package (JSON): </span>
                                <span className="break-all">{JSON.stringify(pkg)}</span>
                              </div>
                            )}
                          </div>
                        )}

                        {signature && (
                          <div className="text-gray-200 mt-2">
                            <span className="text-white font-medium">Signature (personal_sign on CID): </span>
                            <span className="break-all">{signature}</span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* SHARE DETAILS */}
        {active === "share" && (
          <div className="mb-10">
            <h2 className="text-xl font-bold text-white mb-4">Share Your Details with University</h2>
            <div className="bg-gray-800 p-6 rounded space-y-4">
              <div className="text-sm text-white/80">
                Generate your <b>EduVault encryption public key</b>, copy it, and share it with the University along with your wallet address so they can encrypt credentials for you.
              </div>
              <div className="flex flex-wrap gap-2">
                <button onClick={generateAndCopyEncKey} className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded">
                  Generate / Copy Encryption Key
                </button>
                <button onClick={shareWithUniversity} className="bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2 rounded">
                  Share with University
                </button>
              </div>
              <div>
                <div className="text-xs text-gray-300 mb-1">Your Encryption Public Key (base64)</div>
                <textarea
                  readOnly
                  rows={4}
                  value={encPubKey}
                  placeholder="Click 'Generate / Copy Encryption Key' to fill…"
                  className="w-full bg-gray-700 text-gray-100 text-xs p-2 rounded break-all"
                />
              </div>
              <div className="text-xs text-white/70">
                Wallet: <span className="font-mono">{addr || "(connect wallet)"}</span>
              </div>
            </div>
          </div>
        )}

        {/* REQUESTS & LOGS */}
        {active === "logs" && (
          <div className="mb-10">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-white">Requests from Verifiers</h2>
              <button onClick={() => setRequests(_filterRequestsFor(addr))} className="text-sm bg-gray-700 hover:bg-gray-600 text-white px-3 py-1 rounded">
                Refresh
              </button>
            </div>

            <div className="bg-gray-800 p-6 rounded">
              {requests.length === 0 ? (
                <div className="text-sm text-gray-300">No requests yet.</div>
              ) : (
                <div className="space-y-3">
                  {requests.map((r) => (
                    <div key={r.id} className="bg-gray-900 rounded p-3">
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <div className="text-sm text-gray-200">Certificate #{r.certId + 1}</div>
                          <div className="text-xs text-gray-400">
                            From: {r.requester || "Verifier"} • {new Date(r.createdAt).toLocaleString()}
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <button onClick={() => respondToRequest(r)} className="bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1 rounded">
                            Open & Decrypt
                          </button>
                          <button onClick={() => copyDecryptedPackage(r.certId)} className="bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-1 rounded">
                            Copy Package
                          </button>
                          <button onClick={() => doneAndSend(r)} className="bg-purple-600 hover:bg-purple-500 text-white px-3 py-1 rounded" title="Copy JSON and send to verifier inbox">
                            Done & Send
                          </button>
                          <button onClick={() => dismissRequest(r.id)} className="bg-gray-700 hover:bg-gray-600 text-white px-3 py-1 rounded">
                            Dismiss
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="text-xs text-gray-400 mt-3">
                Tip: “Done &amp; Send” copies your JSON and drops it into the verifier’s local inbox; they can paste it into their validator.
              </div>
            </div>
          </div>
        )}

        {/* VIEW FILE */}
        {active === "view" && (
          <div>
            <h2 className="text-xl font-bold text-white mb-4">View File</h2>
            <div className="bg-gray-800 p-6 rounded">
              <div className="space-y-4">
                <div>
                  <label className="block text-white mb-2">CID</label>
                  <input
                    type="text"
                    value={viewFileCID}
                    onChange={(e) => setViewFileCID(e.target.value)}
                    className="w-full p-2 rounded bg-gray-700 text-white"
                  />
                </div>
                <div>
                  <button
                    onClick={() => navigate("/view_file", { state: { cid: viewFileCID } })}
                    className="bg-green-600 hover:bg-green-700 text-white px-3 py-2 rounded"
                  >
                    View File
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* PROFILE */}
        {active === "profile" && (
          <div className="mb-12">
            <h2 className="text-xl font-bold text-white mb-4">Profile</h2>
            <div className="bg-gray-800 p-6 rounded grid md:grid-cols-3 gap-6">
              <div className="col-span-1">
                <div className="w-32 h-32 rounded-full bg-gray-700 overflow-hidden">
                  {profile.avatarDataUrl ? (
                    <img src={profile.avatarDataUrl} alt="avatar" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-white/60">No photo</div>
                  )}
                </div>
                <label className="mt-3 inline-block bg-gray-700 hover:bg-gray-600 text-white text-sm px-3 py-1 rounded cursor-pointer">
                  Upload Photo
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0]; if (!f) return;
                      const reader = new FileReader();
                      reader.onload = () => setProfile((p) => ({ ...p, avatarDataUrl: reader.result }));
                      reader.readAsDataURL(f);
                    }}
                  />
                </label>
              </div>

              <div className="col-span-2 space-y-3">
                <div>
                  <label className="block text-white mb-1 text-sm">Name</label>
                  <input
                    value={profile.name}
                    onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))}
                    className="w-full p-2 rounded bg-gray-700 text-white"
                  />
                </div>

                <div>
                  <label className="block text-white mb-1 text-sm">Gmail</label>
                  <input
                    type="email"
                    value={profile.email}
                    onChange={(e) => setProfile((p) => ({ ...p, email: e.target.value }))}
                    className="w-full p-2 rounded bg-gray-700 text-white"
                    placeholder="you@gmail.com"
                  />
                </div>

                <div className="grid md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-white mb-1 text-sm">Change Password</label>
                    <input
                      type="password"
                      value={profile.password}
                      onChange={(e) => setProfile((p) => ({ ...p, password: e.target.value }))}
                      className="w-full p-2 rounded bg-gray-700 text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-white mb-1 text-sm">Contact Number</label>
                    <input
                      value={profile.contactNumber}
                      onChange={(e) => setProfile((p) => ({ ...p, contactNumber: e.target.value }))}
                      className="w-full p-2 rounded bg-gray-700 text-white"
                      placeholder="+92-xxx-xxxxxxx"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-white mb-1 text-sm">Postal Address</label>
                  <input
                    value={profile.postalAddress}
                    onChange={(e) => setProfile((p) => ({ ...p, postalAddress: e.target.value }))}
                    className="w-full p-2 rounded bg-gray-700 text-white"
                    placeholder="Street, City, Region"
                  />
                </div>

                <div>
                  <label className="block text-white mb-1 text-sm">Wallet Address</label>
                  <div className="flex gap-2">
                    <input value={addr} readOnly className="w-full p-2 rounded bg-gray-700 text-white font-mono" />
                    <button
                      onClick={() => smartCopy(addr).then(ok => alert(ok ? "Copied!" : "Copy failed"))}
                      className="bg-gray-700 hover:bg-gray-600 text-white px-3 rounded"
                    >
                      Copy
                    </button>
                  </div>
                </div>

                <div className="pt-2">
                  <button onClick={saveProfile} className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded">
                    Save Profile
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Shared status line */}
        {(loading || msg) && active !== "certs" && (
          <div className="mt-4 text-sm text-gray-300">{loading ? "Loading…" : msg}</div>
        )}
      </div>
    </div>
  );
}

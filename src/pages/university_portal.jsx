// src/pages/university_portal.jsx
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

import IpfsStorage from "./ipfs_storage";                  // modal (unchanged)
import { getContract, getSigner } from "../web3/contract"; // web3 helpers
import { storeCredentialRaw } from "../storeCredential";   // EIP-712 signer + tx
import { encryptForEduVault } from "../crypto/eduvaultCrypto"; // x25519-xsalsa20-poly1305

// Pinata endpoints
const PIN_FILE_URL = "https://api.pinata.cloud/pinning/pinFileToIPFS";
const PIN_JSON_URL = "https://api.pinata.cloud/pinning/pinJSONToIPFS";

// Local storage keys
const PROFILE_KEY = "UNI_PROFILE_V1";
const LOCAL_HISTORY_KEY = "UNI_ISSUE_HISTORY_V1";

// Tiny helpers
const isEthAddress = (a = "") => /^0x[a-fA-F0-9]{40}$/.test(String(a).trim());
const copyText = async (t) => {
  try { await navigator.clipboard.writeText(t); alert("Copied"); }
  catch { alert(t); }
};

// Build the signed plaintext package the student will decrypt
async function buildPlaintext({ cid, studentAddr }) {
  const signer = await getSigner();
  const issuer = await signer.getAddress();
  const issuedAt = Math.floor(Date.now() / 1000);
  const uniSigOnCID = await signer.signMessage(`EDUVAULT:CID:${cid}`);
  return JSON.stringify({ cid, student: studentAddr, issuer, issuedAt, uniSigOnCID });
}

export default function UniversityPortal() {
  const navigate = useNavigate();

  // ───────────────────────── Navigation (left sidebar) ─────────────────────────
  // dashboard | issue | upload | history | view | profile
  const [active, setActive] = useState("dashboard");

  // ───────────────────────── Identity (authorization badge) ────────────────────
  const [myAddress, setMyAddress] = useState("");
  const [uniInfo, setUniInfo] = useState({
    isWhitelisted: false,
    name: "",
    contact: "",
    loaded: false,
  });

  // ───────────────────────── UI status / overlay ───────────────────────────────
  const [status, setStatus] = useState("");
  const [showIpfs, setShowIpfs] = useState(false);

  // ───────────────────────── Upload to IPFS (metadata) ─────────────────────────
  const [selectedFile, setSelectedFile] = useState(null);
  const [imageCID, setImageCID] = useState("");
  const [metaCID, setMetaCID] = useState("");

  const [uploadForm, setUploadForm] = useState({
    studentName: "",
    publicAddress: "",
    degreeDetails: "",
    issueDate: "",
  });

  // ───────────────────────── Issue Credentials (encrypt + store) ───────────────
  const [issueForm, setIssueForm] = useState({
    studentAddress: "",
    studentEncKeyBase64: "",
    cidFromIPFS: "",
  });
  const [busyIssue, setBusyIssue] = useState(false);
  const [previewPlain, setPreviewPlain] = useState("");
  const [previewCipher, setPreviewCipher] = useState("");
  const [txHash, setTxHash] = useState("");
  const [certId, setCertId] = useState(null);

  // ───────────────────────── History & Verification ────────────────────────────
  const [searchTerm, setSearchTerm] = useState("");
  const [localHistory, setLocalHistory] = useState([]); // local log (uploads + issues)
  const [chainHistory, setChainHistory] = useState([]); // on-chain events by this university
  const [loadingChain, setLoadingChain] = useState(false);
  const mergedHistory = useMemo(() => {
    // simple merge: latest first; on-chain takes precedence if same CID+student
    const sig = (r) => `${(r.cid||"").toLowerCase()}::${(r.student||"").toLowerCase()}`;
    const map = new Map();
    [...localHistory, ...chainHistory].forEach((r) => map.set(sig(r), r));
    const rows = Array.from(map.values());
    rows.sort((a,b) => (b.time||0) - (a.time||0));
    return rows;
  }, [localHistory, chainHistory]);

  // ───────────────────────── View File ─────────────────────────────────────────
  const [viewFileCID, setViewFileCID] = useState("");

  // ───────────────────────── Profile ───────────────────────────────────────────
  const [profile, setProfile] = useState({
    name: "",
    email: "",
    password: "",
    role: "University",
    avatarDataUrl: "",
  });

  // ───────────────────────── Bootstrapping ─────────────────────────────────────
  useEffect(() => {
    (async () => {
      try {
        const signer = await getSigner();
        const addr = await signer.getAddress();
        setMyAddress(addr);

        const c = await getContract();
        const res = await c.universities(addr); // (bool isWhitelisted, string name, string contact)
        setUniInfo({
          isWhitelisted: res.isWhitelisted ?? res[0],
          name: (res.name ?? res[1]) || "",
          contact: (res.contact ?? res[2]) || "",
          loaded: true,
        });
      } catch (e) {
        console.error("Failed to load university info:", e);
        setUniInfo((p) => ({ ...p, loaded: true }));
      }

      // restore profile + local history
      try {
        const rawP = localStorage.getItem(PROFILE_KEY);
        if (rawP) setProfile((p) => ({ ...p, ...JSON.parse(rawP) }));
      } catch {}
      try {
        const rawH = localStorage.getItem(LOCAL_HISTORY_KEY);
        if (rawH) setLocalHistory(JSON.parse(rawH));
      } catch {}
    })();
  }, []);

  // Keep wallet address visible in profile card
  const walletShort = myAddress ? `${myAddress.slice(0, 6)}...${myAddress.slice(-4)}` : "—";

// Refresh university info
  const refreshUniInfo = async () => {
    try {
      setStatus("Refreshing university info...");
      const c = await getContract();
      const res = await c.universities(myAddress);
      setUniInfo({
        isWhitelisted: res.isWhitelisted ?? res[0],
        name: (res.name ?? res[1]) || "",
        contact: (res.contact ?? res[2]) || "",
        loaded: true,
      });
      setStatus("University info refreshed ✅");
    } catch (e) {
      console.error(e);
      setStatus("Failed to refresh university info");
    }
  };

  // ───────────────────────── Actions: upload to IPFS ───────────────────────────
  const handleUploadToIPFS = async () => {
    try {
      if (!selectedFile) return alert("Please select a certificate file.");
      if (!isEthAddress(uploadForm.publicAddress)) return alert("Enter valid student address (0x…).");

      const token = import.meta.env.VITE_PINATA_JWT;
      if (!token) return alert("Missing VITE_PINATA_JWT in .env");

      setStatus("Uploading file to IPFS…");
      const imageForm = new FormData();
      imageForm.append("file", selectedFile);
      imageForm.append("pinataMetadata", JSON.stringify({ name: selectedFile.name || "certificate" }));
      imageForm.append("pinataOptions", JSON.stringify({ cidVersion: 1 }));

      const imgRes = await axios.post(PIN_FILE_URL, imageForm, {
        headers: { Authorization: `Bearer ${token}` },
        maxBodyLength: Infinity,
      });
      const imgCID = imgRes?.data?.IpfsHash;
      if (!imgCID) throw new Error("Pinata did not return IpfsHash for file.");
      setImageCID(imgCID);

      setStatus("Uploading metadata to IPFS…");
      const metadata = {
        studentName: uploadForm.studentName,
        publicKey: uploadForm.publicAddress,
        degreeDetails: uploadForm.degreeDetails,
        issueDate: uploadForm.issueDate,
        certificateImage: `https://gateway.pinata.cloud/ipfs/${imgCID}`,
      };

      const jsonRes = await axios.post(
        PIN_JSON_URL,
        {
          pinataContent: metadata,
          pinataMetadata: { name: "EduVaultMeta.json" },
          pinataOptions: { cidVersion: 1 },
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const meta = jsonRes?.data?.IpfsHash;
      if (!meta) throw new Error("Pinata did not return IpfsHash for metadata.");
      setMetaCID(meta);

      // autofill Issue form
      setIssueForm({
        studentAddress: uploadForm.publicAddress,
        studentEncKeyBase64: "",
        cidFromIPFS: meta,
      });

      // log locally
      const row = {
        id: Date.now(),
        time: Date.now()/1000,
        type: "upload",
        name: uploadForm.studentName || "(Unnamed)",
        student: uploadForm.publicAddress,
        cid: meta,
        status: "Uploaded",
      };
      const next = [...localHistory, row];
      setLocalHistory(next);
      localStorage.setItem(LOCAL_HISTORY_KEY, JSON.stringify(next));

      setShowIpfs(true);
      setStatus(`Uploaded ✅  image: ${imgCID}  |  metadata: ${meta}`);
    } catch (err) {
      console.error("IPFS upload failed:", err?.response?.data || err.message);
      setStatus("Upload failed. Check console for details.");
      alert("Upload failed. Check console for details.");
    }
  };

  // ───────────────────────── Actions: issue credentials ────────────────────────
  const handleIssue = async () => {
    setStatus("");
    setPreviewPlain("");
    setPreviewCipher("");
    setTxHash("");
    setCertId(null);
    setBusyIssue(true);
    try {
      const studentAddr = (issueForm.studentAddress || "").trim();
      const studentEncKey = (issueForm.studentEncKeyBase64 || "").trim();
      const cid = (issueForm.cidFromIPFS || metaCID || "").trim();

      if (!isEthAddress(studentAddr)) throw new Error("Enter a valid student wallet address (0x…).");
      if (!studentEncKey) throw new Error("Paste student's ENCRYPTION public key (base64).");
      if (!cid) throw new Error("Provide a valid IPFS CID (metadata).");

      // 1) plaintext package
      setStatus("Building plaintext package…");
      const plaintext = await buildPlaintext({ cid, studentAddr });
      setPreviewPlain(plaintext);

      // 2) encrypt for student (EduVault scheme)
      setStatus("Encrypting for student…");
      const ciphertextJSON = encryptForEduVault(studentEncKey, plaintext);
      setPreviewCipher(ciphertextJSON);

      // 3) store EXACT ciphertext on-chain (EIP-712)
      setStatus("Signing & sending transaction…");
      const res = await storeCredentialRaw(studentAddr, ciphertextJSON);
      setTxHash(res.txHash);
      setCertId(res.certId ?? null);
      setStatus(`✅ Issued on-chain${res.certId !== null ? ` · certId=${res.certId}` : ""}`);

      // log locally
      const row = {
        id: Date.now(),
        time: Date.now()/1000,
        type: "issue",
        student: studentAddr,
        cid,
        status: "Issued",
        tx: res.txHash,
        certId: res.certId ?? undefined,
      };
      const next = [row, ...localHistory];
      setLocalHistory(next);
      localStorage.setItem(LOCAL_HISTORY_KEY, JSON.stringify(next));
    } catch (e) {
      console.error(e);
      setStatus(`❌ ${e?.reason || e?.message || String(e)}`);
    } finally {
      setBusyIssue(false);
    }
  };

  // ───────────────────────── Actions: on-chain history by this uni ────────────
  const loadChainHistory = async () => {
    if (!myAddress) return;
    setLoadingChain(true);
    setStatus("Loading on-chain records…");
    try {
      const c = await getContract();
      const logs = await c.queryFilter(c.filters.CredentialStored(), 0, "latest");
      const signer = await getSigner();
      const provider = signer.provider;

      const rows = await Promise.all(
        logs
          .filter((log) => {
            // log.args: (student, issuer, certId, encryptedCID, ...)
            const issuer = String(log.args?.issuer || log.args?.[1] || "").toLowerCase();
            return issuer === myAddress.toLowerCase();
          })
          .map(async (log) => {
            const student = String(log.args?.student || log.args?.[0] || "");
            const issuer  = String(log.args?.issuer  || log.args?.[1] || "");
            const certIdN = Number(log.args?.certId || log.args?.[2] || 0);
            const encCID  = String(log.args?.encryptedCID || log.args?.[3] || "");
            let timestamp = 0;
            try {
              const blk = await provider.getBlock(log.blockNumber);
              timestamp = blk?.timestamp ? Number(blk.timestamp) : 0;
            } catch {}
            return {
              id: `${log.transactionHash}-${certIdN}`,
              time: timestamp,
              type: "issue",
              student,
              issuer,
              certId: certIdN,
              encryptedCID: encCID,
              status: "On-chain",
              tx: log.transactionHash,
            };
          })
      );

      rows.sort((a,b) => (b.time||0) - (a.time||0));
      setChainHistory(rows);
      setStatus(`Loaded ${rows.length} on-chain record(s).`);
    } catch (e) {
      console.error(e);
      setStatus("Failed to load on-chain history.");
    } finally {
      setLoadingChain(false);
    }
  };

  // ───────────────────────── UI: small pieces ─────────────────────────────────
  const StatCard = ({ label, value }) => (
    <div className="bg-gray-800 p-4 rounded">
      <div className="text-gray-300 mb-1">{label}</div>
      <div className="text-2xl text-white font-bold">{value}</div>
    </div>
  );

  const filteredHistory = mergedHistory.filter((r) => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return true;
    return (
      (r.name || "").toLowerCase().includes(q) ||
      (r.student || "").toLowerCase().includes(q) ||
      (r.cid || "").toLowerCase().includes(q) ||
      (r.tx || "").toLowerCase().includes(q)
    );
  });

  // ───────────────────────── Render ────────────────────────────────────────────
  return (
    <div className="min-h-screen flex relative" style={{ backgroundColor: "#1a2c5b" }}>
      {/* Sidebar */}
      <div className="w-64 bg-gray-900 p-4 text-white flex flex-col">
        <div className="mb-6">
          <h2 className="text-xl font-bold mb-2">University Portal</h2>
          {[
            ["dashboard", "Dashboard"],
            ["issue", "Issue Credentials"],
            ["upload", "Upload to IPFS"],
            ["history", "History & Verification"],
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

        {/* Bottom-left profile button */}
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
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-white mb-1">EDUVAULT 3.0</h1>
          <p className="text-sm text-gray-300">Decentralized Student Data Wallet</p>
        </div>

        {/* Identity badge */}
        <div className="mb-6">
          <div className="flex flex-wrap items-center gap-2 text-sm">
            {uniInfo.loaded ? (
              uniInfo.isWhitelisted ? (
                <>
                  <span className="inline-flex items-center gap-2 bg-green-600/20 text-green-200 px-3 py-1 rounded-full">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                      <path d="M20 6L9 17l-5-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    <b>Authorized University</b>
                  </span>
                  <span className="text-white/90"><b>Wallet:</b> {myAddress}</span>
                  {uniInfo.name && <span className="text-white/90"><b>Name:</b> {uniInfo.name}</span>}
                  {uniInfo.contact && <span className="text-white/70"><b>Contact:</b> {uniInfo.contact}</span>}
                  <button onClick={refreshUniInfo} className="ml-2 text-xs bg-gray-700 hover:bg-gray-600 text-white px-2 py-1 rounded">Refresh</button>
                </>
              ) : (
                <>
                  <span className="inline-flex items-center gap-2 bg-red-600/20 text-red-200 px-3 py-1 rounded-full">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                      <path d="M18 6L6 18M6 6l12 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    <b>Not Authorized</b>
                  </span>
                  <span className="text-white/90"><b>Wallet:</b> {myAddress || "(connect wallet)"}</span>
                  <button onClick={refreshUniInfo} className="ml-2 text-xs bg-gray-700 hover:bg-gray-600 text-white px-2 py-1 rounded">Refresh</button>
                </>
              )
            ) : (
              <span className="text-white/70">Checking whitelist…</span>
            )}
          </div>
        </div>

        {/* Status line */}
        {status && (
          <div className="mb-6 rounded bg-slate-800/60 p-3 text-sm border border-slate-700">
            {busyIssue || loadingChain ? "⏳ " : ""}{status}
            {txHash && (
              <div className="mt-1 text-xs text-slate-400 break-all">
                Tx: {txHash} {certId !== null ? `· certId: ${certId}` : ""}
              </div>
            )}
          </div>
        )}

        {/* Dashboard */}
        {active === "dashboard" && (
          <>
            <div className="grid gap-4 md:grid-cols-3 mb-8">
              <StatCard label="Local Uploads / Issues" value={localHistory.length} />
              <StatCard label="On-chain (by this University)" value={chainHistory.length || "—"} />
              <StatCard
                label="Pending (local)"
                value={localHistory.filter((r) => r.status === "Uploaded").length}
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <button onClick={() => setActive("upload")} className="bg-cyan-600 hover:bg-cyan-500 text-white px-4 py-2 rounded">
                Upload to IPFS
              </button>
              <button onClick={() => setActive("issue")} className="bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2 rounded">
                Issue Credentials
              </button>
              <button onClick={() => { setActive("history"); loadChainHistory(); }} className="bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2 rounded">
                History & Verification
              </button>
            </div>
          </>
        )}

        {/* Upload to IPFS */}
        {active === "upload" && (
          <div className="mb-10">
            <h2 className="text-xl font-bold text-white mb-4">Upload Credentials</h2>
            <div className="bg-gray-800 p-6 rounded grid grid-cols-1 gap-4">
              <label className="block text-white">
                Student Name
                <input
                  type="text"
                  name="studentName"
                  value={uploadForm.studentName}
                  onChange={(e) => setUploadForm((p) => ({ ...p, studentName: e.target.value }))}
                  className="w-full p-2 rounded bg-gray-700 text-white mt-1"
                />
              </label>
              <label className="block text-white">
                Student Wallet (0x…)
                <input
                  type="text"
                  name="publicAddress"
                  value={uploadForm.publicAddress}
                  onChange={(e) => setUploadForm((p) => ({ ...p, publicAddress: e.target.value }))}
                  className="w-full p-2 rounded bg-gray-700 text-white mt-1"
                />
              </label>
              <label className="block text-white">
                Degree Details
                <input
                  type="text"
                  name="degreeDetails"
                  value={uploadForm.degreeDetails}
                  onChange={(e) => setUploadForm((p) => ({ ...p, degreeDetails: e.target.value }))}
                  className="w-full p-2 rounded bg-gray-700 text-white mt-1"
                />
              </label>
              <label className="block text-white">
                Issue Date
                <input
                  type="date"
                  name="issueDate"
                  value={uploadForm.issueDate}
                  onChange={(e) => setUploadForm((p) => ({ ...p, issueDate: e.target.value }))}
                  className="w-full p-2 rounded bg-gray-700 text-white mt-1"
                />
              </label>

              <div className="flex items-center justify-between">
                <div>
                  <span className="text-white mr-2">File:</span>
                  <span className="text-gray-300">{selectedFile ? selectedFile.name : "No file chosen"}</span>
                </div>
                <div className="flex space-x-2">
                  <input type="file" id="credential-file" onChange={(e) => setSelectedFile(e.target.files?.[0] || null)} className="hidden" />
                  <label htmlFor="credential-file" className="bg-gray-700 hover:bg-gray-600 text-white py-2 px-4 rounded cursor-pointer">
                    Choose File
                  </label>
                  <button onClick={handleUploadToIPFS} className="bg-green-600 hover:bg-green-700 text-white py-2 px-4 rounded">
                    Upload to IPFS
                  </button>
                </div>
              </div>
            </div>

            {/* CIDs quick view */}
            {(imageCID || metaCID) && (
              <div className="mt-4 grid gap-3 md:grid-cols-2">
                {imageCID && (
                  <div className="text-sm bg-gray-100 p-3 rounded">
                    <div><b>Image CID:</b> {imageCID}</div>
                    <a href={`https://gateway.pinata.cloud/ipfs/${imageCID}`} target="_blank" rel="noreferrer" className="text-blue-600 underline">
                      View Image
                    </a>
                  </div>
                )}
                {metaCID && (
                  <div className="text-sm bg-gray-100 p-3 rounded">
                    <div><b>Metadata CID:</b> {metaCID}</div>
                    <a href={`https://gateway.pinata.cloud/ipfs/${metaCID}`} target="_blank" rel="noreferrer" className="text-blue-600 underline">
                      View Metadata
                    </a>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Issue Credentials */}
        {active === "issue" && (
          <div className="mb-10">
            <h2 className="text-xl font-bold text-white mb-4">Issue Credentials</h2>
            <div className="bg-gray-800 p-6 rounded grid md:grid-cols-2 gap-6">
              {/* Left: inputs */}
              <div className="space-y-4">
                <label className="block text-white">
                  Student Wallet (0x…)
                  <input
                    value={issueForm.studentAddress}
                    onChange={(e) => setIssueForm((p) => ({ ...p, studentAddress: e.target.value }))}
                    placeholder="0x…"
                    className="mt-1 w-full p-2 rounded bg-gray-700 text-white"
                  />
                </label>
                <label className="block text-white">
                  Student Encryption Public Key (base64)
                  <textarea
                    rows={4}
                    value={issueForm.studentEncKeyBase64}
                    onChange={(e) => setIssueForm((p) => ({ ...p, studentEncKeyBase64: e.target.value }))}
                    placeholder="Paste result of eth_getEncryptionPublicKey"
                    className="mt-1 w-full p-2 rounded bg-gray-700 text-white"
                  />
                </label>
                <label className="block text-white">
                  IPFS Metadata CID (Qm… / bafk…)
                  <input
                    value={issueForm.cidFromIPFS}
                    onChange={(e) => setIssueForm((p) => ({ ...p, cidFromIPFS: e.target.value }))}
                    placeholder="Qm… / bafk…"
                    className="mt-1 w-full p-2 rounded bg-gray-700 text-white"
                  />
                </label>
                <div className="flex gap-2">
                  <button onClick={handleIssue} disabled={busyIssue} className="bg-emerald-600 hover:bg-emerald-500 px-4 py-2 rounded disabled:opacity-60">
                    {busyIssue ? "Issuing…" : "Encrypt + Sign + Store"}
                  </button>
                  {previewCipher && (
                    <button onClick={() => copyText(previewCipher)} className="bg-gray-700 hover:bg-gray-600 px-3 py-2 rounded">
                      Copy Ciphertext
                    </button>
                  )}
                </div>
              </div>

              {/* Right: previews */}
              <div className="space-y-4">
                <div>
                  <div className="text-sm text-slate-400 mb-1">Plaintext package (preview)</div>
                  <textarea readOnly rows={6} value={previewPlain} className="w-full bg-slate-800 border border-slate-700 rounded px-3 py-2" />
                </div>
                <div>
                  <div className="text-sm text-slate-400 mb-1">Encrypted JSON (stored on-chain)</div>
                  <textarea readOnly rows={6} value={previewCipher} className="w-full bg-slate-800 border border-slate-700 rounded px-3 py-2" />
                  <div className="text-xs text-slate-400 mt-1">
                    Should include <code>"version":"x25519-xsalsa20-poly1305"</code>.
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* History & Verification */}
        {active === "history" && (
          <div className="mb-16">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-white">History & Verification</h2>
              <div className="flex gap-2">
                <button onClick={loadChainHistory} disabled={loadingChain} className="bg-indigo-600 hover:bg-indigo-500 text-white py-2 px-4 rounded disabled:opacity-50">
                  {loadingChain ? "Loading…" : "Load On-chain Records"}
                </button>
              </div>
            </div>

            <input
              type="text"
              placeholder="Search by name / student / CID / tx…"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full p-2 rounded bg-gray-700 text-white mb-4"
            />

            <div className="bg-gray-800 rounded overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-700 text-white">
                    <th className="py-2 px-3 text-left">Time</th>
                    <th className="py-2 px-3 text-left">Type</th>
                    <th className="py-2 px-3 text-left">Student</th>
                    <th className="py-2 px-3 text-left">CID</th>
                    <th className="py-2 px-3 text-left">Tx</th>
                    <th className="py-2 px-3 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredHistory.length === 0 ? (
                    <tr><td className="py-4 px-3 text-white/70" colSpan={6}>No records yet.</td></tr>
                  ) : (
                    filteredHistory.map((r) => (
                      <tr key={r.id} className="border-t border-gray-700 text-white">
                        <td className="py-2 px-3">{r.time ? new Date(r.time * 1000).toLocaleString() : "—"}</td>
                        <td className="py-2 px-3">{r.type || "—"}</td>
                        <td className="py-2 px-3 font-mono break-all">{r.student || "—"}</td>
                        <td className="py-2 px-3 font-mono break-all">{r.cid || r.encryptedCID || "—"}</td>
                        <td className="py-2 px-3 font-mono break-all">{r.tx || "—"}</td>
                        <td className="py-2 px-3 text-center">
                          <div className="flex justify-center gap-2">
                            {r.cid && (
                              <button onClick={() => copyText(r.cid)} className="bg-gray-700 hover:bg-gray-600 px-3 py-1 rounded">
                                Copy CID
                              </button>
                            )}
                            {r.tx && (
                              <button onClick={() => copyText(r.tx)} className="bg-gray-700 hover:bg-gray-600 px-3 py-1 rounded">
                                Copy Tx
                              </button>
                            )}
                            {!r.tx && (
                              <button
                                onClick={() => {
                                  // revoke only local log rows
                                  setLocalHistory((prev) => {
                                    const next = prev.filter((x) => x.id !== r.id);
                                    localStorage.setItem(LOCAL_HISTORY_KEY, JSON.stringify(next));
                                    return next;
                                  });
                                }}
                                className="bg-red-600 hover:bg-red-500 px-3 py-1 rounded"
                              >
                                Remove (local)
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* View File */}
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
                  <button onClick={() => navigate("/view_file", "" + viewFileCID)} className="bg-green-600 hover:bg-green-700 text-white px-3 py-2 rounded">
                    View File
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Profile */}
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
                      const f = e.target.files?.[0];
                      if (!f) return;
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
                  <label className="block text-white mb-1 text-sm">Email</label>
                  <input
                    type="email"
                    value={profile.email}
                    onChange={(e) => setProfile((p) => ({ ...p, email: e.target.value }))}
                    className="w-full p-2 rounded bg-gray-700 text-white"
                  />
                </div>
                <div>
                  <label className="block text-white mb-1 text-sm">Change Password</label>
                  <input
                    type="password"
                    value={profile.password}
                    onChange={(e) => setProfile((p) => ({ ...p, password: e.target.value }))}
                    className="w-full p-2 rounded bg-gray-700 text-white"
                  />
                </div>
                <div className="grid md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-white mb-1 text-sm">Role</label>
                    <input value={profile.role} readOnly className="w-full p-2 rounded bg-gray-700 text-white" />
                  </div>
                  <div>
                    <label className="block text-white mb-1 text-sm">Wallet</label>
                    <div className="flex gap-2">
                      <input value={myAddress} readOnly className="w-full p-2 rounded bg-gray-700 text-white font-mono" />
                      <button onClick={() => copyText(myAddress)} className="bg-gray-700 hover:bg-gray-600 text-white px-3 rounded">
                        Copy
                      </button>
                    </div>
                  </div>
                </div>
                <div className="pt-2">
                  <button
                    onClick={() => {
                      localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
                      alert("Profile saved (locally).");
                    }}
                    className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded"
                  >
                    Save Profile
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* IPFS overlay modal */}
      {showIpfs && <IpfsStorage show={true} cid={metaCID} onClose={() => setShowIpfs(false)} />}
    </div>
  );
}

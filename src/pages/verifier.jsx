// src/pages/Verifier.jsx
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { ethers } from "ethers";
import { getContract } from "../web3/contract";

/* ────────────────────────────────────────────────────────────────────────────
   Helpers
   ──────────────────────────────────────────────────────────────────────────── */
const PROFILE_KEY = "VERIFIER_PROFILE_V1";

// Legacy demo format helper: "enc:<CID>:..."
function demoExtractCID(enc) {
  if (!enc || typeof enc !== "string") return "";
  if (!enc.startsWith("enc:")) return "";
  const parts = enc.split(":");
  return parts.length >= 2 ? parts[1] : "";
}

const isEthAddress = (a = "") => /^0x[a-fA-F0-9]{40}$/.test(String(a).trim());

const smartCopy = async (text) => {
  try { await navigator.clipboard.writeText(text); return true; }
  catch { return false; }
};

/* Local notification channel (same-origin dev helper) */
// Requests written by verifier → read by student
const REQ_KEY = "EDUVAULT_REQUESTS_V1";
const readAllRequests = () => { try { return JSON.parse(localStorage.getItem(REQ_KEY) || "[]"); } catch { return []; } };
const writeAllRequests = (arr) => localStorage.setItem(REQ_KEY, JSON.stringify(arr));
const pushRequest = (req) => writeAllRequests([...readAllRequests(), req]);

// Responses written by student → read by verifier
const RESP_KEY = "EDUVAULT_RESPONSES_V1";
const readAllResponses = () => { try { return JSON.parse(localStorage.getItem(RESP_KEY) || "[]"); } catch { return []; } };
const writeAllResponses = (arr) => localStorage.setItem(RESP_KEY, JSON.stringify(arr));
const removeResponse = (id) => writeAllResponses(readAllResponses().filter((r) => r.id !== id));

/* ────────────────────────────────────────────────────────────────────────────
   Component
   ──────────────────────────────────────────────────────────────────────────── */
export default function Verifier() {
  const navigate = useNavigate();

  // Sidebar navigation (sections)
  // dashboard | verify | request | view | fraud | inbox | profile
  const [active, setActive] = useState("dashboard");

  // Status/flags
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");

  // Contract & inputs
  const [contract, setContract] = useState(null);
  const [studentAddr, setStudentAddr] = useState("");
  const [certCount, setCertCount] = useState(0);
  const [certId, setCertId] = useState(0);

  // On-chain verification results
  const [encryptedCID, setEncryptedCID] = useState("");
  const [isValid, setIsValid] = useState(null);
  const [issuer, setIssuer] = useState("");
  const [uniName, setUniName] = useState("");
  const [uniContact, setUniContact] = useState("");
  const [issuedAt, setIssuedAt] = useState(0);
  const [uniWhitelisted, setUniWhitelisted] = useState(null);

  // Student package (validator)
  const [studentPkgText, setStudentPkgText] = useState("");
  const [selectedCID, setSelectedCID] = useState("");
  const [locked, setLocked] = useState(false);

  // IPFS preview
  const [ipfsJson, setIpfsJson] = useState(null);
  const [ipfsError, setIpfsError] = useState("");

  // Inbox (student responses)
  const [responses, setResponses] = useState([]);

  // Profile (local only) + connected wallet (optional)
  const [profile, setProfile] = useState({
    name: "",
    email: "",
    password: "",
    role: "Verifier",
    avatarDataUrl: "",
    walletAddress: "",
  });

  /* ── Derived UI bits ───────────────────────────────────────────────────── */
  const certStatus = useMemo(() => {
    if (isValid === null) return "Verifying";
    return isValid ? "Valid" : "Invalid";
  }, [isValid]);

  const certPillColor =
    certStatus === "Verifying" ? "bg-blue-600"
      : certStatus === "Valid" ? "bg-emerald-600"
      : "bg-red-600";

  const issuerBadge =
    issuer && uniWhitelisted != null ? (
      uniWhitelisted ? (
        <span className="text-green-400 text-xs ml-2">Whitelisted ✅</span>
      ) : (
        <span className="text-red-400 text-xs ml-2">Not Whitelisted ❌</span>
      )
    ) : issuer ? (
      <span className="text-yellow-400 text-xs ml-2">checking…</span>
    ) : null;

  /* ── Init: contract + profile + (optional) wallet ──────────────────────── */
  useEffect(() => {
    (async () => {
      try {
        const c = await getContract();
        setContract(c);
      } catch (err) {
        console.error(err);
        setStatus("Failed to initialize contract connection.");
      }

      try {
        const raw = localStorage.getItem(PROFILE_KEY);
        if (raw) setProfile((p) => ({ ...p, ...JSON.parse(raw) }));
      } catch {}

      // Try to show connected wallet in profile (optional)
      try {
        if (window.ethereum) {
          const accs = await window.ethereum.request({ method: "eth_requestAccounts" });
          if (accs?.[0]) setProfile((p) => ({ ...p, walletAddress: accs[0] }));
        }
      } catch {}
    })();
  }, []);

  /* ── Watch localStorage for incoming responses (student → verifier) ────── */
  useEffect(() => {
    const update = () =>
      setResponses(readAllResponses().sort((a, b) => b.createdAt - a.createdAt));
    update();
    const onStorage = (e) => { if (e.key === RESP_KEY) update(); };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  /* ── Menu click ────────────────────────────────────────────────────────── */
  function handleMenuClick(key) {
    setActive(key);
    setStatus("");
    setIpfsError("");
  }

  /* ── Load student credential count ─────────────────────────────────────── */
  async function loadStudentCertCount() {
    if (!isEthAddress(studentAddr)) return setStatus("Enter a valid student wallet address (0x…).");
    if (!contract) return setStatus("Contract not ready yet.");
    setBusy(true);
    setStatus("Fetching credential count…");
    try {
      const count = await contract.getCredentialCount(studentAddr);
      const n = Number(count);
      setCertCount(n);
      setStatus(n ? `Found ${n} credential(s). Select certId and Verify.` : "No credentials found.");

      // reset view state
      setEncryptedCID(""); setIsValid(null); setIssuer("");
      setUniName(""); setUniContact(""); setIssuedAt(0); setUniWhitelisted(null);
      setSelectedCID(""); setStudentPkgText(""); setLocked(false);
      setIpfsError(""); setIpfsJson(null);
    } catch (e) {
      console.error(e);
      setStatus("Failed to fetch credential count.");
    } finally {
      setBusy(false);
    }
  }

  /* ── Fetch & verify one credential ─────────────────────────────────────── */
  async function fetchAndVerifyOne() {
    if (!isEthAddress(studentAddr)) return setStatus("Enter a valid student wallet address (0x…).");
    if (!contract) return setStatus("Contract not ready yet.");
    if (certId < 0) return setStatus("Enter a non-negative certId.");

    setBusy(true);
    setStatus("Verifying credential on-chain…");
    try {
      const r = await contract.verifyAndGetCIDAt(studentAddr, certId);
      const [cid, valid, issuerAddr, name, contact, issued] = r;
      setEncryptedCID(cid);
      setIsValid(Boolean(valid));
      setIssuer(issuerAddr);
      setUniName(name);
      setUniContact(contact);
      setIssuedAt(Number(issued));

      try {
        const wl = await contract.isWhitelisted(issuerAddr);
        setUniWhitelisted(Boolean(wl));
      } catch {
        setUniWhitelisted(null);
      }

      setStatus(Boolean(valid)
        ? "Credential is valid (signature + issuer whitelist)."
        : "Credential is NOT valid (signature or whitelist failed).");

      // reset validator inputs for new record
      setSelectedCID(""); setStudentPkgText(""); setLocked(false);
    } catch (e) {
      console.error(e);
      setIsValid(false);
      setStatus("Failed to verify credential (check certId).");
    } finally {
      setBusy(false);
    }
  }

  /* ── Demo extract (legacy enc:CID:...) ─────────────────────────────────── */
  function handleDemoExtract() {
    const cid = demoExtractCID(encryptedCID);
    if (!cid) return setStatus("Demo extract failed. Ask student to decrypt and paste the package.");
    setSelectedCID(cid);
    setLocked(true);
    setStatus("✅ (Demo path) CID extracted. You can view the file — prefer package flow for authenticity.");
  }

  /* ── Validate student package JSON ─────────────────────────────────────── */
  async function validateStudentPackage() {
    setStatus(""); setSelectedCID(""); setIpfsError(""); setIpfsJson(null);

    if (!encryptedCID) return setStatus("Load & verify a credential first.");
    if (!issuer)       return setStatus("Issuer unknown. Fetch credential first.");
    if (!studentPkgText.trim()) return setStatus("Paste the student's decrypted package JSON.");

    let pkg;
    try { pkg = JSON.parse(studentPkgText); }
    catch { return setStatus("Invalid JSON. Paste the exact plaintext the student got after decrypting."); }

    const { cid, student, issuer: pkgIssuer, uniSigOnCID, issuedAt: pkgIssuedAt } = pkg || {};
    if (!cid || !uniSigOnCID || !student || !pkgIssuer) {
      return setStatus("Package must include { cid, student, issuer, uniSigOnCID }.");
    }
    if (student.toLowerCase() !== studentAddr.toLowerCase()) {
      return setStatus("Package 'student' does not match the student address you’re verifying.");
    }
    if (!isEthAddress(student) || !isEthAddress(pkgIssuer)) {
      return setStatus("Package has malformed addresses.");
    }
    if (uniWhitelisted === false) return setStatus("Issuer is NOT whitelisted. Reject.");

    if (Number.isFinite(pkgIssuedAt)) {
      const now = Math.floor(Date.now() / 1000);
      if (pkgIssuedAt > now + 300) return setStatus("'issuedAt' is in the future. Reject.");
    }

    const looksLikeCID = /^[A-Za-z0-9]+$/.test(cid) && cid.length >= 32;
    if (!looksLikeCID) return setStatus("CID format looks wrong. Reject or ask for re-issue.");

    try {
      const message = `EDUVAULT:CID:${cid}`;
      const recovered = ethers.utils.verifyMessage(message, uniSigOnCID);
      const ok =
        recovered.toLowerCase() === issuer.toLowerCase() &&
        pkgIssuer.toLowerCase() === issuer.toLowerCase();
      if (!ok) return setStatus("University signature mismatch. Reject.");

      setSelectedCID(cid);
      setLocked(true);
      setStatus("✅ Authentic: University signature matches issuer & CID. Safe to view.");
    } catch (e) {
      console.error(e);
      setStatus("Failed to verify university signature. Reject package.");
    }
  }

  /* ── Notify student (local dev channel) ────────────────────────────────── */
  async function notifyStudentRequest() {
    if (!isEthAddress(studentAddr)) return setStatus("Enter a valid student wallet address (0x…).");
    if (certCount <= 0) return setStatus("Load a student first and pick a certId.");

    const id = `${Date.now()}-${studentAddr.toLowerCase()}-${Number(certId)}`;
    pushRequest({
      id,
      student: studentAddr.toLowerCase(),
      certId: Number(certId),
      createdAt: Date.now(),
      requester: "Verifier",
    });

    const token = `EDUVAULT-REQUEST:${id}`;
    const ok = await smartCopy(token);
    setStatus(ok ? "Request sent locally and token copied. Share it with the student." : "Request queued locally. Copy token manually if needed.");
  }

  /* ── View from IPFS ────────────────────────────────────────────────────── */
  async function viewFromIPFS() {
    if (!selectedCID) return setStatus("No CID selected.");
    setBusy(true); setIpfsJson(null); setIpfsError(""); setStatus("Fetching from IPFS…");
    try {
      const url = `https://gateway.pinata.cloud/ipfs/${selectedCID}`;
      const res = await axios.get(url);
      setIpfsJson(res.data);
      setStatus("Loaded from IPFS.");
    } catch (err) {
      console.error(err);
      setIpfsError("Failed to fetch from IPFS. Check the CID.");
      setStatus("IPFS load failed.");
    } finally { setBusy(false); }
  }

  /* ── Profile helpers ───────────────────────────────────────────────────── */
  function saveProfile() {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
    alert("Profile saved (locally).");
  }
  function onAvatarChange(e) {
    const f = e.target.files?.[0]; if (!f) return;
    const reader = new FileReader();
    reader.onload = () => setProfile((p) => ({ ...p, avatarDataUrl: reader.result }));
    reader.readAsDataURL(f);
  }

  /* ────────────────────────────────────────────────────────────────────────
     UI
     ─────────────────────────────────────────────────────────────────────── */
  return (
    <div className="min-h-screen flex relative" style={{ background: "#0e1c39" }}>
      {/* Sidebar */}
      <div className="w-64 bg-gray-900 text-white flex flex-col">
        <div className="p-4 text-xl font-bold border-b border-gray-800">
          EDU<span className="text-blue-400">VAULT</span> 3.0
          <div className="text-xs font-normal text-gray-400">Verifier Portal</div>
        </div>

        <div className="p-4">
          <h2 className="text-lg font-semibold mb-3">Menu</h2>
          {[
            ["dashboard", "Dashboard"],
            ["verify", "Verify Credential"],
            ["request", "Request Student"],
            ["view", "View File"],
            ["fraud", "Fraud Prevention"],
            ["inbox", "Inbox"],
            ["profile", "Profile"],
          ].map(([key, label]) => (
            <button
              key={key}
              onClick={() => handleMenuClick(key)}
              className={`w-full text-left py-2 px-4 rounded mb-1 ${active === key ? "bg-blue-700" : "hover:bg-gray-800"}`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Bottom-left profile quick access */}
        <div className="mt-auto p-4 border-t border-gray-800">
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
      <div className="flex-1 text-white overflow-y-auto">
        <div className="flex-1 p-8">
          <div className="flex items-center justify-between mb-2">
            <h1 className="text-2xl font-bold">Welcome to Verifier Portal</h1>
            <button
              onClick={() => setActive("inbox")}
              className="bg-purple-600 hover:bg-purple-500 text-white py-1 px-6 rounded"
              title="Show decrypted packages sent by students"
            >
              Inbox {responses.length ? `(${responses.length})` : ""}
            </button>
          </div>

          {/* Global status line */}
          {status && (
            <div className="mb-6 rounded-lg bg-slate-800/60 p-3 text-sm border border-slate-700">
              {busy ? "⏳ " : ""}{status}
            </div>
          )}

          {/* DASHBOARD */}
          {active === "dashboard" && (
            <div className="mb-8">
              <h2 className="text-xl font-semibold mb-4">Dashboard</h2>
              <div className="grid gap-3 md:grid-cols-3">
                <div className="rounded-lg border border-slate-700 bg-slate-900/40 p-4">
                  <div className="text-slate-400 text-sm">Student Address</div>
                  <div className="font-mono break-all">{studentAddr || "—"}</div>
                </div>
                <div className="rounded-lg border border-slate-700 bg-slate-900/40 p-4">
                  <div className="text-slate-400 text-sm">Credentials Found</div>
                  <div className="font-semibold">{certCount}</div>
                </div>
                <div className="rounded-lg border border-slate-700 bg-slate-900/40 p-4">
                  <div className="text-slate-400 text-sm">Cert Status</div>
                  <span className={`inline-block mt-1 text-xs px-3 py-1 rounded-full ${certPillColor}`}>{certStatus}</span>
                </div>
              </div>
            </div>
          )}

          {/* VERIFY CREDENTIAL */}
          {active === "verify" && (
            <div className="mb-10">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-semibold">Verify Credential</h2>
                <button
                  onClick={() => navigate("/whitelist")}
                  className="bg-blue-500 hover:bg-blue-600 text-white py-1 px-4 rounded"
                >
                  Search Public Key
                </button>
              </div>

              <div className="bg-gray-800 p-6 rounded-md space-y-4">
                <div className="grid md:grid-cols-3 gap-4">
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium mb-2">Student Wallet Address</label>
                    <input
                      type="text"
                      value={studentAddr}
                      onChange={(e) => setStudentAddr(e.target.value)}
                      placeholder="0x…"
                      className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div className="flex items-end">
                    <button
                      onClick={loadStudentCertCount}
                      disabled={busy}
                      className="w-full bg-sky-600 hover:bg-sky-500 text-white py-2 rounded disabled:opacity-50"
                    >
                      Load Credentials
                    </button>
                  </div>
                </div>

                <div className="grid md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-2">Select certId</label>
                    <select
                      value={certId}
                      onChange={(e) => setCertId(Number(e.target.value))}
                      className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 focus:outline-none focus:border-blue-500"
                    >
                      {Array.from({ length: certCount }).map((_, i) => (
                        <option key={i} value={i}>{i}</option>
                      ))}
                      {certCount === 0 && <option value={0}>0</option>}
                    </select>
                  </div>

                  <div className="flex items-end">
                    <button
                      onClick={fetchAndVerifyOne}
                      disabled={busy || certCount === 0}
                      className="w-full bg-emerald-600 hover:bg-emerald-500 text-white py-2 rounded disabled:opacity-50"
                    >
                      Fetch & Verify
                    </button>
                  </div>

                  <div className="flex items-end">
                    <span className="text-xs text-slate-300">Result includes issuer + whitelist + signature check</span>
                  </div>
                </div>

                {/* Results */}
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <div className="text-sm text-slate-400">Encrypted CID</div>
                    <div className="font-mono break-all">{encryptedCID || "—"}</div>
                  </div>
                  <div>
                    <div className="text-sm text-slate-400">Issuer (University)</div>
                    <div className="font-mono break-all">
                      {issuer || "—"} {issuer && issuerBadge}
                    </div>
                    {(uniName || uniContact) && (
                      <div className="text-xs text-slate-400 mt-1">
                        {uniName ? `Name: ${uniName}` : ""} {uniContact ? ` | Contact: ${uniContact}` : ""}
                      </div>
                    )}
                    {!!issuedAt && (
                      <div className="text-xs text-slate-400 mt-1">
                        Issued: {new Date(issuedAt * 1000).toLocaleString()}
                      </div>
                    )}
                  </div>
                </div>

                {/* Status pill */}
                <div className="flex items-center mt-2">
                  <div className={`w-3 h-3 rounded-full ${
                    certStatus === "Valid" ? "bg-green-500" : certStatus === "Verifying" ? "bg-blue-500" : "bg-red-500"
                  }`} />
                  <span className="ml-2 text-sm">Cert_Status</span>
                  <span className={`ml-3 text-xs px-3 py-1 rounded ${certPillColor}`}>{certStatus}</span>
                </div>
              </div>
            </div>
          )}

          {/* REQUEST STUDENT + VALIDATE PACKAGE */}
          {active === "request" && (
            <div className="mb-10">
              <h2 className="text-xl font-semibold mb-4">Request Student to Decrypt & Paste Package</h2>

              <div className="bg-gray-800 p-6 rounded-md space-y-4">
                <div className="flex flex-wrap gap-3">
                  <button
                    onClick={() => {
                      const msg = `Hello, please decrypt and send me the plaintext package.

EncryptedCID (from chain):
${encryptedCID}

Credential:
student=${studentAddr}
certId=${certId}
issuer=${issuer}

After decrypting, paste the JSON you get into an email/DM and send it back.`;
                      navigator.clipboard.writeText(msg).then(() => {
                        setStatus("Request template copied to clipboard.");
                      });
                    }}
                    disabled={!encryptedCID}
                    className="bg-blue-500 hover:bg-blue-600 text-white py-1 px-6 rounded disabled:opacity-50"
                  >
                    Copy Request Template
                  </button>

                  <button
                    onClick={handleDemoExtract}
                    disabled={!encryptedCID}
                    className="bg-violet-600 hover:bg-violet-500 text-white py-1 px-6 rounded disabled:opacity-50"
                    title="For legacy enc:<CID>:... values"
                  >
                    Demo Extract CID
                  </button>

                  <button
                    onClick={notifyStudentRequest}
                    disabled={locked || !isEthAddress(studentAddr)}
                    className="bg-purple-600 hover:bg-purple-500 text-white py-1 px-6 rounded disabled:opacity-50"
                    title="Send a local notification to the student's dashboard"
                  >
                    Notify Student (local)
                  </button>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">Paste student’s decrypted package (JSON)</label>
                  <textarea
                    value={studentPkgText}
                    onChange={(e) => setStudentPkgText(e.target.value)}
                    rows={6}
                    disabled={locked}
                    placeholder='{"cid":"Qm...","student":"0x...","issuer":"0x...","issuedAt":...,"uniSigOnCID":"0x..."}'
                    className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 focus:outline-none focus:border-blue-500 disabled:opacity-60"
                  />
                </div>

                <div className="flex flex-wrap gap-3 items-center">
                  <button
                    onClick={validateStudentPackage}
                    disabled={locked}
                    className="bg-emerald-600 hover:bg-emerald-500 text-white py-1 px-6 rounded disabled:opacity-50"
                  >
                    Validate Package
                  </button>

                  <div className="text-sm">
                    Accepted CID: <span className="font-mono break-all">{selectedCID || "—"}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* VIEW FILE */}
          {active === "view" && (
            <div className="mb-16">
              <h2 className="text-xl font-semibold mb-4">View File</h2>

              <div className="bg-gray-800 p-6 rounded-md space-y-4">
                <div className="flex flex-wrap gap-3">
                  <button
                    onClick={viewFromIPFS}
                    disabled={!selectedCID}
                    className="bg-blue-500 hover:bg-blue-600 text-white py-1 px-8 rounded disabled:opacity-50"
                  >
                    View file
                  </button>
                  <button
                    onClick={() => navigate("/view_file", { state: { cid: selectedCID } })}
                    className="bg-slate-700 hover:bg-slate-600 text-white py-1 px-6 rounded"
                    disabled={!selectedCID}
                    title={!selectedCID ? "Validate a package or demo-extract a CID first" : ""}
                  >
                    Open Full Viewer
                  </button>
                </div>

                {ipfsError && <div className="text-red-400 text-sm">{ipfsError}</div>}
                {ipfsJson && (
                  <pre className="mt-3 bg-slate-950/60 rounded-xl p-3 text-xs overflow-auto">
                    {JSON.stringify(ipfsJson, null, 2)}
                  </pre>
                )}
              </div>
            </div>
          )}

          {/* FRAUD PREVENTION (placeholder – hooks exist above) */}
          {active === "fraud" && (
            <div className="mb-10">
              <h2 className="text-xl font-semibold mb-4">Fraud Prevention</h2>
              <div className="bg-gray-800 p-6 rounded-md space-y-2 text-sm text-gray-200">
                <p>• Always validate the student package signature against the on-chain issuer.</p>
                <p>• Ensure issuer is whitelisted (auto-checked above).</p>
                <p>• Reject packages with future timestamps or malformed CIDs.</p>
                <p>• Cross-check the CID content from IPFS with student details.</p>
              </div>
            </div>
          )}

          {/* INBOX */}
          {active === "inbox" && (
            <div className="mb-8">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-xl font-bold text-white">Student Packages Inbox</h3>
                <button
                  onClick={() =>
                    setResponses(readAllResponses().sort((a, b) => b.createdAt - a.createdAt))
                  }
                  className="text-sm bg-gray-700 hover:bg-gray-600 text-white px-3 py-1 rounded"
                >
                  Refresh
                </button>
              </div>

              <div className="bg-gray-800 p-6 rounded">
                {responses.length === 0 ? (
                  <div className="text-sm text-gray-300">No packages yet.</div>
                ) : (
                  <div className="space-y-3">
                    {responses.map((r) => (
                      <div key={r.id} className="bg-gray-900 rounded p-3">
                        <div className="flex items-center justify-between gap-3">
                          <div>
                            <div className="text-sm text-gray-200">
                              Student: <span className="font-mono">{r.student}</span> • Cert #{r.certId + 1}
                            </div>
                            <div className="text-xs text-gray-400">
                              {new Date(r.createdAt).toLocaleString()}
                            </div>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <button
                              onClick={async () => {
                                try { await navigator.clipboard.writeText(JSON.stringify(r.package)); } catch {}
                                setStatus("Package copied. Paste it into the validator box in Request tab.");
                              }}
                              className="bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-1 rounded"
                              title="Copy JSON to clipboard"
                            >
                              Copy Package
                            </button>
                            <button
                              onClick={() => {
                                // Load into validator inputs
                                setActive("request");
                                setStudentAddr(r.student);
                                setCertId(Number(r.certId) || 0);
                                setStudentPkgText(JSON.stringify(r.package, null, 2));
                                setStatus("Package loaded into validator. Click 'Validate Package'.");
                              }}
                              className="bg-blue-600 hover:bg-blue-500 text-white px-3 py-1 rounded"
                            >
                              Use in validator
                            </button>
                            <button
                              onClick={() => { removeResponse(r.id); setResponses(readAllResponses()); }}
                              className="bg-gray-700 hover:bg-gray-600 text-white px-3 py-1 rounded"
                            >
                              Mark Read
                            </button>
                          </div>
                        </div>
                        <div className="text-xs text-gray-300 mt-2 break-all">
                          {JSON.stringify(r.package)}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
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
                    <input type="file" accept="image/*" className="hidden" onChange={onAvatarChange} />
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
                      placeholder="you@email.com"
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
                      <label className="block text-white mb-1 text-sm">Role</label>
                      <select
                        value={profile.role}
                        onChange={(e) => setProfile((p) => ({ ...p, role: e.target.value }))}
                        className="w-full p-2 rounded bg-gray-700 text-white"
                      >
                        <option>Verifier</option>
                        <option>Auditor</option>
                        <option>Reviewer</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-white mb-1 text-sm">Wallet Address</label>
                    <div className="flex gap-2">
                      <input
                        value={profile.walletAddress || ""}
                        readOnly
                        className="w-full p-2 rounded bg-gray-700 text-white font-mono"
                        placeholder="(connect wallet in browser)"
                      />
                      <button
                        onClick={() => smartCopy(profile.walletAddress || "")}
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
        </div>
      </div>
    </div>
  );
}

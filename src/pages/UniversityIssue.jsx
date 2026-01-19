// src/pages/UniversityIssue.jsx
// -----------------------------------------------------------------------------
// Component: UniversityIssue
// Purpose : Build a signed plaintext package for a CID, encrypt it with the
//           student's MetaMask ENCRYPTION public key, then store the EXACT
//           ciphertext on-chain using the EIP-712 flow (storeCredentialRaw).
// Contract: EduVault — storeEncryptedCID(student, encryptedCID, signature)
//setStatus("Encrypting for student (MetaMask scheme)…");
// -----------------------------------------------------------------------------

import { useState } from "react"; // npm i @metamask/eth-sig-util
import { getSigner } from "../web3/contract";
import { storeCredentialRaw } from "../storeCredential";
import { encryptForEduVault } from "../crypto/eduvaultCrypto";

// --- helpers -----------------------------------------------------------------
function isEthAddress(a = "") {
  return /^0x[a-fA-F0-9]{40}$/.test(String(a).trim());
}

async function buildPlaintext({ cid, studentAddr }) {
  // University wallet (issuer) signs "EDUVAULT:CID:<cid>" for off-chain authenticity
  const signer = await getSigner();
  const issuer = await signer.getAddress();
  const issuedAt = Math.floor(Date.now() / 1000);
  const uniSigOnCID = await signer.signMessage(`EDUVAULT:CID:${cid}`);

  const pkg = { cid, student: studentAddr, issuer, issuedAt, uniSigOnCID };
  return JSON.stringify(pkg);
}

function encryptForStudent(studentEncPubKeyBase64, plaintext) {
  // MetaMask-compatible envelope; decryptable via eth_decrypt on the student's wallet
  const cipherObj = encrypt({
    publicKey: studentEncPubKeyBase64, // from eth_getEncryptionPublicKey
    data: plaintext,
    version: "x25519-xsalsa20-poly1305",
  });
  return JSON.stringify(cipherObj); // <-- store EXACTLY this string on-chain
}

// --- component ---------------------------------------------------------------
export default function UniversityIssue() {
  // Inputs
  const [studentAddr, setStudentAddr] = useState("");
  const [studentEncKey, setStudentEncKey] = useState(""); // base64 (eth_getEncryptionPublicKey)
  const [cid, setCid] = useState("");

  // UI state
  const [previewPlain, setPreviewPlain] = useState("");
  const [previewCipher, setPreviewCipher] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [txHash, setTxHash] = useState("");
  const [certId, setCertId] = useState(null);

  const handleIssue = async () => {
    setStatus("");
    setTxHash("");
    setCertId(null);
    setPreviewPlain("");
    setPreviewCipher("");
    setBusy(true);

    try {
      // --- guards ------------------------------------------------------------
      if (!isEthAddress(studentAddr)) {
        throw new Error("Enter a valid student wallet address (0x…).");
      }
      if (!studentEncKey.trim()) {
        throw new Error(
          "Paste the student's ENCRYPTION public key (base64 from eth_getEncryptionPublicKey)."
        );
      }
      if (!cid.trim()) {
        throw new Error("Enter a valid IPFS CID (Qm… / bafk…).");
      }

      // 1) Build plaintext package (includes issuer’s personal signature on CID)
      setStatus("Building plaintext package…");
      const plaintext = await buildPlaintext({
        cid: cid.trim(),
        studentAddr: studentAddr.trim(),
      });
      setPreviewPlain(plaintext);

      // 2) Encrypt for student (MetaMask scheme)
      setStatus("Encrypting for student (EduVault scheme)…");
      const ciphertextJSON = encryptForEduVault(
        studentEncKey.trim(),
        plaintext
      );
      setPreviewCipher(ciphertextJSON);

      // 3) Store EXACT ciphertext on-chain using EIP-712 flow
      setStatus("Signing (EIP-712) & sending transaction…");
      const res = await storeCredentialRaw(studentAddr.trim(), ciphertextJSON);
      setTxHash(res.txHash);
      setCertId(res.certId);

      setStatus(
        `✅ Issued on-chain.${
          res.certId !== null ? ` certId=${res.certId}` : ""
        }`
      );
    } catch (err) {
      console.error(err);
      setStatus(`❌ ${err?.reason || err?.message || String(err)}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 text-white p-6">
      <h1 className="text-2xl font-bold mb-2">University — Issue Credential</h1>

      {status && (
        <div className="mb-4 bg-slate-800 border border-slate-700 rounded p-3 text-sm">
          {busy ? "⏳ " : ""}
          {status}
          {txHash && (
            <div className="mt-2 text-xs break-all text-slate-400">
              Tx: {txHash}
              {certId !== null ? ` · certId: ${certId}` : ""}
            </div>
          )}
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-5">
        {/* Left: form */}
        <div className="space-y-4">
          <label className="block">
            <span className="text-sm text-slate-300">Student Wallet (0x…)</span>
            <input
              value={studentAddr}
              onChange={(e) => setStudentAddr(e.target.value)}
              placeholder="0x…"
              className="mt-1 w-full bg-slate-800 border border-slate-700 rounded px-3 py-2"
            />
          </label>

          <label className="block">
            <span className="text-sm text-slate-300">
              Student Encryption Public Key (base64)
            </span>
            <textarea
              rows={4}
              value={studentEncKey}
              onChange={(e) => setStudentEncKey(e.target.value)}
              placeholder="Paste result of eth_getEncryptionPublicKey"
              className="mt-1 w-full bg-slate-800 border border-slate-700 rounded px-3 py-2"
            />
          </label>

          <label className="block">
            <span className="text-sm text-slate-300">
              IPFS CID (Qm… / bafk…)
            </span>
            <input
              value={cid}
              onChange={(e) => setCid(e.target.value)}
              placeholder="Qm… / bafk…"
              className="mt-1 w-full bg-slate-800 border border-slate-700 rounded px-3 py-2"
            />
          </label>

          <button
            onClick={handleIssue}
            disabled={busy}
            className="bg-emerald-600 hover:bg-emerald-500 px-4 py-2 rounded disabled:opacity-60"
          >
            {busy ? "Issuing…" : "Encrypt + Sign + Store"}
          </button>
        </div>

        {/* Right: previews */}
        <div className="space-y-4">
          <div>
            <div className="text-sm text-slate-400 mb-1">
              Plaintext package (preview)
            </div>
            <textarea
              readOnly
              rows={6}
              value={previewPlain}
              className="w-full bg-slate-800 border border-slate-700 rounded px-3 py-2"
            />
          </div>

          <div>
            <div className="text-sm text-slate-400 mb-1">
              Encrypted JSON (stored on-chain)
            </div>
            <textarea
              readOnly
              rows={6}
              value={previewCipher}
              className="w-full bg-slate-800 border border-slate-700 rounded px-3 py-2"
            />
            <div className="text-xs text-slate-400 mt-1">
              Should be JSON starting with {"{"} and include{" "}
              <code>"version":"x25519-xsalsa20-poly1305"</code>.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

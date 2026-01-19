// src/storeCredential.js
// ⬆️ Imports MUST be first in ES modules
import { getProvider, getSigner, getContract } from "./web3/contract";
import { signCredential } from "./signCredential";

/**
 * Optional placeholder “encryption”.
 * Keep this if you still use the demo /store-credential page.
 */
export function encryptCIDPlaceholder(cid, studentAddr) {
  return `enc:${cid}:${studentAddr}`;
}

/**
 * Ensure MetaMask is present, request account access (triggers popup),
 * and return ready provider/signer/account/network.
 */
async function ensureWalletReady() {
  if (!window?.ethereum) throw new Error("MetaMask not found");
  await window.ethereum.request({ method: "eth_requestAccounts" });

  const provider = await getProvider();
  const signer = await getSigner();
  const selected = await signer.getAddress();
  const { chainId } = await provider.getNetwork();
  return { provider, signer, selected, chainId };
}

/**
 * Parse certId from the CredentialStored event (if present).
 */
function extractCertIdFromReceipt(receipt, contractInterface) {
  try {
    for (const log of receipt.logs || []) {
      try {
        const parsed = contractInterface.parseLog(log);
        if (parsed?.name === "CredentialStored") {
          return parsed.args.certId.toNumber();
        }
      } catch (_) { /* ignore unrelated logs */ }
    }
  } catch (_) {}
  return null;
}

/**
 * Recommended path: you already have a ciphertext JSON (MetaMask encrypt output)
 * and you want to store it EXACTLY as-is on-chain using the EIP-712 flow.
 */
export async function storeCredentialRaw(studentAddress, encryptedCIDString) {
  const { signer, selected } = await ensureWalletReady();

  // Always use a signer-connected contract for writes (guarantees tx popup)
  let contract = await getContract();
  if (!contract.signer || !contract.signer._isSigner) {
    contract = contract.connect(signer);
  }

  // Pre-check: issuer must be whitelisted (avoid revert noise)
  if (!(await contract.isWhitelisted(selected))) {
    throw new Error(`Connected wallet is not whitelisted as a university: ${selected}`);
  }

  // EIP-712 sign EXACT values that will be sent to the contract
  const { signature, recovered } = await signCredential(studentAddress, encryptedCIDString);
  if (recovered.toLowerCase() !== selected.toLowerCase()) {
    throw new Error(`Recovered signer (${recovered}) != connected sender (${selected})`);
  }

  // 👇 This MUST trigger a MetaMask TX popup
  const tx = await contract.storeEncryptedCID(studentAddress, encryptedCIDString, signature);
  const receipt = await tx.wait();

  // Nice-to-have: surface the new index
  const certId = extractCertIdFromReceipt(receipt, contract.interface);

  return {
    ok: true,
    txHash: tx.hash,
    encryptedCID: encryptedCIDString,
    certId,
  };
}

/**
 * Legacy/demo helper: builds a placeholder encrypted string from a plain CID,
 * then delegates to the raw path above to do EIP-712 + on-chain store.
 */
export async function storeCredential(studentAddress, metadataCID) {
  const encryptedCID = encryptCIDPlaceholder(metadataCID, studentAddress);
  return await storeCredentialRaw(studentAddress, encryptedCID);
}

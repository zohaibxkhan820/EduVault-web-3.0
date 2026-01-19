// src/signCredential.js
import { ethers } from "ethers";
import { getProvider, getSigner, getContract } from "./web3/contract";
import { contractAddress } from "./config";

// Must match Solidity constructor building DOMAIN_SEPARATOR
const EIP712_NAME = "EduVaultStorage";
const EIP712_VERSION = "1";

// ⚠️ Field NAME must be "student" (not studentAddress), types and order must match
const TYPES = {
  Credential: [
    { name: "student",      type: "address" },
    { name: "encryptedCID", type: "string"  },
  ],
};

export async function signCredential(student, encryptedCID) {
  const provider = await getProvider();
  const { chainId } = await provider.getNetwork();
  const signer = await getSigner();
  const sender = await signer.getAddress();

  const domain = {
    name: EIP712_NAME,
    version: EIP712_VERSION,
    chainId,
    verifyingContract: contractAddress,
  };

  // Optional: compare local vs on-chain DOMAIN_SEPARATOR for sanity
  const c = await getContract();
  let onchainSep = null;
  try { onchainSep = await c.DOMAIN_SEPARATOR(); } catch {}
  const localSep = ethers.utils._TypedDataEncoder.hashDomain(domain);
  if (onchainSep && localSep.toLowerCase() !== onchainSep.toLowerCase()) {
    throw new Error(
      `EIP712 DOMAIN mismatch.\nLocal   : ${localSep}\nOn-chain: ${onchainSep}\n` +
      `Expected name="${EIP712_NAME}" version="${EIP712_VERSION}" contract=${contractAddress} chainId=${chainId}`
    );
  }

  // Sign EXACT values you will send to the contract (string encryptedCID)
  const value = { student, encryptedCID };
  const signature = await signer._signTypedData(domain, TYPES, value);

  // Local recover to prove what the contract will get
  const digest = ethers.utils._TypedDataEncoder.hash(domain, TYPES, value);
  const recovered = ethers.utils.recoverAddress(digest, signature);

  console.log("[EIP712] domain:", domain);
  console.log("[EIP712] types :", TYPES);
  console.log("[EIP712] value :", value);
  console.log("[EIP712] digest:", digest);
  console.log("[EIP712] sender:", sender);
  console.log("[EIP712] recov :", recovered);

  return { signature, recovered, sender };
}

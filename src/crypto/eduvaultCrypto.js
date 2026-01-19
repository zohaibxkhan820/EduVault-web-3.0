// src/crypto/eduvaultCrypto.js
import nacl from "tweetnacl";

const STORAGE_KEY = "eduvault_kp_v1";

// base64 <-> Uint8Array
const toB64 = (u8) => {
  let s = "";
  for (let i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]);
  return btoa(s);
};
const fromB64 = (b64) => {
  const s = atob(b64);
  const u8 = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) u8[i] = s.charCodeAt(i);
  return u8;
};

// string <-> Uint8Array
const enc = new TextEncoder();
const dec = new TextDecoder();

// persist a Curve25519 keypair locally
export function getOrCreateStudentKeypair() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const o = JSON.parse(raw);
      return {
        publicKey: fromB64(o.publicKey),
        secretKey: fromB64(o.secretKey),
      };
    }
  } catch {}
  const kp = nacl.box.keyPair();
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      publicKey: toB64(kp.publicKey),
      secretKey: toB64(kp.secretKey),
    })
  );
  return kp;
}

export function getEduVaultPublicKeyBase64() {
  const kp = getOrCreateStudentKeypair();
  return toB64(kp.publicKey);
}

// encrypt (MetaMask-style envelope)
export function encryptForEduVault(recipientPubKeyBase64, plaintext) {
  const recipientPk = fromB64(recipientPubKeyBase64);
  if (recipientPk.length !== nacl.box.publicKeyLength) {
    throw new Error("Invalid recipient public key (must be 32 bytes base64).");
  }
  const eph = nacl.box.keyPair();
  const nonce = nacl.randomBytes(nacl.box.nonceLength);
  const box = nacl.box(
    enc.encode(plaintext),
    nonce,
    recipientPk,
    eph.secretKey
  );
  return JSON.stringify({
    version: "x25519-xsalsa20-poly1305",
    nonce: toB64(nonce),
    ephemPublicKey: toB64(eph.publicKey),
    ciphertext: toB64(box),
  });
}

// decrypt (MetaMask-style envelope) using local key
export function decryptEnvelopeLocal(envelopeJson) {
  const env =
    typeof envelopeJson === "string" ? JSON.parse(envelopeJson) : envelopeJson;
  if (
    !env ||
    env.version !== "x25519-xsalsa20-poly1305" ||
    !env.nonce ||
    !env.ephemPublicKey ||
    !env.ciphertext
  ) {
    throw new Error("Not a supported ciphertext envelope");
  }
  const kp = getOrCreateStudentKeypair();
  const opened = nacl.box.open(
    fromB64(env.ciphertext),
    fromB64(env.nonce),
    fromB64(env.ephemPublicKey),
    kp.secretKey
  );
  if (!opened)
    throw new Error("Local decryption failed (wrong key or corrupted)");
  return dec.decode(opened);
}

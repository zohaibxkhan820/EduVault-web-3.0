import { ethers } from "ethers";
import EduVault from "../abi/EduVault.json"; // ← ONE canonical import

// Your currently-deployed (default/fallback) address
const DEFAULT_ADDR = "0x66936418191816e0fB420E9A75541a241526AFA8";

export function getActiveContractAddress() {
  try {
    return localStorage.getItem("EDUVAULT_ACTIVE_ADDRESS") || DEFAULT_ADDR;
  } catch {
    return DEFAULT_ADDR;
  }
}
export function setActiveContractAddress(addr) {
  localStorage.setItem("EDUVAULT_ACTIVE_ADDRESS", addr);
}

export async function getProvider() {
  if (!window.ethereum) throw new Error("MetaMask not found");
  await window.ethereum.request({ method: "eth_requestAccounts" });
  return new ethers.providers.Web3Provider(window.ethereum);
}

export async function getSigner() {
  const provider = await getProvider();
  return provider.getSigner();
}

export async function getContract(signerOrProvider) {
  const provider = signerOrProvider || (await getProvider());
  // If a Web3Provider was passed, use its signer; otherwise use the thing passed in
  const runner = provider.getSigner ? provider.getSigner() : signerOrProvider;
  return new ethers.Contract(getActiveContractAddress(), EduVault.abi, runner || provider);
}

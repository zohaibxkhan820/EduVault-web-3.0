import Web3 from "web3";

// connectMetaMask.js
export const connectMetaMask = async () => {
  if (typeof window.ethereum !== "undefined") {
    try {
      console.log("Attempting to connect MetaMask...");
      const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
      console.log("Connected:", accounts[0]);
      return accounts[0];
    } catch (err) {
      console.error("Connection Error:", err);
      return null;
    }
  } else {
    alert("MetaMask is not installed. Please install it to use this app.");
    return null;
  }
};
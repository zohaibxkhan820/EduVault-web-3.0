import Web3 from "web3";

let web3;

export const connectMetaMask = async () => {
  if (window.ethereum) {
    try {
      // Request account access
      await window.ethereum.request({ method: "eth_requestAccounts" });

      // Create Web3 instance
      web3 = new Web3(window.ethereum);

      // Get user accounts
      const accounts = await web3.eth.getAccounts();

      // Set the user's address
      const userAddress = accounts[0];
      console.log("Connected Account:", userAddress);

      return { web3, userAddress };
    } catch (error) {
      console.error("Error connecting to MetaMask", error);
      return { error: "Connection to MetaMask failed." };
    }
  } else {
    return { error: "MetaMask is not installed." };
  }
};

export const getWeb3 = () => web3;

import React, { useState } from "react";
import { connectMetaMask } from "./metamask"; // Ensure this import points to your metamask.js file

const MetaMaskConnect = () => {
  const [account, setAccount] = useState(null);  // Holds the user's connected account
  const [error, setError] = useState("");        // Holds error messages

  const handleConnect = async () => {
    const { web3, userAddress, error } = await connectMetaMask();

    if (error) {
      setError(error);  // Display error if connection fails
    } else {
      setAccount(userAddress);  // Set the account if connected successfully
      setError("");  // Reset error message
      console.log("Connected to MetaMask:", web3); // Optionally log Web3 for debugging
    }
  };

  return (
    <div>
      <button onClick={handleConnect}>
        {account ? `Connected: ${account}` : "Connect MetaMask"}
      </button>
      {error && <p style={{ color: "red" }}>{error}</p>}
    </div>
  );
};

export default MetaMaskConnect;

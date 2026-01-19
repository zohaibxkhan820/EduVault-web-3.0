require("@nomicfoundation/hardhat-toolbox");
require("dotenv").config();

module.exports = {
  solidity: "0.8.24",
  networks: {
    sepolia: {
      url: process.env.SEPOLIA_RPC || "",
      accounts: process.env.PRIVATE_KEY ? [process.env.PRIVATE_KEY] : [],
    },
  },
  etherscan: {
    // hardhat-verify (bundled in toolbox v5) reads this
    apiKey: {
      sepolia: process.env.ETHERSCAN_KEY || "",
    },
  },
};
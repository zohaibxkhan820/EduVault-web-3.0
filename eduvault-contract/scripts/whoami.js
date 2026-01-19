const hre = require("hardhat");

async function main() {
  const [signer] = await hre.ethers.getSigners();
  const addr = await signer.getAddress();
  const bal  = await hre.ethers.provider.getBalance(addr);

  console.log("Deployer address:", addr);
  console.log("Balance:", hre.ethers.formatEther(bal), "SepoliaETH");
}

main().catch((e) => { console.error(e); process.exit(1); });
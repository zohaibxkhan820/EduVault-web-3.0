const hre = require("hardhat");

async function main() {
  const EduVault = await hre.ethers.getContractFactory("EduVault"); // contract name
  const eduVault = await EduVault.deploy();

  await eduVault.waitForDeployment();

  console.log("EduVault deployed to:", await eduVault.getAddress());
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

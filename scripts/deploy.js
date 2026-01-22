const hre = require("hardhat");

async function main() {
  console.log("🚀 Deploying TokenVault contract...\n");

  // Get deployer account
  const [deployer] = await hre.ethers.getSigners();
  console.log("Deployer address:", deployer.address);

  // Get deployer balance
  const balance = await hre.ethers.provider.getBalance(deployer.address);
  console.log("Deployer balance:", hre.ethers.formatEther(balance), "ETH\n");

  // Deploy TokenVault
  console.log("Deploying TokenVault...");
  const TokenVault = await hre.ethers.getContractFactory("TokenVault");
  const vault = await TokenVault.deploy();

  // Wait for deployment
  await vault.waitForDeployment();

  // Get deployed address
  const vaultAddress = await vault.getAddress();

  console.log("\n✅ TokenVault deployed successfully!");
  console.log("━".repeat(50));
  console.log("Contract Address:", vaultAddress);
  console.log("━".repeat(50));

  // Verify contract state
  const owner = await vault.owner();
  const isPaused = await vault.paused();

  console.log("\n📋 Contract Initial State:");
  console.log("  Owner:", owner);
  console.log("  Paused:", isPaused);

  console.log("\n📝 Next Steps:");
  console.log("  1. Update CONTRACT_ADDRESS in backend/.env");
  console.log("  2. Update NEXT_PUBLIC_CONTRACT_ADDRESS in frontend/.env.local");
  console.log("  3. Copy the ABI from artifacts/contracts/TokenVault.sol/TokenVault.json");

  return vaultAddress;
}

main()
  .then((address) => {
    console.log("\n🎉 Deployment complete!");
    process.exit(0);
  })
  .catch((error) => {
    console.error("\n❌ Deployment failed:", error);
    process.exit(1);
  });

const hre = require("hardhat");

async function main() {
  console.log("🚀 Deploying MockToken for testing...\n");

  const [deployer] = await hre.ethers.getSigners();
  console.log("Deployer address:", deployer.address);

  // Deploy MockToken
  const MockToken = await hre.ethers.getContractFactory("MockToken");
  const token = await MockToken.deploy();
  await token.waitForDeployment();

  const tokenAddress = await token.getAddress();

  console.log("\n✅ MockToken deployed!");
  console.log("━".repeat(50));
  console.log("Token Address:", tokenAddress);
  console.log("━".repeat(50));

  // Check balance
  const balance = await token.balanceOf(deployer.address);
  console.log("\nDeployer token balance:", hre.ethers.formatEther(balance), "MOCK");

  // Approve TokenVault to spend tokens
  // Read the vault address from the most recently deployed contract
  const vaultAddress = process.env.VAULT_ADDRESS || "0x0165878A594ca255338adfa4d48449f69242Eb8F";
  console.log("\n📝 Approving TokenVault to spend tokens...");
  console.log("   Vault Address:", vaultAddress);
  const approveTx = await token.approve(vaultAddress, hre.ethers.parseEther("1000000"));
  await approveTx.wait();
  console.log("✅ Approved TokenVault for 1,000,000 MOCK tokens");

  console.log("\n🧪 Test Instructions:");
  console.log("  1. Copy this token address:", tokenAddress);
  console.log("  2. Go to Vault Operations in the frontend");
  console.log("  3. Enter the token address and amount to deposit");
  console.log("  4. Confirm the transaction in MetaMask");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

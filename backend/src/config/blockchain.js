import { ethers } from 'ethers';

/**
 * TokenVault Contract ABI
 * Updated to match the deployed TokenVault.sol contract
 */
const CONTRACT_ABI = [
  // View functions
  "function balanceOf(address user, address token) external view returns (uint256)",
  "function totalDeposits(address token) external view returns (uint256)",
  "function paused() external view returns (bool)",
  "function owner() external view returns (address)",

  // State-changing functions
  "function deposit(address token, uint256 amount) external",
  "function withdraw(address token, uint256 amount) external",
  "function pause() external",
  "function unpause() external",

  // Events
  "event Deposited(address indexed user, address indexed token, uint256 amount, uint256 timestamp)",
  "event Withdrawn(address indexed user, address indexed token, uint256 amount, uint256 timestamp)",
  "event Paused(address account)",
  "event Unpaused(address account)"
];

let provider = null;
let contract = null;

/**
 * Get the JSON-RPC provider
 * @returns {ethers.JsonRpcProvider} The provider instance
 */
function getProvider() {
  if (!provider) {
    const rpcUrl = process.env.RPC_URL || 'http://localhost:8545';
    provider = new ethers.JsonRpcProvider(rpcUrl);
  }
  return provider;
}

/**
 * Get the TokenVault contract instance
 * @returns {ethers.Contract|null} The contract instance or null if not configured
 */
function getContract() {
  const contractAddress = process.env.CONTRACT_ADDRESS;

  if (!contractAddress) {
    console.warn('CONTRACT_ADDRESS not set in environment variables');
    return null;
  }

  if (!ethers.isAddress(contractAddress)) {
    console.error('Invalid CONTRACT_ADDRESS format');
    return null;
  }

  if (!contract) {
    const provider = getProvider();
    contract = new ethers.Contract(contractAddress, CONTRACT_ABI, provider);
  }

  return contract;
}

export { getProvider, getContract, CONTRACT_ABI };

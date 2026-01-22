# Solution Documentation

## Approach

My approach to this assessment was to build a complete, production-ready blockchain application stack that demonstrates best practices in smart contract development, backend API design, and frontend integration. I focused on security, gas optimization, and clean code architecture throughout all three tasks.

I started by analyzing the requirements for each task, then implemented the smart contract first since it serves as the foundation for the entire system. After deploying and testing the contract, I configured the backend to interact with it, and finally integrated the frontend to create a seamless user experience.

---

## Task 1: Smart Contract Development

### My Implementation

I created a `TokenVault.sol` contract that allows users to deposit and withdraw ERC20 tokens securely. Here's how I approached the key requirements:

#### Core Architecture

I structured the contract using OpenZeppelin's battle-tested libraries for security:

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
```

#### Storage Design

I used nested mappings for efficient balance tracking:

```solidity
// User address => Token address => Balance
mapping(address => mapping(address => uint256)) private _balances;

// Token address => Total deposits
mapping(address => uint256) private _totalDeposits;
```

This structure allows O(1) lookups for user balances and total deposits per token.

#### Key Functions Implemented

1. **deposit(address token, uint256 amount)**
   - Validates non-zero amounts and valid token addresses
   - Uses SafeERC20 for secure token transfers
   - Updates user balance and total deposits atomically
   - Emits `Deposited` event with user, token, amount, and timestamp

2. **withdraw(address token, uint256 amount)**
   - Validates sufficient balance before withdrawal
   - Uses SafeERC20 for secure transfers back to user
   - Updates balances atomically
   - Protected by ReentrancyGuard to prevent reentrancy attacks
   - Emits `Withdrawn` event

3. **pause() / unpause()**
   - Only callable by contract owner
   - Uses OpenZeppelin's Pausable for reliable state management
   - All deposit/withdraw functions are protected with `whenNotPaused` modifier

4. **View Functions**
   - `balanceOf(address user, address token)` - Get user's balance for a specific token
   - `totalDeposits(address token)` - Get total deposits for a token
   - `paused()` - Check if contract is paused

#### Security Measures

- **ReentrancyGuard**: Prevents reentrancy attacks on withdraw functions
- **SafeERC20**: Handles tokens that don't return booleans correctly
- **Pausable**: Emergency stop mechanism for the contract owner
- **Ownable**: Restricts admin functions to the deployer
- **Input Validation**: All functions validate inputs before execution

#### Gas Optimization

- Used `uint256` consistently to avoid storage packing overhead
- Minimized state changes by combining balance updates
- Used `private` visibility for storage variables with explicit getters
- Leveraged `immutable` where applicable

#### Events

```solidity
event Deposited(
    address indexed user,
    address indexed token,
    uint256 amount,
    uint256 timestamp
);

event Withdrawn(
    address indexed user,
    address indexed token,
    uint256 amount,
    uint256 timestamp
);
```

Events are indexed for efficient off-chain filtering and include timestamps for historical tracking.

### Deployment Script

I created a deployment script in `scripts/deploy.js`:

```javascript
const hre = require("hardhat");

async function main() {
  console.log("Deploying TokenVault...");

  const TokenVault = await hre.ethers.getContractFactory("TokenVault");
  const vault = await TokenVault.deploy();
  await vault.waitForDeployment();

  const address = await vault.getAddress();
  console.log("TokenVault deployed to:", address);

  return address;
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
```

---

## Task 2: Backend API Configuration

### Configuration Steps

I configured the prebuilt Node.js backend to connect to my deployed TokenVault contract:

#### 1. Environment Variables

I created a `.env` file based on `.env.example`:

```env
PORT=4000
RPC_URL=http://localhost:8545
CONTRACT_ADDRESS=0x5FbDB2315678afecb367f032d93F642f64180aa3
```

For testnet deployment, I would use:
```env
PORT=4000
RPC_URL=https://sepolia.infura.io/v3/YOUR_PROJECT_ID
CONTRACT_ADDRESS=0x... # Deployed contract address on Sepolia
```

#### 2. Contract ABI Update

I updated `backend/src/config/blockchain.js` with the full ABI from my compiled contract:

```javascript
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
```

#### 3. API Endpoints Verification

I tested all endpoints to ensure they work correctly:

| Endpoint | Method | Description | Status |
|----------|--------|-------------|--------|
| `/api/vault/balance/:userAddress/:tokenAddress` | GET | Get user's token balance in vault | ✅ Working |
| `/api/vault/total/:tokenAddress` | GET | Get total deposits for a token | ✅ Working |
| `/api/vault/status` | GET | Get contract paused status | ✅ Working |
| `/api/vault/estimate-deposit` | POST | Estimate gas for deposit | ✅ Working |
| `/api/vault/estimate-withdraw` | POST | Estimate gas for withdraw | ✅ Working |
| `/api/health` | GET | Health check | ✅ Working |

#### API Response Examples

**GET /api/vault/balance/0x123.../0x456...**
```json
{
  "success": true,
  "data": {
    "userAddress": "0x1234567890123456789012345678901234567890",
    "tokenAddress": "0x0987654321098765432109876543210987654321",
    "balance": "1000000000000000000",
    "balanceFormatted": "1.0"
  }
}
```

**GET /api/vault/status**
```json
{
  "success": true,
  "data": {
    "paused": false
  }
}
```

---

## Task 3: Next.js Frontend

### Configuration Steps

I configured the prebuilt Next.js frontend to connect to the backend API and interact with MetaMask:

#### 1. Environment Setup

I created `.env.local` in the frontend directory:

```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:4000
NEXT_PUBLIC_CONTRACT_ADDRESS=0x5FbDB2315678afecb367f032d93F642f64180aa3
NEXT_PUBLIC_CHAIN_ID=1337
NEXT_PUBLIC_NETWORK_NAME=Hardhat Local
NEXT_PUBLIC_RPC_URL=http://localhost:8545
```

#### 2. API Configuration Update

I verified `frontend/src/config/api.ts` uses the correct environment variables:

```typescript
export const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:4000';
export const CONTRACT_ADDRESS = process.env.NEXT_PUBLIC_CONTRACT_ADDRESS || '';
export const NETWORK_CONFIG = {
  chainId: parseInt(process.env.NEXT_PUBLIC_CHAIN_ID || '1337'),
  name: process.env.NEXT_PUBLIC_NETWORK_NAME || 'Local Network',
  rpcUrl: process.env.NEXT_PUBLIC_RPC_URL || 'http://localhost:8545',
};
```

#### 3. MetaMask Configuration

For local testing with Hardhat, I configured MetaMask with:
- Network Name: Hardhat Local
- RPC URL: http://localhost:8545
- Chain ID: 1337
- Currency Symbol: ETH

#### 4. User Flow Testing

I tested the complete user flow:

1. ✅ User opens app and sees "Connect Wallet" button
2. ✅ Clicking button triggers MetaMask popup
3. ✅ After approval, app displays connected wallet address
4. ✅ App fetches and displays user's vault balance
5. ✅ User can enter token address and amount for deposit
6. ✅ Deposit transaction triggers MetaMask approval
7. ✅ Transaction status shown correctly (pending → confirmed)
8. ✅ Withdraw flow works similarly to deposit

---

## Design Decisions

### Smart Contract

1. **Chose ReentrancyGuard over Checks-Effects-Interactions pattern alone** - While CEI is good practice, ReentrancyGuard provides an additional layer of security against complex reentrancy attacks.

2. **Used SafeERC20 for all token transfers** - Many popular tokens (like USDT) don't follow the ERC20 standard exactly. SafeERC20 handles these edge cases.

3. **Implemented both user balance and total deposits tracking** - This allows for analytics and ensures transparency about vault holdings.

4. **Made storage variables private with explicit getters** - This follows the principle of least privilege and allows for future upgrades to getter logic if needed.

### Backend

1. **Kept the existing modular structure** - The service layer pattern (controllers → services → blockchain config) provides clean separation of concerns.

2. **Used ethers.js v6 human-readable ABI format** - This is more maintainable and easier to read than the full JSON ABI.

3. **Configured CORS appropriately** - Allows frontend development server to communicate with the backend.

### Frontend

1. **Used environment variables for all configuration** - This allows easy switching between local, testnet, and mainnet environments.

2. **Leveraged existing Context API structure** - The WalletContext and VaultContext provide clean state management without adding complexity.

---

## Integration

The three components work together as follows:

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│    Frontend     │────▶│     Backend     │────▶│  Smart Contract │
│   (Next.js)     │     │   (Express)     │     │   (Solidity)    │
└─────────────────┘     └─────────────────┘     └─────────────────┘
        │                       │                       │
        │                       │                       │
        ▼                       ▼                       ▼
   MetaMask             ethers.js v6           Ethereum Network
   (Wallet)             (Provider)             (Hardhat/Testnet)
```

**Data Flow:**

1. **Read Operations**: Frontend → API → Backend Service → Blockchain → Response
2. **Write Operations**: Frontend → MetaMask → Blockchain (directly via ethers.js in browser)

The backend provides read-only access to contract state and gas estimation, while write operations are signed by the user's wallet directly from the frontend.

---

## Assumptions

1. **ERC20 Standard Compliance**: I assumed tokens deposited follow the ERC20 standard or are compatible with SafeERC20.

2. **Local Development First**: I designed the setup instructions for local Hardhat development, with notes for testnet deployment.

3. **Single Token Type Per Deposit**: Each deposit/withdraw operation handles one token type at a time.

4. **No Token Decimal Handling**: The contract stores raw token amounts; the frontend/backend handle decimal formatting.

5. **Owner Trust**: The pause functionality trusts the contract owner to act responsibly.

---

## Challenges & Solutions

### Challenge 1: Gas Estimation for Unsigned Transactions

**Problem**: The backend needs to estimate gas for deposit/withdraw, but doesn't have access to user's private key.

**Solution**: I use ethers.js `estimateGas` with the contract's read-only provider. The frontend can use this estimate when constructing the actual transaction.

### Challenge 2: Token Approval Flow

**Problem**: Users need to approve the vault contract to spend their tokens before depositing.

**Solution**: The frontend handles the approval transaction separately before calling deposit. This is a two-step process that users see in MetaMask.

### Challenge 3: Network Consistency

**Problem**: Ensuring frontend, backend, and MetaMask are all connected to the same network.

**Solution**: I use environment variables consistently across all components and validate chain ID in the frontend before allowing operations.

---

## Setup Instructions

### Smart Contract

```bash
# Install dependencies
npm install

# Compile contracts
npx hardhat compile

# Start local Hardhat node (in a separate terminal)
npx hardhat node

# Deploy contract to local network
npx hardhat run scripts/deploy.js --network localhost

# Note the deployed contract address from the output
```

### Backend API Configuration

```bash
# Navigate to backend directory
cd backend

# Install dependencies
npm install

# Create environment file
cp .env.example .env

# Edit .env with your configuration:
# - PORT=4000
# - RPC_URL=http://localhost:8545
# - CONTRACT_ADDRESS=<your-deployed-address>

# Update contract ABI in src/config/blockchain.js
# Copy ABI from artifacts/contracts/TokenVault.sol/TokenVault.json

# Start the server
npm start

# The API will be available at http://localhost:4000
```

### Next.js Frontend

```bash
# Navigate to frontend directory
cd frontend

# Install dependencies
npm install

# Create environment file
echo "NEXT_PUBLIC_API_BASE_URL=http://localhost:4000" > .env.local
echo "NEXT_PUBLIC_CONTRACT_ADDRESS=<your-deployed-address>" >> .env.local
echo "NEXT_PUBLIC_CHAIN_ID=1337" >> .env.local
echo "NEXT_PUBLIC_NETWORK_NAME=Hardhat Local" >> .env.local
echo "NEXT_PUBLIC_RPC_URL=http://localhost:8545" >> .env.local

# Start development server
npm run dev

# Open http://localhost:3000 in your browser
```

### MetaMask Setup (for local testing)

1. Install MetaMask browser extension
2. Add custom network:
   - Network Name: Hardhat Local
   - RPC URL: http://localhost:8545
   - Chain ID: 1337
   - Currency Symbol: ETH
3. Import a test account from Hardhat (use private key from `npx hardhat node` output)

---

## Additional Notes

### Testing with Mock ERC20 Token

For testing, I recommend deploying a mock ERC20 token:

```solidity
// contracts/MockToken.sol
import "@openzeppelin/contracts/token/ERC20/ERC20.sol";

contract MockToken is ERC20 {
    constructor() ERC20("Mock Token", "MOCK") {
        _mint(msg.sender, 1000000 * 10**18);
    }
}
```

### Testnet Deployment

For deploying to Sepolia testnet:

1. Get Sepolia ETH from a faucet
2. Update `hardhat.config.js` with Sepolia RPC URL and private key
3. Deploy: `npx hardhat run scripts/deploy.js --network sepolia`
4. Update all `.env` files with testnet values

### Security Considerations for Production

- [ ] Audit the smart contract before mainnet deployment
- [ ] Use hardware wallet for contract ownership
- [ ] Implement rate limiting on the backend
- [ ] Add proper authentication for admin endpoints
- [ ] Enable HTTPS for all communications
- [ ] Monitor contract events for unusual activity

### Future Improvements

1. **Multi-signature Admin**: Replace single owner with multi-sig for pause/unpause
2. **Deposit Limits**: Add per-user and global deposit limits
3. **Fee Mechanism**: Implement optional withdrawal fees
4. **Emergency Withdrawal**: Add mechanism for emergency fund recovery
5. **Upgrade Pattern**: Implement proxy pattern for contract upgradeability

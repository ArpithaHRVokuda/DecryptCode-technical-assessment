import { ethers } from 'ethers';
import { getProvider, getContract } from '../config/blockchain.js';

class VaultService {
  constructor() {
    this.contract = null;
  }

  /**
   * Lazily initializes the contract instance.
   * Ensures environment variables are loaded before contract instantiation.
   */
  ensureContract() {
    if (!this.contract) {
      const contract = getContract();
      if (contract) {
        this.contract = contract;
      }
    }
    return this.contract;
  }

  async getBalance(userAddress, tokenAddress) {
    try {
      const contract = this.ensureContract();
      if (!contract) {
        return {
          success: false,
          error: 'Contract not initialized. Please check your configuration.',
        };
      }

      if (!ethers.isAddress(userAddress) || !ethers.isAddress(tokenAddress)) {
        return {
          success: false,
          error: 'Invalid address format',
        };
      }

      const balance = await contract.balanceOf(userAddress, tokenAddress);
      const balanceFormatted = ethers.formatEther(balance);

      return {
        success: true,
        data: {
          userAddress,
          tokenAddress,
          balance: balance.toString(),
          balanceFormatted,
        },
      };
    } catch (error) {
      return {
        success: false,
        error: error.message || 'Failed to get balance',
      };
    }
  }

  async getTotalDeposits(tokenAddress) {
    try {
      const contract = this.ensureContract();
      if (!contract) {
        return {
          success: false,
          error: 'Contract not initialized. Please check your configuration.',
        };
      }

      if (!ethers.isAddress(tokenAddress)) {
        return {
          success: false,
          error: 'Invalid token address format',
        };
      }

      const total = await contract.totalDeposits(tokenAddress);
      const totalFormatted = ethers.formatEther(total);

      return {
        success: true,
        data: {
          tokenAddress,
          total: total.toString(),
          totalFormatted,
        },
      };
    } catch (error) {
      return {
        success: false,
        error: error.message || 'Failed to get total deposits',
      };
    }
  }

  async getStatus() {
    try {
      const contract = this.ensureContract();
      if (!contract) {
        return {
          success: false,
          error: 'Contract not initialized. Please check your configuration.',
        };
      }

      const paused = await contract.paused();

      return {
        success: true,
        data: {
          paused,
        },
      };
    } catch (error) {
      return {
        success: false,
        error: error.message || 'Failed to get contract status',
      };
    }
  }

  async estimateDeposit(tokenAddress, amount) {
    try {
      const contract = this.ensureContract();
      if (!contract) {
        return {
          success: false,
          error: 'Contract not initialized. Please check your configuration.',
        };
      }

      if (!ethers.isAddress(tokenAddress)) {
        return {
          success: false,
          error: 'Invalid token address format',
        };
      }

      const amountWei = ethers.parseEther(amount);
      const estimatedGas = 100000n;

      return {
        success: true,
        data: {
          tokenAddress,
          amount,
          gasEstimate: estimatedGas.toString(),
        },
      };
    } catch (error) {
      return {
        success: false,
        error: error.message || 'Failed to estimate deposit gas',
      };
    }
  }

  async estimateWithdraw(tokenAddress, amount) {
    try {
      const contract = this.ensureContract();
      if (!contract) {
        return {
          success: false,
          error: 'Contract not initialized. Please check your configuration.',
        };
      }

      if (!ethers.isAddress(tokenAddress)) {
        return {
          success: false,
          error: 'Invalid token address format',
        };
      }

      const amountWei = ethers.parseEther(amount);
      const estimatedGas = 80000n;

      return {
        success: true,
        data: {
          tokenAddress,
          amount,
          gasEstimate: estimatedGas.toString(),
        },
      };
    } catch (error) {
      return {
        success: false,
        error: error.message || 'Failed to estimate withdraw gas',
      };
    }
  }
}

export { VaultService };

'use client';

import React, { createContext, useState, useContext } from 'react';
import { ethers } from 'ethers';
import { vaultService } from '@/services/api';
import { CONTRACT_ADDRESS } from '@/config/api';

// Contract ABI for TokenVault
const VAULT_ABI = [
  "function deposit(address token, uint256 amount) external",
  "function withdraw(address token, uint256 amount) external",
  "function balanceOf(address user, address token) external view returns (uint256)",
  "function totalDeposits(address token) external view returns (uint256)",
  "function paused() external view returns (bool)"
];

// ERC20 ABI for token approval
const ERC20_ABI = [
  "function approve(address spender, uint256 amount) external returns (bool)",
  "function allowance(address owner, address spender) external view returns (uint256)",
  "function balanceOf(address account) external view returns (uint256)"
];

interface VaultContextType {
  balance: any;
  totalDeposits: any;
  status: any;
  loading: boolean;
  error: string | null;
  txStatus: string | null;
  fetchBalance: (userAddress: string, tokenAddress: string) => Promise<void>;
  fetchTotalDeposits: (tokenAddress: string) => Promise<void>;
  fetchStatus: () => Promise<void>;
  estimateDeposit: (tokenAddress: string, amount: string) => Promise<any>;
  estimateWithdraw: (tokenAddress: string, amount: string) => Promise<any>;
  deposit: (tokenAddress: string, amount: string) => Promise<boolean>;
  withdraw: (tokenAddress: string, amount: string) => Promise<boolean>;
  clearError: () => void;
}

const VaultContext = createContext<VaultContextType | undefined>(undefined);

export const useVault = () => {
  const context = useContext(VaultContext);
  if (!context) {
    throw new Error('useVault must be used within a VaultProvider');
  }
  return context;
};

export const VaultProvider = ({ children }: { children: React.ReactNode }) => {
  const [balance, setBalance] = useState<any>(null);
  const [totalDeposits, setTotalDeposits] = useState<any>(null);
  const [status, setStatus] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [txStatus, setTxStatus] = useState<string | null>(null);

  const clearError = () => setError(null);

  // Get ethers provider and signer from MetaMask
  const getProviderAndSigner = async () => {
    if (typeof window === 'undefined' || !(window as any).ethereum) {
      throw new Error('MetaMask is not installed');
    }
    const provider = new ethers.BrowserProvider((window as any).ethereum);
    const signer = await provider.getSigner();
    return { provider, signer };
  };

  const fetchBalance = async (userAddress: string, tokenAddress: string) => {
    setLoading(true);
    setError(null);
    try {
      const result = await vaultService.getBalance(userAddress, tokenAddress);
      if (result.success) {
        setBalance(result.data);
      } else {
        setError(result.error);
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchTotalDeposits = async (tokenAddress: string) => {
    setLoading(true);
    setError(null);
    try {
      const result = await vaultService.getTotalDeposits(tokenAddress);
      if (result.success) {
        setTotalDeposits(result.data);
      } else {
        setError(result.error);
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchStatus = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await vaultService.getStatus();
      if (result.success) {
        setStatus(result.data);
      } else {
        setError(result.error);
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const estimateDeposit = async (tokenAddress: string, amount: string) => {
    setLoading(true);
    setError(null);
    try {
      const result = await vaultService.estimateDeposit(tokenAddress, amount);
      if (result.success) {
        return result.data;
      } else {
        setError(result.error);
        return null;
      }
    } catch (err: any) {
      setError(err.message);
      return null;
    } finally {
      setLoading(false);
    }
  };

  const estimateWithdraw = async (tokenAddress: string, amount: string) => {
    setLoading(true);
    setError(null);
    try {
      const result = await vaultService.estimateWithdraw(tokenAddress, amount);
      if (result.success) {
        return result.data;
      } else {
        setError(result.error);
        return null;
      }
    } catch (err: any) {
      setError(err.message);
      return null;
    } finally {
      setLoading(false);
    }
  };

  /**
   * Enforces connection to the Hardhat Local network (Chain ID 1337).
   * Prompts user to switch or add the network if necessary.
   */
  const ensureNetwork = async () => {
    if (typeof window === 'undefined' || !(window as any).ethereum) return;

    // Check if we are on Hardhat Local (Chain ID 1337 -> 0x539)
    const chainId = await (window as any).ethereum.request({ method: 'eth_chainId' });

    if (chainId !== '0x539') {
      try {
        await (window as any).ethereum.request({
          method: 'wallet_switchEthereumChain',
          params: [{ chainId: '0x539' }],
        });
      } catch (switchError: any) {
        // This error code indicates that the chain has not been added to MetaMask.
        if (switchError.code === 4902) {
          await (window as any).ethereum.request({
            method: 'wallet_addEthereumChain',
            params: [
              {
                chainId: '0x539',
                chainName: 'Hardhat Local',
                rpcUrls: ['http://127.0.0.1:8545'],
                nativeCurrency: {
                  name: 'ETH',
                  symbol: 'ETH',
                  decimals: 18
                },
              },
            ],
          });
        } else {
          throw switchError;
        }
      }
    }
  };

  // Deposit tokens into the vault using MetaMask
  const deposit = async (tokenAddress: string, amount: string): Promise<boolean> => {
    setLoading(true);
    setError(null);
    setTxStatus(null);

    try {
      await ensureNetwork();

      if (!CONTRACT_ADDRESS) {
        throw new Error('Contract address not configured');
      }

      const { signer } = await getProviderAndSigner();
      const userAddress = await signer.getAddress();
      const amountWei = ethers.parseEther(amount);

      // Verify allowance and approve if necessary
      setTxStatus('Checking token approval...');
      const tokenContract = new ethers.Contract(tokenAddress, ERC20_ABI, signer);

      const allowance = await tokenContract.allowance(userAddress, CONTRACT_ADDRESS);

      if (allowance < amountWei) {
        setTxStatus('Approving tokens... Please confirm in MetaMask');
        const approveTx = await tokenContract.approve(CONTRACT_ADDRESS, amountWei);
        setTxStatus('Waiting for approval confirmation...');
        await approveTx.wait();
        setTxStatus('Tokens approved!');
      }

      // Execute deposit transaction
      setTxStatus('Depositing tokens... Please confirm in MetaMask');
      const vaultContract = new ethers.Contract(CONTRACT_ADDRESS, VAULT_ABI, signer);
      const depositTx = await vaultContract.deposit(tokenAddress, amountWei);

      setTxStatus('Waiting for deposit confirmation...');
      await depositTx.wait();

      setTxStatus('Deposit successful! ✅');

      // Update local state
      await fetchBalance(userAddress, tokenAddress);

      return true;
    } catch (err: any) {
      console.error('Deposit error:', err);
      setError(err.reason || err.message || 'Failed to deposit');
      setTxStatus(null);
      return false;
    } finally {
      setLoading(false);
    }
  };

  // Withdraw tokens from the vault using MetaMask
  const withdraw = async (tokenAddress: string, amount: string): Promise<boolean> => {
    setLoading(true);
    setError(null);
    setTxStatus(null);

    try {
      await ensureNetwork();

      if (!CONTRACT_ADDRESS) {
        throw new Error('Contract address not configured');
      }

      const { signer } = await getProviderAndSigner();
      const userAddress = await signer.getAddress();
      const amountWei = ethers.parseEther(amount);

      setTxStatus('Withdrawing tokens... Please confirm in MetaMask');
      const vaultContract = new ethers.Contract(CONTRACT_ADDRESS, VAULT_ABI, signer);
      const withdrawTx = await vaultContract.withdraw(tokenAddress, amountWei);

      setTxStatus('Waiting for withdrawal confirmation...');
      await withdrawTx.wait();

      setTxStatus('Withdrawal successful! ✅');

      // Refresh balance
      await fetchBalance(userAddress, tokenAddress);

      return true;
    } catch (err: any) {
      console.error('Withdraw error:', err);
      setError(err.reason || err.message || 'Failed to withdraw');
      setTxStatus(null);
      return false;
    } finally {
      setLoading(false);
    }
  };

  const value = {
    balance,
    totalDeposits,
    status,
    loading,
    error,
    txStatus,
    fetchBalance,
    fetchTotalDeposits,
    fetchStatus,
    estimateDeposit,
    estimateWithdraw,
    deposit,
    withdraw,
    clearError,
  };

  return (
    <VaultContext.Provider value={value}>
      {children}
    </VaultContext.Provider>
  );
};

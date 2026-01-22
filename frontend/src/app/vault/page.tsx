'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useWallet } from '@/context/WalletContext';
import { useVault } from '@/context/VaultContext';
import styles from './page.module.css';

export default function VaultPage() {
  const router = useRouter();
  const { address, isConnected } = useWallet();
  const {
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
  } = useVault();

  const [tokenAddress, setTokenAddress] = useState('');
  const [amount, setAmount] = useState('');
  const [operation, setOperation] = useState<'deposit' | 'withdraw'>('deposit');
  const statusFetchedRef = useRef(false);

  useEffect(() => {
    if (!isConnected) {
      router.push('/');
      return;
    }
    // Initial status fetch
    if (!statusFetchedRef.current) {
      statusFetchedRef.current = true;
      fetchStatus();
    }
  }, [isConnected, router]);

  // Reset state on operation switch
  useEffect(() => {
    clearError();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [operation]);


  const handleFetchBalance = async () => {
    if (!address || !tokenAddress) {
      alert('Please enter token address');
      return;
    }
    await fetchBalance(address, tokenAddress);
  };

  const handleFetchTotal = async () => {
    if (!tokenAddress) {
      alert('Please enter token address');
      return;
    }
    await fetchTotalDeposits(tokenAddress);
  };

  const handleEstimateGas = async () => {
    if (!tokenAddress || !amount) {
      alert('Please enter token address and amount');
      return;
    }

    try {
      let result;
      if (operation === 'deposit') {
        result = await estimateDeposit(tokenAddress, amount);
      } else {
        result = await estimateWithdraw(tokenAddress, amount);
      }

      if (result) {
        alert(`Estimated gas: ${result.data?.gasEstimate || result.gasEstimate || 'N/A'}`);
      }
    } catch (error: any) {
      alert(`Failed to estimate gas: ${error.message}`);
    }
  };

  const handleExecuteTransaction = async () => {
    if (!tokenAddress || !amount) {
      alert('Please enter token address and amount');
      return;
    }

    try {
      let success;
      if (operation === 'deposit') {
        success = await deposit(tokenAddress, amount);
      } else {
        success = await withdraw(tokenAddress, amount);
      }

      if (success) {
        setAmount(''); // Clear amount on success
      }
    } catch (error: any) {
      console.error('Transaction error:', error);
    }
  };

  if (!isConnected) {
    return null;
  }

  return (
    <main className={styles.main}>
      <div className={styles.container}>
        <h1 className={styles.title}>Vault Operations</h1>

        <div className={styles.infoSection}>
          <p className={styles.label}>Connected Address:</p>
          <p className={styles.value}>{address}</p>
        </div>

        {status && (
          <div className={styles.infoSection}>
            <p className={styles.label}>Contract Status:</p>
            <p className={`${styles.value} ${status.paused ? styles.error : ''}`}>
              {status.paused ? 'Paused' : 'Active'}
            </p>
          </div>
        )}

        <div className={styles.section}>
          <h2 className={styles.sectionTitle}>Token Configuration</h2>
          <input
            className={styles.input}
            type="text"
            placeholder="Token Address (0x...)"
            value={tokenAddress}
            onChange={(e) => setTokenAddress(e.target.value)}
          />
          <div className={styles.buttonRow}>
            <button
              className={styles.secondaryButton}
              onClick={handleFetchBalance}
              disabled={loading}
            >
              Get Balance
            </button>
            <button
              className={styles.secondaryButton}
              onClick={handleFetchTotal}
              disabled={loading}
            >
              Get Total
            </button>
          </div>
        </div>

        {balance && (
          <div className={styles.infoSection}>
            <p className={styles.label}>Your Vault Balance:</p>
            <p className={styles.value}>
              {balance.data?.balanceFormatted || balance.balanceFormatted || balance.balance || '0'} tokens
            </p>
          </div>
        )}

        {totalDeposits && (
          <div className={styles.infoSection}>
            <p className={styles.label}>Total Deposits:</p>
            <p className={styles.value}>
              {totalDeposits.data?.totalFormatted || totalDeposits.totalFormatted || totalDeposits.total || '0'} tokens
            </p>
          </div>
        )}

        <div className={styles.section}>
          <h2 className={styles.sectionTitle}>Vault Operations</h2>
          <div className={styles.tabContainer}>
            <button
              className={`${styles.tab} ${operation === 'deposit' ? styles.tabActive : ''}`}
              onClick={() => setOperation('deposit')}
            >
              Deposit
            </button>
            <button
              className={`${styles.tab} ${operation === 'withdraw' ? styles.tabActive : ''}`}
              onClick={() => setOperation('withdraw')}
            >
              Withdraw
            </button>
          </div>

          <input
            className={styles.input}
            type="text"
            placeholder="Amount (e.g., 100)"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />

          <div className={styles.buttonRow}>
            <button
              className={styles.primaryButton}
              onClick={handleEstimateGas}
              disabled={loading}
            >
              Estimate Gas
            </button>
            <button
              className={styles.primaryButton}
              onClick={handleExecuteTransaction}
              disabled={loading}
            >
              {loading ? 'Processing...' : operation === 'deposit' ? 'Deposit' : 'Withdraw'}
            </button>
          </div>
        </div>

        {txStatus && (
          <div className={styles.statusContainer}>
            <p className={styles.statusText}>{txStatus}</p>
          </div>
        )}

        {loading && !txStatus && (
          <div className={styles.loadingContainer}>
            <p>Loading...</p>
          </div>
        )}

        {error && (
          <div className={styles.errorContainer}>
            <p className={styles.errorText}>Error: {error}</p>
          </div>
        )}
      </div>
    </main>
  );
}

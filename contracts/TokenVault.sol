// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title TokenVault
 * @author DecryptCode Assessment
 * @notice A secure vault for depositing and withdrawing ERC20 tokens
 * @dev Implements deposit/withdraw functionality with pause capability and reentrancy protection
 *
 * Design Decisions:
 * - Uses SafeERC20 to handle non-standard ERC20 tokens (like USDT)
 * - ReentrancyGuard protects against reentrancy attacks on withdraw
 * - Pausable allows emergency stopping by the owner
 * - Nested mappings for efficient O(1) balance lookups
 * - Events include timestamps for historical tracking
 */
contract TokenVault is Ownable, Pausable, ReentrancyGuard {
    using SafeERC20 for IERC20;

    // ============ Storage ============

    /// @dev User address => Token address => Balance
    mapping(address => mapping(address => uint256)) private _balances;

    /// @dev Token address => Total deposits across all users
    mapping(address => uint256) private _totalDeposits;

    // ============ Events ============

    /// @notice Emitted when a user deposits tokens into the vault
    /// @param user The address of the user who deposited
    /// @param token The address of the ERC20 token deposited
    /// @param amount The amount of tokens deposited
    /// @param timestamp The block timestamp when the deposit occurred
    event Deposited(
        address indexed user,
        address indexed token,
        uint256 amount,
        uint256 timestamp
    );

    /// @notice Emitted when a user withdraws tokens from the vault
    /// @param user The address of the user who withdrew
    /// @param token The address of the ERC20 token withdrawn
    /// @param amount The amount of tokens withdrawn
    /// @param timestamp The block timestamp when the withdrawal occurred
    event Withdrawn(
        address indexed user,
        address indexed token,
        uint256 amount,
        uint256 timestamp
    );

    // ============ Errors ============

    /// @notice Thrown when attempting to deposit/withdraw zero amount
    error ZeroAmount();

    /// @notice Thrown when token address is zero address
    error InvalidTokenAddress();

    /// @notice Thrown when user tries to withdraw more than their balance
    error InsufficientBalance();

    // ============ Constructor ============

    /**
     * @notice Initializes the TokenVault contract
     * @dev Sets the deployer as the owner
     */
    constructor() Ownable(msg.sender) {}

    // ============ External Functions ============

    /**
     * @notice Deposit ERC20 tokens into the vault
     * @dev Requires prior token approval. Uses SafeERC20 for transfers.
     * @param token The address of the ERC20 token to deposit
     * @param amount The amount of tokens to deposit
     *
     * Requirements:
     * - Contract must not be paused
     * - Token address must not be zero address
     * - Amount must be greater than zero
     * - User must have approved this contract to spend tokens
     */
    function deposit(address token, uint256 amount) external whenNotPaused {
        if (token == address(0)) revert InvalidTokenAddress();
        if (amount == 0) revert ZeroAmount();

        // Checks-Effects-Interactions pattern to prevent reentrancy
        _balances[msg.sender][token] += amount;
        _totalDeposits[token] += amount;

        IERC20(token).safeTransferFrom(msg.sender, address(this), amount);

        emit Deposited(msg.sender, token, amount, block.timestamp);
    }

    /**
     * @notice Withdraw ERC20 tokens from the vault
     * @dev Protected by ReentrancyGuard to prevent reentrancy attacks
     * @param token The address of the ERC20 token to withdraw
     * @param amount The amount of tokens to withdraw
     *
     * Requirements:
     * - Contract must not be paused
     * - Token address must not be zero address
     * - Amount must be greater than zero
     * - User must have sufficient balance in the vault
     */
    function withdraw(address token, uint256 amount) external whenNotPaused nonReentrant {
        if (token == address(0)) revert InvalidTokenAddress();
        if (amount == 0) revert ZeroAmount();
        if (_balances[msg.sender][token] < amount) revert InsufficientBalance();

        // Checks-Effects-Interactions pattern
        _balances[msg.sender][token] -= amount;
        _totalDeposits[token] -= amount;

        IERC20(token).safeTransfer(msg.sender, amount);

        emit Withdrawn(msg.sender, token, amount, block.timestamp);
    }

    /**
     * @notice Pause the contract - disables deposits and withdrawals
     * @dev Only callable by the contract owner
     */
    function pause() external onlyOwner {
        _pause();
    }

    /**
     * @notice Unpause the contract - enables deposits and withdrawals
     * @dev Only callable by the contract owner
     */
    function unpause() external onlyOwner {
        _unpause();
    }

    // ============ View Functions ============

    /**
     * @notice Get the balance of a user for a specific token
     * @param user The address of the user
     * @param token The address of the ERC20 token
     * @return The user's balance of the specified token in the vault
     */
    function balanceOf(address user, address token) external view returns (uint256) {
        return _balances[user][token];
    }

    /**
     * @notice Get the total deposits for a specific token
     * @param token The address of the ERC20 token
     * @return The total amount of the specified token deposited in the vault
     */
    function totalDeposits(address token) external view returns (uint256) {
        return _totalDeposits[token];
    }
}

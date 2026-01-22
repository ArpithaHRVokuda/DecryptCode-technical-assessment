// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";

/**
 * @title MockToken
 * @notice A simple ERC20 token for testing the TokenVault contract
 * @dev Mints initial supply to the deployer for testing purposes
 */
contract MockToken is ERC20 {
    /**
     * @notice Creates a new MockToken with 1 million tokens minted to deployer
     */
    constructor() ERC20("Mock Token", "MOCK") {
        _mint(msg.sender, 1_000_000 * 10**18);
    }

    /**
     * @notice Mint tokens to a specific address (for testing)
     * @param to The address to mint tokens to
     * @param amount The amount of tokens to mint
     */
    function mint(address to, uint256 amount) external {
        _mint(to, amount);
    }
}

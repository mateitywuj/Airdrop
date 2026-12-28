// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";

/// @title WARD Utility Token
/// @notice Fixed-supply ERC-20 token with zero transfer fees and zero hidden minting.
contract WardToken is ERC20 {
    uint256 public constant MAX_SUPPLY = 100_000_000 * 1e18;

    constructor(address initialTreasury) ERC20("WARD", "WARD") {
        require(initialTreasury != address(0), "Invalid treasury");
        _mint(initialTreasury, MAX_SUPPLY);
    }
}

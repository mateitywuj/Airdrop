// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/utils/cryptography/MerkleProof.sol";

/// @title WARD Merkle Airdrop Distributor
/// @notice Allows eligible wallets to claim WARD allocations once per round using a Merkle proof.
///         Zero forced payment is required to claim an allocation.
contract WardDistributor is Ownable {
    using SafeERC20 for IERC20;

    IERC20 public immutable wardToken;
    bytes32 public merkleRoot;
    uint256 public currentRound = 1;

    mapping(uint256 => mapping(address => bool)) public hasClaimed;

    event Claimed(uint256 indexed round, address indexed account, uint256 amount);
    event RoundUpdated(uint256 indexed round, bytes32 newMerkleRoot);

    constructor(address _wardToken, bytes32 _initialRoot) Ownable(msg.sender) {
        require(_wardToken != address(0), "Invalid token");
        wardToken = IERC20(_wardToken);
        merkleRoot = _initialRoot;
    }

    function claim(uint256 amount, bytes32[] calldata merkleProof) external {
        require(!hasClaimed[currentRound][msg.sender], "Already claimed this round");
        require(merkleRoot != bytes32(0), "Round not active");

        bytes32 leaf = keccak256(bytes.concat(keccak256(abi.encode(msg.sender, amount))));
        require(MerkleProof.verify(merkleProof, merkleRoot, leaf), "Invalid claim proof");

        hasClaimed[currentRound][msg.sender] = true;
        wardToken.safeTransfer(msg.sender, amount);

        emit Claimed(currentRound, msg.sender, amount);
    }

    function startNextRound(bytes32 _newRoot) external onlyOwner {
        currentRound += 1;
        merkleRoot = _newRoot;
        emit RoundUpdated(currentRound, _newRoot);
    }

    function recoverUnclaimed(address recipient, uint256 amount) external onlyOwner {
        require(recipient != address(0), "Invalid recipient");
        wardToken.safeTransfer(recipient, amount);
    }
}

// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/// @title WARD Membership Settlement Contract
/// @notice Transparent exact-amount settlement forwarding USDC, USDT, or ETH directly to the treasury address.
///         Only requests the exact selected tier price — never unlimited allowances or multi-asset pulls.
contract WardSettlement is Ownable, ReentrancyGuard {
    using SafeERC20 for IERC20;

    enum TierId {
        Pro,
        Founding,
        Desk
    }

    address public immutable treasury;
    IERC20 public immutable usdc;
    IERC20 public immutable usdt;

    // Exact stablecoin prices (6 decimals for USDC / USDT)
    mapping(TierId => uint256) public stablecoinPrice;
    // Exact native ETH prices in wei (configurable by owner)
    mapping(TierId => uint256) public ethPriceWei;
    // Active membership tier recorded per member wallet
    mapping(address => uint8) public activeTierPlusOne;

    event MembershipActivated(
        address indexed member,
        TierId indexed tier,
        address indexed asset,
        uint256 exactAmount
    );

    event TierPricesUpdated(TierId indexed tier, uint256 stableAmount, uint256 weiAmount);

    constructor(
        address _treasury,
        address _usdc,
        address _usdt,
        uint256 _proEthWei,
        uint256 _foundingEthWei,
        uint256 _deskEthWei
    ) Ownable(msg.sender) {
        require(_treasury != address(0), "Invalid treasury");
        require(_usdc != address(0), "Invalid USDC");
        require(_usdt != address(0), "Invalid USDT");

        treasury = _treasury;
        usdc = IERC20(_usdc);
        usdt = IERC20(_usdt);

        stablecoinPrice[TierId.Pro] = 299 * 1e6;
        stablecoinPrice[TierId.Founding] = 499 * 1e6;
        stablecoinPrice[TierId.Desk] = 1499 * 1e6;

        ethPriceWei[TierId.Pro] = _proEthWei;
        ethPriceWei[TierId.Founding] = _foundingEthWei;
        ethPriceWei[TierId.Desk] = _deskEthWei;
    }

    /// @notice Purchase a membership tier using exact USDC or USDT amount.
    function activateWithStablecoin(TierId tier, bool useUsdt) external nonReentrant {
        uint256 exactAmount = stablecoinPrice[tier];
        require(exactAmount > 0, "Tier unavailable");

        IERC20 token = useUsdt ? usdt : usdc;
        token.safeTransferFrom(msg.sender, treasury, exactAmount);

        activeTierPlusOne[msg.sender] = uint8(tier) + 1;
        emit MembershipActivated(msg.sender, tier, address(token), exactAmount);
    }

    /// @notice Purchase a membership tier using exact native ETH (refunds any excess).
    function activateWithEth(TierId tier) external payable nonReentrant {
        uint256 exactWei = ethPriceWei[tier];
        require(exactWei > 0, "ETH payment paused");
        require(msg.value >= exactWei, "Insufficient ETH sent");

        (bool sent, ) = payable(treasury).call{value: exactWei}("");
        require(sent, "Treasury transfer failed");

        uint256 refund = msg.value - exactWei;
        if (refund > 0) {
            (bool refunded, ) = payable(msg.sender).call{value: refund}("");
            require(refunded, "Refund failed");
        }

        activeTierPlusOne[msg.sender] = uint8(tier) + 1;
        emit MembershipActivated(msg.sender, tier, address(0), exactWei);
    }

    function setTierPrices(TierId tier, uint256 stableAmount, uint256 weiAmount) external onlyOwner {
        stablecoinPrice[tier] = stableAmount;
        ethPriceWei[tier] = weiAmount;
        emit TierPricesUpdated(tier, stableAmount, weiAmount);
    }
}

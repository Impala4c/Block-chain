// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";
import "./BookingMath.sol";

contract WorkshopBooking is Ownable {
    uint256 public capacity;
    uint256 public unitPrice;
    uint256 public totalBooked;

    mapping(address => uint256) public credits;
    mapping(address => uint256) public seats;

    constructor(uint256 C, uint256 P) Ownable(msg.sender) {
        require(C > 0, "Capacity must be positive");
        require(P > 0, "Price must be positive");

        capacity = C;
        unitPrice = P;
    }

    modifier positiveQuantity(uint256 quantity) {
        require(quantity > 0, "Quantity must be positive");
        _;
    }
}
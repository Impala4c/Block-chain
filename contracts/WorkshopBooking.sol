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

    function grantCredits(
        address student,
        uint256 amount
    ) external onlyOwner {
        credits[student] += amount;
    }

    function book(
        uint256 quantity
    ) external positiveQuantity(quantity) {

        uint256 cost = BookingMath.cost(quantity, unitPrice);

        require(
            totalBooked + quantity <= capacity,
            "Not enough seats"
        );

        require(
            credits[msg.sender] >= cost,
            "Not enough credits"
        );

        credits[msg.sender] -= cost;
        seats[msg.sender] += quantity;
        totalBooked += quantity;
    }

    function cancel(
        uint256 quantity
    ) external positiveQuantity(quantity) {

        require(
            seats[msg.sender] >= quantity,
            "Not enough booked seats"
        );

        uint256 refund = BookingMath.cost(quantity, unitPrice);

        seats[msg.sender] -= quantity;
        totalBooked -= quantity;
        credits[msg.sender] += refund;
    }
}

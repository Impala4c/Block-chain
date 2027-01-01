# Workshop Booking System

Blockchain Technologies — Assignment 2

**Author:** Mansur Adan  
**Group:** CS-2416  
**University:** Astana IT University

## Project Overview

A Solidity-based workshop booking system that allows students
to reserve and cancel seats using practice credits.

The contract owner grants credits to students. Each student
can independently manage their bookings.

The project includes two contract versions, automated tests,
local deployment and a controlled gas comparison.

## Technologies

- Solidity 0.8.30
- Hardhat 3
- OpenZeppelin Contracts 5.x
- Ethers.js 6
- TypeScript
- Mocha and Chai

## Project Structure

```text
Block-chain/
├── contracts/
│   ├── BookingMath.sol
│   ├── WorkshopBooking.sol
│   └── WorkshopBookingImmutable.sol
├── scripts/
│   ├── deploy.ts
│   └── compare-gas.ts
├── test/
│   ├── WorkshopBooking.ts
│   └── WorkshopBookingImmutable.ts
├── evidence/
├── hardhat.config.ts
├── coverage_results.txt
├── test_results.txt
└── package.json
```

## Contract Parameters

| Parameter | Value |
|---|---:|
| Workshop capacity | 14 |
| Price per seat | 3 credits |
| Initial total booked | 0 |

## Smart Contracts

- **BookingMath.sol:** Calculates booking costs and refunds.
- **WorkshopBooking.sol:** Baseline booking contract.
- **WorkshopBookingImmutable.sol:** Optimized version using an immutable unit price.

## Contract Functions

| Function | Description |
|---|---|
| grantCredits() | Owner grants credits to a student |
| book() | Student reserves available seats |
| cancel() | Student cancels seats and receives a refund |
| availableSeats() | Returns the number of available seats |
| credits() | Returns the student's credit balance |
| seats() | Returns the student's booked quantity |

Access control is implemented using OpenZeppelin Ownable.

Invalid operations revert without changing the relevant
contract state.

Practice credits are internal accounting units, not ETH
or ERC-20 tokens.

## Installation

```bash
git clone https://github.com/Impala4c/Block-chain.git
cd Block-chain
npm ci
```

## Compilation

```bash
npx hardhat build
```

## Testing

```bash
npx hardhat test
```

### Test Results

| Scenario | Baseline | Immutable |
|---|---|---|
| T1 - Constructor | PASS | PASS |
| T2 - Grant succeeds | PASS | PASS |
| T3 - Grant rejects | PASS | PASS |
| T4 - First booking | PASS | PASS |
| T5 - Repeat booking | PASS | PASS |
| T6 - Zero booking | PASS | PASS |
| T7 - Credit limit | PASS | PASS |
| T8 - Capacity limit | PASS | PASS |
| T9 - Partial cancellation | PASS | PASS |
| T10 - Cancel rejects | PASS | PASS |

**Total: 32 passing tests.**

[Full test results](evidence/all_tests.txt)

## Code Coverage

```bash
npx hardhat test test/WorkshopBooking.ts --coverage
```

| Contract | Line Coverage | Statement Coverage |
|---|---:|---:|
| BookingMath.sol | 100% | 100% |
| WorkshopBooking.sol | 100% | 100% |

OpenZeppelin dependencies are excluded from the recorded
coverage report.

[Coverage results](coverage_results.txt)

## Local Deployment

Start the local Hardhat node:

```bash
npx hardhat node
```

In a second terminal:

```bash
npx hardhat run scripts/deploy.ts --network localhost
```

### Deployment Results

Local chain ID: 31337.

| Operation | Credits | Seats | Available | Gas Used |
|---|---:|---:|---:|---:|
| Deployment | 0 | 0 | 14 | 972729 |
| Grant credits | 9 | 0 | 14 | 48588 |
| Book two seats | 3 | 2 | 12 | 78634 |
| Cancel one seat | 6 | 1 | 13 | 42011 |

All observed states matched the predicted results.

[Deployment evidence](evidence/deployment.json)

## Gas Optimization

The immutable contract changes unitPrice from an ordinary
storage variable to an immutable variable while preserving
the external API and booking behavior.

Run the comparison with the local node running:

```bash
npx hardhat run scripts/compare-gas.ts --network localhost
```

### Gas Comparison

| Operation | Baseline | Immutable |
|---|---:|---:|
| Deployment | 972729 | 969424 |
| First book(1) | 78634 | 76534 |

- Absolute booking gas reduction: 2100 gas.
- Percentage reduction: 2.6706%.
- Both versions passed identical functional tests.

The experiment uses identical compiler settings, actors,
constructor arguments and initial credit balances.

[Gas comparison results](evidence/gas_comparison.txt)

## Conclusion

The project demonstrates smart contract development,
access control, state management, event logging,
automated testing and gas optimization.

The immutable version reduces booking gas consumption
while preserving the tested functionality of the
baseline contract.

All experiments were conducted on a local development
blockchain without real cryptocurrency.

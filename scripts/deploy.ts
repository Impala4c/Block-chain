import { network } from "hardhat";
import { writeFileSync } from "node:fs";
import assert from "node:assert/strict";
import type { ContractTransactionResponse } from "ethers";

const { ethers } = await network.create();

const [owner, studentA, studentB] = await ethers.getSigners();

const C = 14n;
const P = 3n;

const chain = await ethers.provider.getNetwork();

const booking = await ethers.deployContract(
    "WorkshopBooking",
    [C, P],
    owner
);

await booking.waitForDeployment();

const evidence: object[] = [];

async function record(
    operation: string,
    tx: ContractTransactionResponse
) {
    const receipt = await tx.wait();

    if (!receipt) {
        throw new Error("Transaction receipt not found");
    }

    assert.equal(receipt.status, 1);

    const events = receipt.logs.flatMap((log) => {
        try {
            const decoded = booking.interface.parseLog({
                topics: log.topics,
                data: log.data
            });

            if (!decoded) return [];

            return [{
                name: decoded.name,
                args: Array.from(decoded.args)
            }];
        } catch {
            return [];
        }
    });

    const result = {
        operation,
        hash: tx.hash,
        gasUsed: receipt.gasUsed,
        blockNumber: receipt.blockNumber,
        status: receipt.status,
        events,
        receipt: receipt.toJSON()
    };

    evidence.push(result);

    console.log("\n=== " + operation + " ===");
    console.log("Transaction hash:", tx.hash);
    console.log("Gas used:", receipt.gasUsed.toString());
    console.log("Block number:", receipt.blockNumber);
    console.log("Events:", events);

    return result;
}

async function checkState(
    expected: bigint[]
) {
    const state = [
        await booking.credits(studentA.address),
        await booking.seats(studentA.address),
        await booking.totalBooked(),
        await booking.availableSeats()
    ];

    console.log("Credits A:", state[0].toString());
    console.log("Seats A:", state[1].toString());
    console.log("Total booked:", state[2].toString());
    console.log("Available seats:", state[3].toString());

    assert.deepEqual(state, expected);

    evidence.push({
        creditsA: state[0],
        seatsA: state[1],
        totalBooked: state[2],
        availableSeats: state[3]
    });

    console.log("Prediction check: PASS");
}

const deployment = {
    chainId: chain.chainId,
    contractAddress: await booking.getAddress(),
    owner: await booking.owner(),
    studentA: studentA.address,
    studentB: studentB.address,
    constructorArguments: [C, P]
};

console.log("=== DEPLOYMENT INFORMATION ===");
console.log(deployment);

assert.equal(await booking.owner(), owner.address);
assert.equal(await booking.capacity(), C);
assert.equal(await booking.unitPrice(), P);

evidence.push(deployment);

// Deployment
await record(
    "Deployment",
    booking.deploymentTransaction()!
);

await checkState([0n, 0n, 0n, 14n]);

// Grant credits
const grant = await record(
    "Grant credits",
    await booking.grantCredits(studentA.address, 3n * P)
);

assert.deepEqual(
    grant.events.find(e => e.name === "CreditsGranted")?.args,
    [studentA.address, 9n]
);

await checkState([9n, 0n, 0n, 14n]);

// Booking
const book = await record(
    "Book two seats",
    await booking.connect(studentA).book(2n)
);

assert.deepEqual(
    book.events.find(e => e.name === "SeatsBooked")?.args,
    [studentA.address, 2n, 6n]
);

await checkState([3n, 2n, 2n, 12n]);

// Cancellation
const cancel = await record(
    "Cancel one seat",
    await booking.connect(studentA).cancel(1n)
);

assert.deepEqual(
    cancel.events.find(e => e.name === "SeatsCancelled")?.args,
    [studentA.address, 1n, 3n]
);

await checkState([6n, 1n, 1n, 13n]);

// Save full evidence
writeFileSync(
    "evidence/deployment.json",
    JSON.stringify(
        evidence,
        (_, value) =>
            typeof value === "bigint"
                ? value.toString()
                : value,
        2
    )
);

console.log("\nAll prediction checks passed.");
console.log("Evidence saved to evidence/deployment.json");

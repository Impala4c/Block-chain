import { network } from "hardhat";
import { writeFileSync } from "node:fs";
import assert from "node:assert/strict";

const { ethers } = await network.create();

const [owner, studentA] = await ethers.getSigners();

const C = 14n;
const P = 3n;

async function measure(
    name: "WorkshopBooking" | "WorkshopBookingImmutable"
) {
    const booking = await ethers.deployContract(
        name,
        [C, P],
        owner
    );

    await booking.waitForDeployment();

    const deploymentTx = booking.deploymentTransaction()!;
    const deploymentReceipt = (await deploymentTx.wait())!;

    assert.equal(deploymentReceipt.status, 1);

    // Same initial credit balance
    const grantTx = await booking.grantCredits(
        studentA.address,
        3n * P
    );

    const grantReceipt = (await grantTx.wait())!;

    assert.equal(grantReceipt.status, 1);

    // Verify identical starting conditions
    assert.equal(await booking.owner(), owner.address);
    assert.equal(await booking.capacity(), C);
    assert.equal(await booking.unitPrice(), P);

    assert.equal(
        await booking.credits(studentA.address), 9n
    );

    assert.equal(
        await booking.seats(studentA.address), 0n
    );

    assert.equal(await booking.totalBooked(), 0n);
    assert.equal(await booking.availableSeats(), 14n);

    // First booking of exactly one seat
    const bookTx = await booking
        .connect(studentA)
        .book(1n);

    const bookReceipt = (await bookTx.wait())!;

    assert.equal(bookReceipt.status, 1);

    // Verify identical behaviour
    assert.equal(
        await booking.credits(studentA.address), 6n
    );

    assert.equal(
        await booking.seats(studentA.address), 1n
    );

    assert.equal(await booking.totalBooked(), 1n);
    assert.equal(await booking.availableSeats(), 13n);

    return {
        contract: name,
        address: await booking.getAddress(),

        deploymentGas: deploymentReceipt.gasUsed,
        bookingGas: bookReceipt.gasUsed,

        deploymentHash: deploymentTx.hash,
        grantHash: grantTx.hash,
        bookingHash: bookTx.hash,

        deploymentReceipt: deploymentReceipt.toJSON(),
        grantReceipt: grantReceipt.toJSON(),
        bookingReceipt: bookReceipt.toJSON()
    };
}

const baseline = await measure("WorkshopBooking");

const immutable = await measure(
    "WorkshopBookingImmutable"
);

const baselineGas = Number(baseline.bookingGas);
const immutableGas = Number(immutable.bookingGas);

const difference = immutableGas - baselineGas;

const absoluteDifference = Math.abs(difference);

const percentageChange =
    (difference / baselineGas) * 100;

console.log("\n=== GAS COMPARISON ===");

console.table([
    {
        Version: "Baseline",
        Deployment: baseline.deploymentGas.toString(),
        "Book(1)": baseline.bookingGas.toString()
    },
    {
        Version: "Immutable",
        Deployment: immutable.deploymentGas.toString(),
        "Book(1)": immutable.bookingGas.toString()
    }
]);

console.log(
    "Signed difference:", difference, "gas"
);

console.log(
    "Absolute difference:", absoluteDifference, "gas"
);

console.log(
    "Percentage change:", percentageChange.toFixed(4), "%"
);

const result = {
    chainId: (await ethers.provider.getNetwork()).chainId,
    owner: owner.address,
    student: studentA.address,
    capacity: C,
    price: P,
    initialCredits: 3n * P,
    bookingQuantity: 1,

    baseline,
    immutable,

    difference,
    absoluteDifference,
    percentageChange
};

writeFileSync(
    "evidence/gas_comparison.json",
    JSON.stringify(
        result,
        (_, value) =>
            typeof value === "bigint"
                ? value.toString()
                : value,
        2
    )
);

console.log(
    "Results saved to evidence/gas_comparison.json"
);


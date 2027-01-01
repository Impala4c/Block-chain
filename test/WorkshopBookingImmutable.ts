import { expect } from "chai";
import { network } from "hardhat";

const { ethers } = await network.create();

const C = 14n;
const P = 3n;

describe("WorkshopBookingImmutable", function () {

    // Fresh deployment for each test
    async function deploy() {
        const [owner, studentA, studentB] =
            await ethers.getSigners();

        const booking = await ethers.deployContract(
            "WorkshopBookingImmutable", [C, P]
        );

        await booking.waitForDeployment();

        return { booking, owner, studentA, studentB };
    }

    type Fixture = Awaited<ReturnType<typeof deploy>>;

    // Check expected contract state
    async function checkState(
        f: Fixture,
        creditsA: bigint,
        seatsA: bigint,
        creditsB: bigint,
        seatsB: bigint,
        total: bigint
    ) {
        const { booking, studentA, studentB } = f;

        expect(await booking.credits(studentA.address))
            .to.equal(creditsA);

        expect(await booking.seats(studentA.address))
            .to.equal(seatsA);

        expect(await booking.credits(studentB.address))
            .to.equal(creditsB);

        expect(await booking.seats(studentB.address))
            .to.equal(seatsB);

        expect(await booking.totalBooked())
            .to.equal(total);

        expect(await booking.availableSeats())
            .to.equal(C - total);
    }

    // Capture contract state before and after failed operations
    async function snapshot(f: Fixture) {
        const { booking, owner, studentA, studentB } = f;

        const addresses = [
            owner.address,
            studentA.address,
            studentB.address,
            ethers.ZeroAddress
        ];

        return {
            owner: await booking.owner(),
            capacity: await booking.capacity(),
            unitPrice: await booking.unitPrice(),
            totalBooked: await booking.totalBooked(),
            availableSeats: await booking.availableSeats(),

            accounts: await Promise.all(
                addresses.map(async (address) => ({
                    address,
                    credits: await booking.credits(address),
                    seats: await booking.seats(address)
                }))
            )
        };
    }

    // Verify revert and unchanged contract state
    async function checkRejected(
        f: Fixture,
        operation: () => Promise<unknown>
    ) {
        const before = await snapshot(f);

        await expect(operation()).to.be.revert(ethers);

        const after = await snapshot(f);

        expect(after).to.deep.equal(before);
    }


    // ================= T1 =================

    it("T1: Constructor initializes correct state", async function () {
        const f = await deploy();

        expect(await f.booking.owner())
            .to.equal(f.owner.address);

        expect(await f.booking.capacity()).to.equal(C);
        expect(await f.booking.unitPrice()).to.equal(P);

        await checkState(f, 0n, 0n, 0n, 0n, 0n);
    });

    it("T1: Constructor rejects zero capacity", async function () {
        const factory = await ethers.getContractFactory(
            "WorkshopBookingImmutable"
        );

        await expect(
            factory.deploy(0n, P)
        ).to.be.revert(ethers);
    });

    it("T1: Constructor rejects zero price", async function () {
        const factory = await ethers.getContractFactory(
            "WorkshopBookingImmutable"
        );

        await expect(
            factory.deploy(C, 0n)
        ).to.be.revert(ethers);
    });


    // ================= T2 =================

    it("T2: Owner grants credits and emits correct event", async function () {
        const f = await deploy();

        await expect(
            f.booking.grantCredits(f.studentA.address, 9n)
        )
            .to.emit(f.booking, "CreditsGranted")
            .withArgs(f.studentA.address, 9n);

        await checkState(f, 9n, 0n, 0n, 0n, 0n);
    });


    // ================= T3 =================

    it("T3: Non-owner cannot grant credits", async function () {
        const f = await deploy();

        await f.booking.grantCredits(f.studentA.address, 9n);

        await checkRejected(f, () =>
            f.booking.connect(f.studentA)
                .grantCredits(f.studentB.address, 9n)
        );
    });

    it("T3: Cannot grant credits to zero address", async function () {
        const f = await deploy();

        await checkRejected(f, () =>
            f.booking.grantCredits(ethers.ZeroAddress, 9n)
        );
    });

    it("T3: Cannot grant zero credits", async function () {
        const f = await deploy();

        await f.booking.grantCredits(f.studentA.address, 9n);

        await checkRejected(f, () =>
            f.booking.grantCredits(f.studentA.address, 0n)
        );
    });


    // ================= T4 =================

    it("T4: First booking updates state and emits event", async function () {
        const f = await deploy();

        await f.booking.grantCredits(f.studentA.address, 9n);

        await expect(
            f.booking.connect(f.studentA).book(2n)
        )
            .to.emit(f.booking, "SeatsBooked")
            .withArgs(f.studentA.address, 2n, 6n);

        await checkState(f, 3n, 2n, 0n, 0n, 2n);
    });


    // ================= T5 =================

    it("T5: Repeat booking accumulates without affecting student B", async function () {
        const f = await deploy();

        await f.booking.grantCredits(f.studentA.address, 12n);
        await f.booking.grantCredits(f.studentB.address, 9n);

        await f.booking.connect(f.studentB).book(1n);
        await f.booking.connect(f.studentA).book(2n);

        await checkState(f, 6n, 2n, 6n, 1n, 3n);

        await expect(
            f.booking.connect(f.studentA).book(1n)
        )
            .to.emit(f.booking, "SeatsBooked")
            .withArgs(f.studentA.address, 1n, 3n);

        await checkState(f, 3n, 3n, 6n, 1n, 4n);
    });


    // ================= T6 =================

    it("T6: Zero booking reverts without changing state", async function () {
        const f = await deploy();

        await f.booking.grantCredits(f.studentA.address, 9n);

        await checkRejected(f, () =>
            f.booking.connect(f.studentA).book(0n)
        );
    });


    // ================= T7 =================

    it("T7: Insufficient credits reject booking", async function () {
        const f = await deploy();

        await f.booking.grantCredits(f.studentA.address, 2n);

        expect(await f.booking.availableSeats()).to.equal(C);

        await checkRejected(f, () =>
            f.booking.connect(f.studentA).book(1n)
        );
    });


    // ================= T8 =================

    it("T8: Booking above remaining capacity is rejected", async function () {
        const f = await deploy();

        await f.booking.grantCredits(f.studentA.address, 9n);
        await f.booking.grantCredits(f.studentB.address, 100n);

        await f.booking.connect(f.studentA).book(2n);

        expect(await f.booking.availableSeats()).to.equal(12n);

        expect(await f.booking.credits(f.studentB.address))
            .to.equal(100n);

        await checkRejected(f, () =>
            f.booking.connect(f.studentB).book(13n)
        );
    });


    // ================= T9 =================

    it("T9: Partial cancellation refunds credits and emits event", async function () {
        const f = await deploy();

        await f.booking.grantCredits(f.studentA.address, 9n);
        await f.booking.connect(f.studentA).book(2n);

        await checkState(f, 3n, 2n, 0n, 0n, 2n);

        await expect(
            f.booking.connect(f.studentA).cancel(1n)
        )
            .to.emit(f.booking, "SeatsCancelled")
            .withArgs(f.studentA.address, 1n, 3n);

        await checkState(f, 6n, 1n, 0n, 0n, 1n);
    });


    // ================= T10 =================

    it("T10: Zero cancellation is rejected", async function () {
        const f = await deploy();

        await f.booking.grantCredits(f.studentA.address, 9n);
        await f.booking.connect(f.studentA).book(2n);

        await checkRejected(f, () =>
            f.booking.connect(f.studentA).cancel(0n)
        );
    });

    it("T10: Cancellation above booked quantity is rejected", async function () {
        const f = await deploy();

        await f.booking.grantCredits(f.studentA.address, 9n);
        await f.booking.connect(f.studentA).book(2n);

        await checkRejected(f, () =>
            f.booking.connect(f.studentA).cancel(3n)
        );
    });

    it("T10: Student without booking cannot cancel", async function () {
        const f = await deploy();

        await f.booking.grantCredits(f.studentA.address, 9n);
        await f.booking.connect(f.studentA).book(2n);

        await checkRejected(f, () =>
            f.booking.connect(f.studentB).cancel(1n)
        );
    });

});

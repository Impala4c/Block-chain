import { expect } from "chai";
import { network } from "hardhat";

const { ethers } = await network.create();

describe("WorkshopBooking", function () {

    async function deploy() {
        const [owner, studentA, studentB] =
            await ethers.getSigners();

        const booking = await ethers.deployContract(
            "WorkshopBooking", [14, 3]
        );

        await booking.waitForDeployment();

        return { booking, owner, studentA, studentB };
    }

    it("Correct initial state", async function () {
        const { booking, owner } = await deploy();

        expect(await booking.owner()).to.equal(owner.address);
        expect(await booking.capacity()).to.equal(14n);
        expect(await booking.unitPrice()).to.equal(3n);
        expect(await booking.totalBooked()).to.equal(0n);
    });

    it("Owner can grant credits", async function () {
        const { booking, studentA } = await deploy();

        await booking.grantCredits(studentA.address, 9);

        expect(await booking.credits(studentA.address))
            .to.equal(9n);
    });

    it("Student can book two seats", async function () {
        const { booking, studentA } = await deploy();

        await booking.grantCredits(studentA.address, 9);
        await booking.connect(studentA).book(2);

        expect(await booking.credits(studentA.address))
            .to.equal(3n);

        expect(await booking.seats(studentA.address))
            .to.equal(2n);

        expect(await booking.totalBooked()).to.equal(2n);
    });

    it("Student can cancel one seat", async function () {
        const { booking, studentA } = await deploy();

        await booking.grantCredits(studentA.address, 9);
        await booking.connect(studentA).book(2);
        await booking.connect(studentA).cancel(1);

        expect(await booking.credits(studentA.address))
            .to.equal(6n);

        expect(await booking.seats(studentA.address))
            .to.equal(1n);

        expect(await booking.totalBooked()).to.equal(1n);
    });

    it("Non-owner cannot grant credits", async function () {
        const { booking, studentA } = await deploy();

        await expect(
            booking.connect(studentA)
                .grantCredits(studentA.address, 9)
        ).to.be.revert(ethers);
    });

    it("Cannot book zero seats", async function () {
        const { booking, studentA } = await deploy();

        await expect(
            booking.connect(studentA).book(0)
        ).to.be.revert(ethers);
    });

    it("Cannot cancel zero seats", async function () {
        const { booking, studentA } = await deploy();

        await expect(
            booking.connect(studentA).cancel(0)
        ).to.be.revert(ethers);
    });

    it("Cannot book without enough credits", async function () {
        const { booking, studentA } = await deploy();

        await expect(
            booking.connect(studentA).book(1)
        ).to.be.revert(ethers);
    });

    it("Cannot exceed capacity", async function () {
        const { booking, studentA } = await deploy();

        await booking.grantCredits(studentA.address, 100);

        await expect(
            booking.connect(studentA).book(15)
        ).to.be.revert(ethers);
    });

    it("Cannot cancel more seats than booked", async function () {
        const { booking, studentA } = await deploy();

        await booking.grantCredits(studentA.address, 9);
        await booking.connect(studentA).book(2);

        await expect(
            booking.connect(studentA).cancel(3)
        ).to.be.revert(ethers);
    });

});

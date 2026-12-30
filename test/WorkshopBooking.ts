import { expect } from "chai";
import { network } from "hardhat";

const { ethers } = await network.create();

describe("WorkshopBooking", function () {

    it("Should deploy with correct parameters", async function () {
        const [owner] = await ethers.getSigners();

        const booking = await ethers.deployContract(
            "WorkshopBooking", [14, 3]
        );

        await booking.waitForDeployment();

        expect(await booking.capacity()).to.equal(14n);
        expect(await booking.unitPrice()).to.equal(3n);
        expect(await booking.totalBooked()).to.equal(0n);
        expect(await booking.owner()).to.equal(owner.address);

        console.log("Contract address:", await booking.getAddress());
        console.log("Capacity:", await booking.capacity());
        console.log("Unit price:", await booking.unitPrice());
        console.log("Owner:", await booking.owner());
    });

});

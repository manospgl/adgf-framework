/**
 * GovernanceAgentDelegation - Test Suite
 * Agentic DAO Governance Framework (ADGF)
 */

const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("GovernanceAgentDelegation", function () {
  let contract;
  let delegator, agent, governor, other;

  const THIRTY_DAYS = 30 * 24 * 60 * 60;
  const NINETY_DAYS = 90 * 24 * 60 * 60;

  beforeEach(async function () {
    [delegator, agent, governor, other] = await ethers.getSigners();
    const Factory = await ethers.getContractFactory("GovernanceAgentDelegation");
    contract = await Factory.deploy();
    await contract.waitForDeployment();
  });

  describe("Deployment", function () {
    it("should have correct castVote selector", async function () {
      const expected = ethers.id("castVote(uint256,uint8)").slice(0, 10);
      expect(await contract.CAST_VOTE_SELECTOR()).to.equal(expected);
    });

    it("should have correct castVoteWithReason selector", async function () {
      const expected = ethers.id("castVoteWithReason(uint256,uint8,string)").slice(0, 10);
      expect(await contract.CAST_VOTE_REASON_SELECTOR()).to.equal(expected);
    });

    it("should start with zero delegations", async function () {
      expect(await contract.getDelegationCount()).to.equal(0);
    });
  });

  describe("createDelegation", function () {
    it("should create a valid delegation", async function () {
      const tx = await contract.createDelegation(
        agent.address, governor.address, THIRTY_DAYS
      );
      await expect(tx)
        .to.emit(contract, "DelegationCreated")
        .withArgs(0, delegator.address, agent.address, governor.address, anyValue);

      expect(await contract.getDelegationCount()).to.equal(1);
    });

    it("should reject zero duration", async function () {
      await expect(
        contract.createDelegation(agent.address, governor.address, 0)
      ).to.be.revertedWithCustomError(contract, "InvalidDuration");
    });

    it("should reject duration exceeding 90 days", async function () {
      await expect(
        contract.createDelegation(agent.address, governor.address, NINETY_DAYS + 1)
      ).to.be.revertedWithCustomError(contract, "InvalidDuration");
    });

    it("should reject zero agent address", async function () {
      await expect(
        contract.createDelegation(ethers.ZeroAddress, governor.address, THIRTY_DAYS)
      ).to.be.revertedWithCustomError(contract, "InvalidAddress");
    });

    it("should reject zero governor address", async function () {
      await expect(
        contract.createDelegation(agent.address, ethers.ZeroAddress, THIRTY_DAYS)
      ).to.be.revertedWithCustomError(contract, "InvalidAddress");
    });

    it("should only allow vote selectors", async function () {
      await contract.createDelegation(agent.address, governor.address, THIRTY_DAYS);
      const selectors = await contract.getAllowedSelectors(0);
      expect(selectors.length).to.equal(2);
      expect(selectors[0]).to.equal(await contract.CAST_VOTE_SELECTOR());
      expect(selectors[1]).to.equal(await contract.CAST_VOTE_REASON_SELECTOR());
    });
  });

  describe("validateDelegation", function () {
    beforeEach(async function () {
      await contract.createDelegation(agent.address, governor.address, THIRTY_DAYS);
    });

    it("should validate a correct delegation", async function () {
      const castVoteSel = await contract.CAST_VOTE_SELECTOR();
      expect(
        await contract.validateDelegation(0, agent.address, governor.address, castVoteSel)
      ).to.equal(true);
    });

    it("should validate castVoteWithReason", async function () {
      const sel = await contract.CAST_VOTE_REASON_SELECTOR();
      expect(
        await contract.validateDelegation(0, agent.address, governor.address, sel)
      ).to.equal(true);
    });

    it("should reject unauthorized function selectors", async function () {
      const proposeSel = ethers.id("propose(address[],uint256[],bytes[],string)").slice(0, 10);
      expect(
        await contract.validateDelegation(0, agent.address, governor.address, proposeSel)
      ).to.equal(false);
    });

    it("should reject wrong agent address", async function () {
      const sel = await contract.CAST_VOTE_SELECTOR();
      expect(
        await contract.validateDelegation(0, other.address, governor.address, sel)
      ).to.equal(false);
    });

    it("should reject wrong governor address", async function () {
      const sel = await contract.CAST_VOTE_SELECTOR();
      expect(
        await contract.validateDelegation(0, agent.address, other.address, sel)
      ).to.equal(false);
    });

    it("should reject invalid delegation ID", async function () {
      const sel = await contract.CAST_VOTE_SELECTOR();
      expect(
        await contract.validateDelegation(999, agent.address, governor.address, sel)
      ).to.equal(false);
    });
  });

  describe("revokeDelegation", function () {
    beforeEach(async function () {
      await contract.createDelegation(agent.address, governor.address, THIRTY_DAYS);
    });

    it("should allow delegator to revoke", async function () {
      await expect(contract.revokeDelegation(0))
        .to.emit(contract, "DelegationRevoked")
        .withArgs(0, delegator.address);

      expect(await contract.isDelegationValid(0)).to.equal(false);
    });

    it("should reject revocation by non-delegator", async function () {
      await expect(
        contract.connect(other).revokeDelegation(0)
      ).to.be.revertedWithCustomError(contract, "NotDelegator");
    });

    it("should reject double revocation", async function () {
      await contract.revokeDelegation(0);
      await expect(
        contract.revokeDelegation(0)
      ).to.be.revertedWithCustomError(contract, "DelegationNotActive");
    });

    it("should invalidate delegation after revocation", async function () {
      await contract.revokeDelegation(0);
      const sel = await contract.CAST_VOTE_SELECTOR();
      expect(
        await contract.validateDelegation(0, agent.address, governor.address, sel)
      ).to.equal(false);
    });
  });

  describe("renewDelegation", function () {
    beforeEach(async function () {
      await contract.createDelegation(agent.address, governor.address, THIRTY_DAYS);
    });

    it("should allow delegator to renew", async function () {
      await expect(contract.renewDelegation(0, THIRTY_DAYS))
        .to.emit(contract, "DelegationRenewed");
    });

    it("should reject renewal by non-delegator", async function () {
      await expect(
        contract.connect(other).renewDelegation(0, THIRTY_DAYS)
      ).to.be.revertedWithCustomError(contract, "NotDelegator");
    });
  });

  // Helper: match any value in event args
  const anyValue = ethers.MaxUint256; // Placeholder
});

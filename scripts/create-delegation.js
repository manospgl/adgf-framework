/**
 * Create Delegation Script
 * Agentic DAO Governance Framework (ADGF)
 *
 * Creates a vote-only delegation for the governance agent's smart account.
 *
 * Usage:
 *   npx hardhat run scripts/create-delegation.js --network sepolia
 *
 * Required .env variables:
 *   DELEGATION_CONTRACT_ADDRESS - Deployed GovernanceAgentDelegation address
 *   SMART_ACCOUNT_ADDRESS - Agent's ERC-4337 smart account
 *   GOVERNOR_ADDRESS - Target Governor contract
 */

const { ethers } = require("hardhat");

const DELEGATION_ABI = [
  "function createDelegation(address agent, address governor, uint256 duration) returns (uint256)",
  "function delegations(uint256) view returns (address delegator, address agent, address governor, uint256 expiry, bool active)",
  "event DelegationCreated(uint256 indexed id, address indexed delegator, address indexed agent, address governor, uint256 expiry)",
];

async function main() {
  const [signer] = await ethers.getSigners();

  const delegationContract = new ethers.Contract(
    process.env.DELEGATION_CONTRACT_ADDRESS,
    DELEGATION_ABI,
    signer
  );

  const agentAddr = process.env.SMART_ACCOUNT_ADDRESS;
  const governorAddr = process.env.GOVERNOR_ADDRESS;
  const duration = 30 * 24 * 60 * 60; // 30 days

  console.log("Creating delegation...");
  console.log(`  Delegator: ${signer.address}`);
  console.log(`  Agent:     ${agentAddr}`);
  console.log(`  Governor:  ${governorAddr}`);
  console.log(`  Duration:  30 days`);

  const tx = await delegationContract.createDelegation(
    agentAddr,
    governorAddr,
    duration
  );

  const receipt = await tx.wait();
  const event = receipt.logs.find(
    (log) => log.fragment && log.fragment.name === "DelegationCreated"
  );

  if (event) {
    console.log(`\nDelegation created!`);
    console.log(`  Delegation ID: ${event.args[0]}`);
    console.log(`  Expiry: ${new Date(Number(event.args[4]) * 1000).toISOString()}`);
    console.log(`\nUpdate .env: DELEGATION_ID=${event.args[0]}`);
  } else {
    console.log(`\nTransaction confirmed: ${receipt.hash}`);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

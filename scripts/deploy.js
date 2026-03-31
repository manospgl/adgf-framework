/**
 * Deployment Script for GovernanceAgentDelegation
 * Agentic DAO Governance Framework (ADGF)
 *
 * Usage:
 *   npx hardhat run scripts/deploy.js --network sepolia
 *   npx hardhat run scripts/deploy.js --network mainnet
 */

const { ethers } = require("hardhat");

async function main() {
  console.log("=".repeat(60));
  console.log("ADGF Framework - GovernanceAgentDelegation Deployment");
  console.log("=".repeat(60));

  const [deployer] = await ethers.getSigners();
  console.log(`\nDeployer: ${deployer.address}`);
  console.log(`Balance: ${ethers.formatEther(await ethers.provider.getBalance(deployer.address))} ETH`);

  // Deploy GovernanceAgentDelegation
  console.log("\nDeploying GovernanceAgentDelegation...");
  const Factory = await ethers.getContractFactory("GovernanceAgentDelegation");
  const contract = await Factory.deploy();
  await contract.waitForDeployment();

  const address = await contract.getAddress();
  console.log(`GovernanceAgentDelegation deployed to: ${address}`);

  // Verify selectors
  const castVoteSel = await contract.CAST_VOTE_SELECTOR();
  const castVoteReasonSel = await contract.CAST_VOTE_REASON_SELECTOR();
  console.log(`\nPermitted selectors:`);
  console.log(`  castVote:           ${castVoteSel}`);
  console.log(`  castVoteWithReason: ${castVoteReasonSel}`);

  console.log("\n" + "=".repeat(60));
  console.log("Deployment complete!");
  console.log(`\nNext steps:`);
  console.log(`1. Update .env with DELEGATION_CONTRACT_ADDRESS=${address}`);
  console.log(`2. Call createDelegation(agentAddr, governorAddr, duration)`);
  console.log(`3. Configure OpenClaw agent with the delegation ID`);
  console.log("=".repeat(60));
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

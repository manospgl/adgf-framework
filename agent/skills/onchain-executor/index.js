/**
 * On-Chain Executor Skill
 * Agentic DAO Governance Framework (ADGF)
 *
 * Constructs ERC-4337 UserOperations for governance voting with
 * delegation proof validation. At Autonomy Level 1, all transactions
 * require explicit human confirmation before submission.
 *
 * Architecture:
 * - ERC-4337 smart accounts enable programmable validation logic
 * - ERC-7710 delegations enforce vote-only permissions
 * - GovernanceAgentDelegation.sol provides on-chain boundary enforcement
 *
 * Reference: CoinFello OpenClaw skill for ERC-4337/ERC-7710 integration
 */

const { ethers } = require("ethers");

// Governor contract ABI (OpenZeppelin Governor / Governor Bravo compatible)
const GOVERNOR_ABI = [
  "function castVote(uint256 proposalId, uint8 support) returns (uint256)",
  "function castVoteWithReason(uint256 proposalId, uint8 support, string reason) returns (uint256)",
  "function proposals(uint256 proposalId) view returns (uint256 id, address proposer, uint256 eta, uint256 startBlock, uint256 endBlock, uint256 forVotes, uint256 againstVotes, uint256 abstainVotes, bool canceled, bool executed)",
  "function state(uint256 proposalId) view returns (uint8)",
  "function quorum(uint256 blockNumber) view returns (uint256)",
  "function getVotes(address account, uint256 blockNumber) view returns (uint256)",
];

// GovernanceAgentDelegation ABI
const DELEGATION_ABI = [
  "function validateDelegation(uint256 id, address agent, address governor, bytes4 selector) view returns (bool)",
  "function delegations(uint256) view returns (address delegator, address agent, address governor, uint256 expiry, bool active)",
  "function createDelegation(address agent, address governor, uint256 duration) returns (uint256)",
  "function revokeDelegation(uint256 id)",
];

// Vote support values (OpenZeppelin Governor standard)
const VOTE_SUPPORT = {
  AGAINST: 0,
  FOR: 1,
  ABSTAIN: 2,
};

// Permitted function selectors (must match GovernanceAgentDelegation.sol)
const CAST_VOTE_SELECTOR = ethers.id("castVote(uint256,uint8)").slice(0, 10);
const CAST_VOTE_REASON_SELECTOR = ethers.id("castVoteWithReason(uint256,uint8,string)").slice(0, 10);

/**
 * Validate that the agent's delegation is active and permits the requested action
 *
 * @param {ethers.Provider} provider - Ethereum provider
 * @param {string} delegationContractAddr - GovernanceAgentDelegation address
 * @param {number} delegationId - Delegation ID
 * @param {string} agentAddr - Agent's smart account address
 * @param {string} governorAddr - Target Governor contract address
 * @param {bytes4} selector - Function selector to validate
 * @returns {Object} { valid: boolean, reason: string }
 */
async function validateDelegation(
  provider,
  delegationContractAddr,
  delegationId,
  agentAddr,
  governorAddr,
  selector
) {
  const contract = new ethers.Contract(
    delegationContractAddr,
    DELEGATION_ABI,
    provider
  );

  try {
    // Check delegation details
    const delegation = await contract.delegations(delegationId);

    if (!delegation.active) {
      return { valid: false, reason: "Delegation has been revoked" };
    }

    const now = Math.floor(Date.now() / 1000);
    if (now > Number(delegation.expiry)) {
      return { valid: false, reason: `Delegation expired at ${new Date(Number(delegation.expiry) * 1000).toISOString()}` };
    }

    if (delegation.agent.toLowerCase() !== agentAddr.toLowerCase()) {
      return { valid: false, reason: "Agent address mismatch" };
    }

    if (delegation.governor.toLowerCase() !== governorAddr.toLowerCase()) {
      return { valid: false, reason: "Governor address mismatch" };
    }

    // Validate specific function selector
    const isValid = await contract.validateDelegation(
      delegationId,
      agentAddr,
      governorAddr,
      selector
    );

    if (!isValid) {
      return { valid: false, reason: `Function selector ${selector} is not permitted` };
    }

    return { valid: true, reason: "Delegation is valid" };
  } catch (error) {
    return { valid: false, reason: `Delegation validation failed: ${error.message}` };
  }
}

/**
 * Build an ERC-4337 UserOperation for casting a governance vote
 *
 * The UserOperation encodes a castVote or castVoteWithReason call
 * targeting the Governor contract. The delegation proof is attached
 * to the signature field for validation by the ERC-4337 bundler.
 *
 * @param {string} governorAddr - Governor contract address
 * @param {number} proposalId - Proposal ID to vote on
 * @param {number} support - 0=Against, 1=For, 2=Abstain
 * @param {string|null} reason - Optional vote reason
 * @returns {Object} Unsigned UserOperation
 */
function buildVoteUserOperation(governorAddr, proposalId, support, reason = null) {
  const iface = new ethers.Interface(GOVERNOR_ABI);

  let callData;
  let selector;

  if (reason) {
    callData = iface.encodeFunctionData("castVoteWithReason", [
      proposalId,
      support,
      reason,
    ]);
    selector = CAST_VOTE_REASON_SELECTOR;
  } else {
    callData = iface.encodeFunctionData("castVote", [
      proposalId,
      support,
    ]);
    selector = CAST_VOTE_SELECTOR;
  }

  const userOp = {
    sender: process.env.SMART_ACCOUNT_ADDRESS,
    nonce: "0x0", // Will be filled by bundler
    initCode: "0x",
    callData,
    callGasLimit: ethers.toBeHex(200_000),
    verificationGasLimit: ethers.toBeHex(150_000),
    preVerificationGas: ethers.toBeHex(50_000),
    maxFeePerGas: ethers.toBeHex(ethers.parseUnits("30", "gwei")),
    maxPriorityFeePerGas: ethers.toBeHex(ethers.parseUnits("2", "gwei")),
    paymasterAndData: "0x",
    signature: "0x", // Filled by delegation proof after confirmation
  };

  return { userOp, selector, target: governorAddr };
}

/**
 * Format a vote transaction for human review before confirmation
 *
 * At Autonomy Level 1, ALL vote transactions must be presented to the
 * stakeholder for explicit confirmation before submission.
 *
 * @param {Object} params - Vote parameters
 * @returns {string} Formatted vote confirmation request
 */
function formatVoteConfirmation({ proposalId, proposalTitle, support, reason, governorAddr, delegationStatus }) {
  const supportLabel = ["AGAINST", "FOR", "ABSTAIN"][support] || "UNKNOWN";

  return [
    `## Vote Confirmation Required`,
    ``,
    `I have prepared a vote transaction. Please review and confirm:`,
    ``,
    `| Parameter | Value |`,
    `|-----------|-------|`,
    `| Proposal | #${proposalId}: ${proposalTitle} |`,
    `| Vote | **${supportLabel}** |`,
    `| Reason | ${reason || "None provided"} |`,
    `| Governor | \`${governorAddr}\` |`,
    `| Delegation | ${delegationStatus} |`,
    ``,
    `**Reply "confirm" to submit this vote, or "cancel" to abort.**`,
    ``,
    `_Note: This vote will be submitted as an ERC-4337 UserOperation_`,
    `_through your delegated smart account._`,
  ].join("\n");
}

/**
 * Submit a confirmed UserOperation to an ERC-4337 bundler
 *
 * @param {string} bundlerUrl - ERC-4337 bundler JSON-RPC endpoint
 * @param {Object} userOp - Signed UserOperation
 * @param {string} entryPoint - EntryPoint contract address
 * @returns {string} UserOperation hash
 */
async function submitUserOperation(bundlerUrl, userOp, entryPoint) {
  const response = await fetch(bundlerUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "eth_sendUserOperation",
      params: [userOp, entryPoint],
    }),
  });

  const result = await response.json();

  if (result.error) {
    throw new Error(`Bundler error: ${result.error.message}`);
  }

  return result.result; // UserOperation hash
}

module.exports = {
  GOVERNOR_ABI,
  DELEGATION_ABI,
  VOTE_SUPPORT,
  CAST_VOTE_SELECTOR,
  CAST_VOTE_REASON_SELECTOR,
  validateDelegation,
  buildVoteUserOperation,
  formatVoteConfirmation,
  submitUserOperation,
};

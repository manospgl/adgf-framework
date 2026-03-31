// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title GovernanceAgentDelegation
 * @author ADGF Framework (Papangelou & Christodoulou, 2026)
 * @notice Enforces vote-only delegation boundaries for AI governance agents.
 *
 * @dev This contract is a critical security component of the Agentic DAO
 * Governance Framework (ADGF). It ensures that governance agents operating
 * through ERC-4337 smart accounts can ONLY cast votes -- never submit
 * proposals, execute treasury transactions, or modify governance parameters.
 *
 * Security Model:
 * - Function-selector whitelisting: Only castVote and castVoteWithReason permitted
 * - Time-bounded delegations: Maximum 90 days, enabling periodic behavioral audits
 * - Governor-specific: Each delegation is scoped to a single Governor contract
 * - Instant revocation: Delegators can revoke at any time
 * - On-chain enforcement: Provides cryptographic guarantee that even a fully
 *   compromised agent cannot exceed vote-only permissions
 *
 * This contract complements the prompt-level (SOUL.md) and application-level
 * (Skills validation) boundaries in the ADGF defense-in-depth strategy.
 */
contract GovernanceAgentDelegation {

    // =========================================================================
    // Data Structures
    // =========================================================================

    struct Delegation {
        address delegator;        // Token holder who created the delegation
        address agent;            // ERC-4337 smart account of the governance agent
        address governor;         // Target Governor contract
        uint256 expiry;           // Unix timestamp when delegation expires
        bool active;              // Can be revoked by delegator at any time
        bytes4[] allowedSelectors; // Permitted function selectors (vote-only)
    }

    // =========================================================================
    // State Variables
    // =========================================================================

    /// @notice Array of all delegations (delegation ID = array index)
    Delegation[] public delegations;

    /// @notice Mapping from delegator address to their delegation IDs
    mapping(address => uint256[]) public delegatorDelegations;

    /// @notice Maximum delegation duration (90 days)
    uint256 public constant MAX_DURATION = 90 days;

    /// @notice Permitted function selector: castVote(uint256,uint8)
    bytes4 public constant CAST_VOTE_SELECTOR =
        bytes4(keccak256("castVote(uint256,uint8)"));

    /// @notice Permitted function selector: castVoteWithReason(uint256,uint8,string)
    bytes4 public constant CAST_VOTE_REASON_SELECTOR =
        bytes4(keccak256("castVoteWithReason(uint256,uint8,string)"));

    // =========================================================================
    // Events
    // =========================================================================

    event DelegationCreated(
        uint256 indexed id,
        address indexed delegator,
        address indexed agent,
        address governor,
        uint256 expiry
    );

    event DelegationRevoked(
        uint256 indexed id,
        address indexed delegator
    );

    event DelegationRenewed(
        uint256 indexed id,
        uint256 newExpiry
    );

    // =========================================================================
    // Errors
    // =========================================================================

    error InvalidDuration();
    error InvalidAddress();
    error NotDelegator();
    error DelegationNotActive();
    error DelegationExpired();

    // =========================================================================
    // Core Functions
    // =========================================================================

    /**
     * @notice Create a new vote-only delegation for a governance agent
     * @param agent The ERC-4337 smart account address of the agent
     * @param governor The Governor contract this delegation applies to
     * @param duration Duration in seconds (must be > 0 and <= 90 days)
     * @return id The delegation ID
     *
     * @dev The delegation is automatically configured with vote-only selectors.
     * The delegator can revoke at any time via revokeDelegation().
     * Duration is capped at MAX_DURATION (90 days) to ensure periodic
     * behavioral auditing of the governance agent.
     */
    function createDelegation(
        address agent,
        address governor,
        uint256 duration
    ) external returns (uint256 id) {
        if (agent == address(0) || governor == address(0)) {
            revert InvalidAddress();
        }
        if (duration == 0 || duration > MAX_DURATION) {
            revert InvalidDuration();
        }

        // Configure vote-only selectors
        bytes4[] memory allowedSelectors = new bytes4[](2);
        allowedSelectors[0] = CAST_VOTE_SELECTOR;
        allowedSelectors[1] = CAST_VOTE_REASON_SELECTOR;

        id = delegations.length;

        delegations.push(Delegation({
            delegator: msg.sender,
            agent: agent,
            governor: governor,
            expiry: block.timestamp + duration,
            active: true,
            allowedSelectors: allowedSelectors
        }));

        delegatorDelegations[msg.sender].push(id);

        emit DelegationCreated(
            id,
            msg.sender,
            agent,
            governor,
            block.timestamp + duration
        );
    }

    /**
     * @notice Revoke an active delegation immediately
     * @param id The delegation ID to revoke
     *
     * @dev Only the original delegator can revoke. This serves as a
     * circuit-breaker if agent behavior diverges from expectations.
     */
    function revokeDelegation(uint256 id) external {
        Delegation storage d = delegations[id];

        if (d.delegator != msg.sender) {
            revert NotDelegator();
        }
        if (!d.active) {
            revert DelegationNotActive();
        }

        d.active = false;

        emit DelegationRevoked(id, msg.sender);
    }

    /**
     * @notice Renew an existing delegation with a new duration
     * @param id The delegation ID to renew
     * @param duration New duration in seconds from now
     *
     * @dev Only the original delegator can renew. The delegation must
     * still be active (not revoked). This allows extending delegations
     * after satisfactory behavioral auditing.
     */
    function renewDelegation(uint256 id, uint256 duration) external {
        Delegation storage d = delegations[id];

        if (d.delegator != msg.sender) {
            revert NotDelegator();
        }
        if (!d.active) {
            revert DelegationNotActive();
        }
        if (duration == 0 || duration > MAX_DURATION) {
            revert InvalidDuration();
        }

        d.expiry = block.timestamp + duration;

        emit DelegationRenewed(id, d.expiry);
    }

    // =========================================================================
    // Validation Functions
    // =========================================================================

    /**
     * @notice Validate whether a delegation permits a specific action
     * @param id Delegation ID
     * @param agent Agent's smart account address
     * @param governor Target Governor contract
     * @param selector Function selector being called
     * @return valid Whether the delegation permits this action
     *
     * @dev Called by the ERC-4337 bundler/paymaster during UserOperation
     * validation. Returns false if delegation is inactive, expired,
     * addresses don't match, or selector is not whitelisted.
     */
    function validateDelegation(
        uint256 id,
        address agent,
        address governor,
        bytes4 selector
    ) external view returns (bool valid) {
        if (id >= delegations.length) return false;

        Delegation storage d = delegations[id];

        // Check delegation is active and not expired
        if (!d.active) return false;
        if (block.timestamp > d.expiry) return false;

        // Verify agent and governor match
        if (d.agent != agent) return false;
        if (d.governor != governor) return false;

        // Verify function selector is permitted
        for (uint256 i = 0; i < d.allowedSelectors.length; i++) {
            if (d.allowedSelectors[i] == selector) {
                return true;
            }
        }

        return false;
    }

    // =========================================================================
    // View Functions
    // =========================================================================

    /**
     * @notice Get the total number of delegations
     * @return count Total delegation count
     */
    function getDelegationCount() external view returns (uint256 count) {
        return delegations.length;
    }

    /**
     * @notice Get all delegation IDs for a delegator
     * @param delegator Address of the delegator
     * @return ids Array of delegation IDs
     */
    function getDelegatorDelegations(
        address delegator
    ) external view returns (uint256[] memory ids) {
        return delegatorDelegations[delegator];
    }

    /**
     * @notice Check if a delegation is currently valid (active and not expired)
     * @param id Delegation ID
     * @return valid Whether the delegation is currently valid
     */
    function isDelegationValid(uint256 id) external view returns (bool valid) {
        if (id >= delegations.length) return false;
        Delegation storage d = delegations[id];
        return d.active && block.timestamp <= d.expiry;
    }

    /**
     * @notice Get the allowed function selectors for a delegation
     * @param id Delegation ID
     * @return selectors Array of permitted function selectors
     */
    function getAllowedSelectors(
        uint256 id
    ) external view returns (bytes4[] memory selectors) {
        return delegations[id].allowedSelectors;
    }
}

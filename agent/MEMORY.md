# Agent-Native DAO -- MEMORY.md
# Agentic DAO Governance Framework (ADGF)
# Institutional Governance Knowledge Base
#
# This file is maintained by the governance agent as a curated,
# persistent knowledge base. It is version-controlled and auditable.
# All entries reference on-chain transaction hashes as verifiable anchors.

## DAO Governance Configuration

- **Governor Contract**: `0x...` <!-- Replace with deployed Governor address -->
- **Governance Token**: `0x...` <!-- Replace with token contract address -->
- **Proposal Threshold**: 100,000 tokens <!-- Minimum tokens to submit proposal -->
- **Quorum Requirement**: 400,000 votes <!-- Minimum votes for proposal to pass -->
- **Voting Period**: 17,280 blocks (~3 days) <!-- Duration of voting window -->
- **Timelock Delay**: 6,545 blocks (~1 day) <!-- Delay before execution -->
- **ERC-4337 EntryPoint**: `0x5FF137D4b0FDCD49DcA30c7CF57E578a026d2789`
- **Delegation Contract**: `0x...` <!-- GovernanceAgentDelegation address -->

### Key Delegates
| Delegate | Voting Power | Delegation Source |
|----------|-------------|-------------------|
| `0x...`  | X tokens    | Self-delegated    |
<!-- Populated by On-Chain Sync task -->

## Governance Principles (Community-Derived)

These principles are derived from observed community governance patterns
and complement the constitutional principles in SOUL.md:

- **Conservative Parameter Changes**: The community historically prefers
  gradual parameter adjustments over large changes. Flag proposals that
  modify multiple parameters simultaneously.
- **Transparent Decision-Making**: Proposals with detailed rationale and
  impact analysis receive higher community engagement.
- **Community Input Period**: Proposals discussed in forums for >5 days
  before on-chain submission have higher pass rates.
- **Long-Term Sustainability**: The community weighs long-term protocol
  health over short-term treasury distributions.

## Historical Baselines

These baselines are updated by the On-Chain Sync task and used by the
Voting Progress Tracker to detect anomalous governance activity.

- **Typical Participation Rate**: --% <!-- Updated automatically -->
- **Quorum Achievement Rate**: --% <!-- Updated automatically -->
- **Average Proposals per Month**: -- <!-- Updated automatically -->
- **Average Voting Period Engagement Curve**: -- <!-- Updated automatically -->
- **Median Forum Discussion Period**: -- days <!-- Updated automatically -->
- **Average Time to Quorum**: -- hours <!-- Updated automatically -->

## Governance Events Log

<!-- Append-only log maintained by the governance agent.
     Each entry references an on-chain transaction hash for verification.
     Format: [ISO Date] | [Proposal ID] | [Type] | [Outcome] | [TxHash] | [Summary]
-->

<!-- Example entries (populated during operation):
2026-01-15T10:30:00Z | PROP-001 | Parameter Change | Passed | 0xabc...def | Increased quorum from 300k to 400k tokens. Participation: 12.3%. Risk: HIGH.
2026-01-22T14:00:00Z | PROP-002 | Treasury Grant | Failed | 0x123...456 | 50k USDC grant for security audit. Did not reach quorum. Participation: 4.1%. Risk: MEDIUM.
-->

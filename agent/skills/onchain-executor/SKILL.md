---
name: onchain-executor
version: 1.0.0
description: Constructs and prepares ERC-4337 vote transactions with delegation enforcement
author: ADGF Framework
dependencies:
  - ethers
tags:
  - governance
  - dao
  - voting
  - web3
  - erc4337
---

# On-Chain Executor Skill

Constructs vote transactions as ERC-4337 UserOperations with delegation proof
validation. At Autonomy Level 1, this skill PREPARES transactions but NEVER
submits them without explicit human confirmation.

## Capabilities

- Build ERC-4337 UserOperations for `castVote` and `castVoteWithReason`
- Validate delegation status against GovernanceAgentDelegation contract
- Present prepared transactions to stakeholders for confirmation
- Submit confirmed UserOperations to ERC-4337 bundler
- Log executed votes to MEMORY.md

## Security Model

This skill enforces the on-chain layer of the defense-in-depth strategy:
1. Delegation contract restricts to vote-only function selectors
2. Smart account validates delegation proof before execution
3. Time-bounded delegations (max 90 days) enable periodic auditing
4. Governor-specific delegations prevent cross-contract authorization

## Usage

### Commands
- `prepare vote <proposalId> FOR|AGAINST|ABSTAIN [reason]`
- `check delegation` - Verify current delegation status
- `vote history` - Show recent voting activity

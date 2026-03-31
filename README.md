# ADGF: Agentic DAO Governance Framework

**From Algorithmic to Agentic Governance: Designing an Agent-Native DAO Architecture with OpenClaw**

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

> Companion repository for the EMCIS 2026 paper by Papangelou & Christodoulou, University of Nicosia.

## Overview

ADGF is a design science framework that integrates autonomous AI agents as first-class governance participants in DAOs. Unlike approaches that retrofit AI onto existing DAOs, ADGF designs governance infrastructure around agent integration from inception.

The framework operates at **Autonomy Level 1 (Active Advisor)**: the agent monitors proposals, provides analysis, and prepares vote transactions -- but always requires explicit human confirmation before on-chain actions.

### Key Components

| Component | Description |
|-----------|-------------|
| **SOUL.md** | Agent identity, governance principles, autonomy boundaries, and prompt injection defenses |
| **HEARTBEAT.md** | Proactive monitoring schedule (proposal detection, voting progress, daily digests) |
| **MEMORY.md** | Institutional knowledge base with governance history and baselines |
| **Proposal Monitor** | Skill for detecting and classifying governance proposals via Tally/Snapshot APIs |
| **On-Chain Executor** | Skill for constructing ERC-4337 vote transactions with delegation validation |
| **Governance Reporter** | Skill for generating periodic governance activity summaries |
| **GovernanceAgentDelegation.sol** | Solidity contract enforcing vote-only delegation boundaries |

### Architecture

```
Token Holder (EOA)
       |
       v
ERC-7710 Delegation + GovernanceAgentDelegation.sol  [castVote only]
       |
       v
ERC-4337 Smart Account
       |
       v
OpenClaw Gateway  ---- Discord / Telegram / Slack / Web
       |
       v
OpenClaw Brain (LLM ReAct Loop)  <---- Heartbeat (every 30 min)
  |         |
  v         v
SOUL.md   MEMORY.md
  |
  v
Skills Layer
  |-- proposal-monitor   (Tally API + Snapshot GraphQL)
  |-- onchain-executor   (ERC-4337 UserOperations)
  |-- governance-reporter (Daily/weekly digests)
       |
       v
Blockchain Layer
  |-- Governor Bravo / OpenZeppelin Governor
  |-- ERC-4337 EntryPoint
  |-- Governance Token
```

## Security Model: Defense-in-Depth

ADGF employs three layers of security to ensure the agent cannot exceed its intended autonomy:

1. **Prompt-Level (SOUL.md)**: Constitutional governance principles, explicit deny lists, and spotlighting protocol for prompt injection defense
2. **Application-Level (Skills)**: Action whitelisting, input sanitization, and spotlighting delimiters for untrusted proposal content
3. **On-Chain (GovernanceAgentDelegation.sol)**: Cryptographic enforcement of vote-only permissions via function selector whitelisting

Even if Layer 1 (prompt) and Layer 2 (application) are both compromised, the on-chain contract provides an immutable guarantee that the agent can only cast votes.

## Prerequisites

- [Node.js](https://nodejs.org/) >= 18.0
- [OpenClaw](https://openclaw.ai/) >= 2026.2.0
- An Ethereum RPC endpoint (Infura, Alchemy, or local node)
- Tally API key ([get one here](https://www.tally.xyz/developers))
- LLM provider API key (Anthropic, OpenAI, or local via Ollama)

## Setup Guide

### 1. Clone and Install

```bash
git clone https://github.com/spapangelou/adgf-framework.git
cd adgf-framework
npm install
```

### 2. Configure Environment

```bash
cp .env.example .env
# Edit .env with your API keys and contract addresses
```

### 3. Deploy the Delegation Contract

```bash
# Compile the contract
npx hardhat compile

# Run tests first
npx hardhat test

# Deploy to Sepolia testnet
npx hardhat run scripts/deploy.js --network sepolia

# Note the deployed address and update .env
```

### 4. Create a Delegation

```bash
# Creates a 30-day vote-only delegation for your agent
npx hardhat run scripts/create-delegation.js --network sepolia
# Note the delegation ID and update .env
```

### 5. Configure OpenClaw Agent

Copy the agent configuration files to your OpenClaw instance:

```bash
# Copy SOUL.md (agent identity and governance principles)
cp agent/SOUL.md /path/to/openclaw/SOUL.md

# Copy HEARTBEAT.md (proactive monitoring schedule)
cp agent/HEARTBEAT.md /path/to/openclaw/HEARTBEAT.md

# Copy MEMORY.md (institutional knowledge base)
cp agent/MEMORY.md /path/to/openclaw/MEMORY.md

# Install governance skills
cp -r agent/skills/proposal-monitor /path/to/openclaw/skills/
cp -r agent/skills/onchain-executor /path/to/openclaw/skills/
cp -r agent/skills/governance-reporter /path/to/openclaw/skills/
```

### 6. Update MEMORY.md

Edit `MEMORY.md` with your DAO's specific configuration:
- Governor contract address
- Governance token address
- Governance parameters (quorum, voting period, etc.)
- Key delegate addresses

### 7. Start the Agent

```bash
# Start OpenClaw with the governance configuration
cd /path/to/openclaw
npm start
```

The agent will begin monitoring governance proposals via the Heartbeat scheduler.

## Testing

### Smart Contract Tests

```bash
npx hardhat test
```

### Skill Unit Tests

```bash
node agent/skills/proposal-monitor/index.js  # Verify module loads
```

## Project Structure

```
adgf-framework/
├── agent/                          # OpenClaw agent configuration
│   ├── SOUL.md                     # Agent identity & governance principles
│   ├── HEARTBEAT.md                # Proactive monitoring schedule
│   ├── MEMORY.md                   # Institutional knowledge base
│   └── skills/                     # Governance skills
│       ├── proposal-monitor/       # Proposal detection & classification
│       │   ├── SKILL.md
│       │   └── index.js
│       ├── onchain-executor/       # ERC-4337 vote transaction builder
│       │   ├── SKILL.md
│       │   └── index.js
│       └── governance-reporter/    # Periodic governance summaries
│           └── SKILL.md
├── contracts/                      # Solidity smart contracts
│   ├── src/
│   │   └── GovernanceAgentDelegation.sol
│   └── test/
│       └── GovernanceAgentDelegation.test.js
├── scripts/                        # Deployment & management scripts
│   ├── deploy.js
│   └── create-delegation.js
├── docs/                           # Additional documentation
├── .env.example                    # Environment configuration template
├── .gitignore
├── hardhat.config.js               # Hardhat configuration
├── package.json
└── README.md
```

## Autonomy Levels

| Level | Role | Capabilities | Human Involvement |
|-------|------|-------------|-------------------|
| **L0** | Passive Informer | Monitor, summarize, alert | None required |
| **L1** | Active Advisor | Analyze, recommend, prepare transactions | Confirms all on-chain actions |
| **L2** | Delegated Executor | Vote autonomously within SOUL.md principles | Ex-post oversight |
| **L3** | Autonomous Governor | Create proposals and vote independently | Research frontier |

This implementation operates at **Level 1**. The architecture supports evolution to Level 2 through the delegation contract's configurable boundaries.

## Security Recommendations

For production deployment:

1. **Bind Gateway to localhost** (`GATEWAY_HOST=127.0.0.1`) to prevent CVE-2026-25253
2. **Use code-signed skills only** -- do not install unaudited ClawHub marketplace skills
3. **Deploy behind authenticated reverse proxy** with TLS
4. **Monitor SOUL.md integrity** with file hash verification
5. **Set delegation duration to 30 days** for frequent behavioral auditing
6. **Run contract security audit** before mainnet deployment
7. **Use local LLM** (Ollama) for sensitive governance analysis if privacy is required

## Citation

If you use this framework in your research, please cite:

```bibtex
@inproceedings{papangelou2026adgf,
  author    = {Papangelou, Stamatis and Christodoulou, Klitos},
  title     = {From Algorithmic to Agentic Governance: Designing an
               Agent-Native {DAO} Architecture with {OpenClaw}},
  booktitle = {Proceedings of the European, Mediterranean, and Middle Eastern
               Conference on Information Systems (EMCIS 2026)},
  year      = {2026},
  publisher = {Springer},
  series    = {LNBIP}
}
```

## License

MIT License. See [LICENSE](LICENSE) for details.

## Acknowledgments

- [OpenClaw](https://openclaw.ai/) -- Open-source AI agent framework
- [CoinFello](https://coinfello.com/) -- ERC-4337/ERC-7710 OpenClaw integration
- [University of Nicosia, Institute for the Future](https://www.unic.ac.cy/iff/)

---
name: governance-reporter
version: 1.0.0
description: Generates periodic governance activity summaries and reports
author: ADGF Framework
dependencies:
  - node-fetch
tags:
  - governance
  - dao
  - reporting
---

# Governance Reporter Skill

Generates periodic summaries of governance activity including active proposals,
voting progress, participation trends, and deadline alerts. Operates at
Autonomy Level 0 (pure information provider) within its scope.

## Capabilities

- Daily governance digests with active proposals and deadlines
- Weekly governance reports with participation trends and outcomes
- Real-time alerts for quorum proximity and deadline warnings
- Multi-format output adapted to each communication channel

## Usage

Automatically triggered by HEARTBEAT.md schedule.

### Manual Commands
- `governance report daily` - Generate daily digest now
- `governance report weekly` - Generate weekly summary
- `governance status` - Current state of all active proposals

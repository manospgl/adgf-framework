# Governance Agent -- HEARTBEAT.md
# Agentic DAO Governance Framework (ADGF)
# Proactive Governance Monitoring Schedule
#
# This file is read by OpenClaw's Heartbeat scheduler at each interval.
# Tasks are executed autonomously in isolated sessions to prevent
# context contamination between governance analyses.

## Proposal Monitoring (Every 30 minutes)

Check Tally API and Snapshot GraphQL for new governance proposals.

For each new proposal detected:
1. Fetch the full proposal text and on-chain parameters
2. Run keyword-based risk pre-filter (HIGH/MEDIUM/LOW classification)
3. Prioritize HIGH-risk proposals for immediate analysis
4. Analyze with Brain using SOUL.md governance principles
5. Generate a structured summary following SOUL.md Response Format
6. Deliver summary to all configured channels (Discord, Telegram, Web)
7. Log the proposal to MEMORY.md Governance Events Log with tx hash anchor

**Rate limits**: Process maximum 10 proposals per cycle.
**Priority order**: HIGH risk first, then MEDIUM, then LOW.
**Error handling**: If Tally/Snapshot API is unreachable, retry once after
60 seconds. If still unreachable, log error and alert operators.

## Voting Progress Tracking (Every 1 hour)

For each active (ongoing) proposal:
1. Query current vote tallies (FOR / AGAINST / ABSTAIN)
2. Calculate current participation rate vs. MEMORY.md historical baseline
3. Estimate time to quorum based on current voting velocity
4. Compare voting patterns against historical norms

**Alert triggers** -- notify stakeholders if:
- Quorum is within 10% of being reached
- Less than 24 hours remaining before voting deadline
- Participation rate is significantly below historical average (>2 std dev)
- A sudden large vote shift occurs (>20% change in 1 hour)
- A new large delegate votes (top 10 by voting power)

## Daily Governance Digest (09:00 UTC)

Compile and deliver a comprehensive daily briefing:
1. **Active Proposals**: List with risk levels and voting deadlines
2. **Voting Progress**: Current tallies and quorum status for each
3. **Participation Trends**: Current vs. 30-day average participation
4. **Delegation Changes**: Any delegation shifts in the past 24 hours
5. **Upcoming Deadlines**: Proposals ending within the next 48 hours
6. **New Proposals**: Proposals submitted in the past 24 hours

Deliver to all configured communication channels.
Format: Concise for Telegram, detailed for Discord threads, structured
for web dashboard.

## On-Chain State Synchronization (Every 6 hours)

Synchronize and verify the agent's understanding of DAO state:
1. Query governor contract for current governance parameters
2. Check token supply and distribution (detect significant transfers)
3. Map current delegation graph (who delegates to whom)
4. Detect anomalous changes since last sync:
   - Sudden delegation shifts (>5% of total voting power)
   - Large token transfers (>1% of supply)
   - Governance parameter modifications
   - New contract deployments referencing the Governor

Update MEMORY.md DAO Governance Configuration section with current state.
Flag any anomalies for stakeholder review.

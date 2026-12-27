export const SAMPLE_CASCADIA_MD = `# Cascadia
Subtitle: Draft wildlife tokens and habitat tiles to build a thriving Pacific Northwest ecosystem
Players: 1-4
Playtime: 30-45 min
Icon: 🐻

## North Star
Premise: You are building a harmonious Pacific Northwest ecosystem by drafting pairs of Habitat Tiles and Wildlife Tokens.
Win Condition: Score the most points across 5 Wildlife Scoring Cards, largest Habitat Corridors, and unused Nature Tokens after 20 turns.
Core Tension: Habitat Tiles and Wildlife Tokens are paired—often the animal you need is paired with the wrong terrain!

## Setup
- Give each player 1 random Starter Habitat Tile (3 hexes).
- Draw 5 Wildlife Scoring Cards (1 per animal: Bear, Elk, Salmon, Hawk, Fox) and place them face-up.
- Reveal 4 Habitat Tiles and pair each with 1 random Wildlife Token from the cloth bag.
- Put 20 Habitat Tiles per player (plus 3 extra) in the supply stack—this is your 20-turn game timer!

## Phases
### 1. Draft a Tile + Token Pair
Summary: Choose 1 of the 4 face-up Habitat Tile + Wildlife Token pairs. You may spend 1 Nature Token to mix-and-match any tile with any token!
- Standard Draft: Take 1 paired Habitat Tile and Wildlife Token.
- Spend a Nature Token: Take ANY tile and ANY token separately, or wipe any number of Wildlife Tokens from the market.
Gate: Did you check for Overpopulation (3 of the same animal = optional wipe; 4 of the same = mandatory wipe)?

### 2. Place Tile & Wildlife Token
Summary: Attach your new Habitat Tile to your map, then place your Wildlife Token onto any matching empty icon.
- Place Habitat Tile: Must touch at least 1 edge of your existing map (habitats don't have to match, though matching scores corridor bonuses).
- Place Wildlife Token: Place on any matching animal icon (if placed on a Keystone tile with a pinecone, gain 1 Nature Token!).
Gate: Refill the market with 1 new Habitat Tile and 1 new Wildlife Token.

## Triggers
- Overpopulation (3 or 4 same animal): If all 4 Wildlife Tokens are identical, automatically wipe and redraw them. If 3 are identical, the active player may choose to wipe those 3 once per turn.
- Keystone Tile (Pinecone Icon): Placing a matching Wildlife Token on a single-habitat tile with a pinecone immediately awards 1 Nature Token!
- Can't Place Wildlife Token: Return the unplaceable Wildlife Token to the cloth bag.

## Scoring
Trigger: Game ends immediately after the 20th turn when the Habitat Tile supply runs out.
- Wildlife Scoring Cards: Score each of the 5 animal species according to its face-up card.
- Habitat Corridors: Score 1 pt per tile in your largest contiguous group of each of the 5 terrain types (+2/+1 majority bonus).
- Nature Tokens: +1 pt per unused Nature Token.`;

export const AI_RULEBOOK_PROMPT = `Convert the attached board game rulebook into a single valid JSON object matching the TurnZero Just-In-Time schema below. Return ONLY valid JSON (no markdown commentary).

RULES FOR AUTHORING:
1. Keep setup steps zero-context (physical placement only) and use {{varName}} placeholders for any player-count-dependent quantities defined in dynamicVars.
2. Put all edge cases, exceptions, and rare card/icon rules inside "triggers" rather than cluttering the main phases.
3. Every phase should have 1-2 short "gotchaGate" reminders to prevent silent rule drift.

TURNZERO JSON SCHEMA:
{
  "id": "game-slug",
  "name": "Game Title",
  "subtitle": "One-line tabletop pitch",
  "icon": "🎲",
  "playtime": "30-45 min",
  "minPlayers": 2,
  "maxPlayers": 4,
  "isCoop": false,
  "resources": {
    "manualUrl": "https://example.com/official-rulebook.pdf",
    "manualLabel": "Official Rulebook (PDF)",
    "youtubeUrl": "https://www.youtube.com/watch?v=...",
    "youtubeLabel": "Channel — How to Play Tutorial"
  },
  "roles": [],
  "options": [
    { "id": "optId", "label": "Variant Name", "description": "What it changes", "defaultEnabled": false }
  ],
  "northStar": {
    "premise": "1-2 sentences setting the theme",
    "winCondition": "Exact win condition & game end trigger",
    "coreTension": "The main strategic dilemma"
  },
  "dynamicVars": {
    "exampleVar": {
      "label": "Human Label",
      "byPlayerCount": { "2": "val for 2p", "3": "val for 3p", "4": "val for 4p" }
    }
  },
  "setupSteps": [
    { "title": "Step Title", "instruction": "Use {{exampleVar}} and {{players}} tokens", "note": "Optional deferral tip", "playerCounts": [], "requireOption": "" }
  ],
  "phases": [
    {
      "name": "Phase Name",
      "summary": "What happens in this phase",
      "round1Tip": "Beginner tip shown on Round 1",
      "actions": [{ "name": "Action Name", "summary": "Short summary", "details": "Expandable full rule" }],
      "gotchaGate": ["End-of-phase check"]
    }
  ],
  "triggers": [
    { "title": "When X happens", "tag": "Rule", "content": "Exact resolution" }
  ],
  "endGame": {
    "triggerCondition": "When the game ends",
    "checklist": [{ "label": "Scoring Category", "detail": "Points & tie-breaker" }]
  }
}`;

# Sports Market Intelligence Engine

A manual-entry football odds intelligence tool that reads bookmaker market structure, detects cross-market alignment, flags trap risk, and suggests candidate markets only when multiple available markets confirm the same story.

This project is an MVP built with deterministic logic. It does **not** predict match outcomes, guarantee bets, use AI, connect to bookmaker APIs, or store user data.

---

## Core Product Rule

> **One market suggests. Multiple aligned markets confirm.**

The engine does not treat one strong price as enough evidence. It compares independent market groups before producing an actionable result.

---

## MVP Scope

### Included

- Manual decimal odds entry
- Match Winner 1X2 market
- Both Teams To Score market
- Double Chance market
- Expanded Over/Under goal ladder
- Over/Under availability toggles
- Odds validation
- Implied probability normalization
- Goal ladder integrity analysis
- Trap risk detection
- Market alignment scoring
- No-bet discipline
- Sample test scenarios
- Client-side dashboard

### Not Included

- No bookmaker APIs
- No live sports data
- No AI or LLM betting logic
- No backend
- No database
- No user accounts
- No saved history
- No automated betting

---

## Tech Stack

| Layer | Tool |
|---|---|
| Framework | Next.js App Router |
| Language | TypeScript |
| Styling | Tailwind CSS |
| State Management | React `useState` |
| Deployment Target | Vercel |
| Runtime Model | Client-side deterministic engine |

---

## Supported Markets

### Match Winner 1X2

- Home Win
- Draw
- Away Win

### Both Teams To Score

- Yes
- No

### Double Chance

- Home or Draw 1X
- Home or Away 12
- Draw or Away X2

### Total Goals Ladder

Supported Over/Under lines:

- 0.5
- 1.5
- 2.5
- 3.5
- 4.5
- 5.5
- 6.5

Each line can be marked as available or unavailable.

Unavailable lines do not fail validation. They become part of the market-structure analysis.

---

## Engine Pipeline

```txt
Input
→ Validation
→ Normalization
→ Goal Ladder Analysis
→ Market Group Analysis
→ Cross-Market Confirmation
→ Trap Risk Detection
→ Market Alignment Scoring
→ Dashboard Output
```

---

## Key Engine Concepts

### 1. Odds Validation

The app blocks invalid odds before analysis.

Validation rules:

- Required core markets must be complete.
- Decimal odds must be greater than `1.00`.
- Available Over/Under lines must include both Over and Under odds.
- Unavailable Over/Under lines may remain empty.

---

### 2. Implied Probability

Raw implied probability is calculated as:

```txt
P_raw = 1 / decimal odds
```

Each market is normalized independently to remove bookmaker margin.

---

### 3. Market Alignment Score

**Market Alignment Score** measures how strongly available markets agree with the same match script.

It is **not** a win probability.

A high score means multiple market groups point toward the same narrative. A low score means the market is fragmented, contradictory, or not strong enough.

---

### 4. Goal Ladder Intelligence

The engine checks:

- Available goal lines
- Lowest line
- Highest line
- Missing internal lines
- Ladder depth
- Over curve behavior
- Under curve behavior
- Ladder integrity score

A clean ladder should generally show:

```txt
Over probability decreases as the goal line rises.
Under probability increases as the goal line rises.
```

---

### 5. Market Groups

The engine separates market signals into independent groups.

| Group | Source |
|---|---|
| `RESULT` | Match Winner 1X2 |
| `GOALS` | Over/Under ladder |
| `SCORING` | BTTS |
| `CORRELATION` | Double Chance |

A script must receive enough independent confirmation before the app shows candidate markets.

---

### 6. Trap Risk

Trap risk is shown as a first-class dashboard output.

Examples of trap risk:

- Broken goal ladder
- Missing 2.5 while upper lines exist
- 6.5 available without 4.5 or 5.5
- Strong BTTS Yes with strong Under 2.5
- Strong Home Win with unusually strong X2
- High overround pricing

High trap risk can block recommendations.

---

### 7. No-Bet Discipline

The engine can return:

```txt
No reliable candidate market
```

This is a valid result.

The app does not force recommendations when the available markets do not provide enough clean confirmation.

---

## Match Scripts

The deterministic rule engine can detect these scripts:

| Script | Meaning |
|---|---|
| Dominant Home Powerhouse | Strong home favorite with high-goal support |
| Clean Sheet Machine | Strong home favorite with Under and BTTS No support |
| Chaotic Shootout | Balanced result market with Over and BTTS Yes support |
| Defensive Gridlock | Draw or low-margin structure with Under support |
| No Clear Script | No reliable cross-market confirmation |

---

## Project Structure

```txt
src/
├── app/
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx
├── components/
│   ├── AnalysisDashboard.tsx
│   ├── Header.tsx
│   ├── OddsInputForm.tsx
│   ├── SampleScenarioPicker.tsx
│   └── ValidationErrors.tsx
├── lib/
│   ├── engine.ts
│   ├── goalLadder.ts
│   ├── marketGroups.ts
│   ├── normalization.ts
│   ├── sampleScenarios.ts
│   └── validator.ts
└── types/
    └── index.ts
```

---

## Getting Started

### Install Dependencies

```bash
npm install
```
---

## Testing the Engine

The app includes sample scenarios for quick manual QA.

Use the preset panel to test:

| Scenario | Expected Behavior |
|---|---|
| High Goal Home Favorite | Bet Candidate, Dominant Home Powerhouse |
| Clean Sheet Home Win | Bet Candidate or Monitor, Clean Sheet Machine |
| Chaotic Shootout | Bet Candidate or Monitor, Chaotic Shootout |
| Defensive Gridlock | Bet Candidate or Monitor, Defensive Gridlock |
| Broken Ladder Trap | No candidate, warnings shown |
| No Bet Example | No reliable candidate market |

---

## Git Workflow

Stable production-ready work lives on:

```txt
main
```

New work should happen on feature branches:

```txt
feature/dashboard-polish
feature/readme-docs
feature/vercel-deployment
```

Recommended workflow:

```bash
git checkout main
git pull origin main
git checkout -b feature/new-feature
```

After completing work:

```bash
git add .
git commit -m "Describe the change"
git push -u origin feature/new-feature
```

Then open a Pull Request:

```txt
feature/new-feature → main
```

Merge only after testing.

---

## Deployment

The app is designed for Vercel deployment.

Recommended deployment flow:

1. Push stable code to GitHub.
2. Import the repository into Vercel.
3. Use the default Next.js settings.
4. Deploy from the `main` branch.

---

## Disclaimer

This tool does not provide financial advice, betting guarantees, or match predictions.

It reads market structure, detects alignment, exposes contradictions, and highlights candidate markets only when multiple available markets confirm the same story.
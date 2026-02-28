# Arcana Academy

> **A Gemini Long-Context Experience** — Where every word is remembered, and every silence has consequences.

Arcana Academy is an AI-powered mystery game that leverages **Gemini's 1M-token context window** to create NPCs with genuine memory, evolving emotions, and player-reactive storytelling. Built for the Gemini API Developer Competition.

## The Game

You arrive at a sinister boarding school on a fog-covered island. You have **5 days** (3 time slots each) to build bonds with three students — each hiding a dangerous secret. On Day 5, you face the **Tribunal**: a courtroom scene where the Headmaster puts you on trial, and only the relationships you've built can save you.

### Characters
- **Kaelen** *(The Chariot)* — A former sprinter hiding a stolen stopwatch under his mattress
- **Elara** *(The Priestess)* — The perfect Head Prefect who secretly authored a rebel manifesto
- **Jax** *(The Hermit)* — A paranoid hacker who caused a 10-minute surveillance blackout

## What Makes This Different

### No Memory Infrastructure — Just Context
Most AI NPC systems (Inworld, GoodAI) build complex memory pipelines: vector databases, episodic memory modules, chunked summaries. We took the opposite approach: **pass the entire raw conversation history in every Gemini call**. No RAG. No vector DB. No summarization. The model reasons over everything.

### Dynamic Bond Evaluator
Every player message is evaluated across **4 dimensions** (empathy, curiosity, humor, vulnerability) on a continuous 0-100 scale. The AI provides a specific reason for each bond change. Being cruel or dismissive actively *hurts* the relationship.

### 5 Cognitive Biases
NPCs react through human-like emotional filters, not simple scoring:
| Bias | Effect |
|---|---|
| **Recency** | Last 2-3 exchanges shape mood more than overall history |
| **Peak-End** | NPCs remember the best and last moment of each visit |
| **Negativity** | One insult takes 3 kind words to undo |
| **First Impression** | A cold first meeting creates lasting suspicion |
| **Reciprocity** | Share something personal → NPC shares back |

### Player-Reactive Storytelling
NPC secrets are revealed based on **how the player treats them**, not visit count. A warm, empathetic player unlocks confessions faster. A cold or pushy player gets stonewalled — even after 10 visits.

### Multi-Agent Tribunal
The climactic Tribunal sends **all 3 NPC profiles + all conversation transcripts + the player's defense** in a single Gemini call. The model writes 4+ characters reacting to each other simultaneously, referencing specific things the player said days earlier.

## Tech Stack

- **Next.js 15** + TypeScript + Tailwind CSS
- **Gemini 3 Flash** — Chat (speed-optimized)
- **Gemini 3.1 Pro** — Tribunal (reasoning-optimized)
- **Web Audio API** — Procedural background music
- **localStorage** — Game state persistence

## Getting Started

### Prerequisites
- Node.js 18+
- A [Gemini API key](https://aistudio.google.com/apikey)

### Setup

```bash
# Install dependencies
npm install

# Create environment file
echo "GEMINI_API_KEY=your_api_key_here" > .env.local

# Start dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to play.

## Project Structure

```
src/
├── app/
│   ├── page.tsx              # Game UI (Intro, Hub, Chat, Tribunal views)
│   ├── layout.tsx            # Root layout with fonts and metadata
│   ├── globals.css           # Animations, glassmorphism, effects
│   └── api/
│       ├── chat/route.ts     # NPC chat API (evaluation + biases + story beats)
│       └── tribunal/route.ts # 2-phase tribunal API (accusation → verdict)
├── lib/
│   ├── lore.ts               # World lore, character profiles, tribunal incident
│   └── music.ts              # Procedural Web Audio music system
└── public/                   # Character portraits, academy background
```

## Architecture

```
Player Message
    ↓
Gemini API (single call containing):
  • NPC personality profile
  • Full raw conversation history (all sessions)
  • Bond score (0-100) + visit number
  • 5 cognitive bias instructions
  • Player-reactive story stage rules
    ↓
Returns:
  • In-character response
  • Evaluation: { empathy, curiosity, humor, vulnerability, bondDelta, reason }
  • Inner thought (shown to player)
  • 3 suggested responses
```

## License

MIT

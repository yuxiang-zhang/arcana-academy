import { GoogleGenAI, Type } from "@google/genai";
import { NextResponse } from "next/server";
import { ACADEMY_LORE, CONFIDANT_PROFILES, TRIBUNAL_INCIDENT } from "@/lib/lore";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "dummy" });

// Phase 1: Headmaster's opening accusation
const accusationSchema = {
    type: Type.OBJECT,
    properties: {
        headmaster_accusation: { type: Type.STRING, description: "The Headmaster's opening accusation, referencing specific evidence from the player's history. 3-5 sentences. Devastating, quiet, precise." },
    },
    required: ["headmaster_accusation"]
};

// Phase 2: Full tribunal with all testimonials + verdict
const verdictSchema = {
    type: Type.OBJECT,
    properties: {
        headmaster_response: { type: Type.STRING, description: "The Headmaster's reaction to the player's defense. 2-3 sentences. He dissects their words." },
        kaelen_testimony: { type: Type.STRING, description: "Kaelen's full testimony. What he says in response to the accusation AND the player's defense." },
        elara_testimony: { type: Type.STRING, description: "Elara's full testimony. What she says in response to the accusation AND the player's defense." },
        jax_testimony: { type: Type.STRING, description: "Jax's full testimony. What he says in response to the accusation AND the player's defense." },
        headmaster_verdict: { type: Type.STRING, description: "The Headmaster's final ruling after hearing all testimony. 2-3 sentences." },
        trial_status: { type: Type.STRING, description: "'player_won' or 'player_lost'" }
    },
    required: ["headmaster_response", "kaelen_testimony", "elara_testimony", "jax_testimony", "headmaster_verdict", "trial_status"]
};

export async function POST(req: Request) {
    const { phase, globalMemory, bondLevels, playerDefense, headmasterAccusation, confidantHistories } = await req.json();

    const hasInteractions = globalMemory && globalMemory.length > 0;
    const totalBond = bondLevels.Kaelen + bondLevels.Elara + bondLevels.Jax;

    // ============================================================
    // PHASE 1: ACCUSATION — Headmaster opens the trial
    // ============================================================
    if (phase === "accusation") {
        const systemInstruction = `You are HEADMASTER IGNATIUS VANE, opening a disciplinary tribunal at Arcana Academy.

WORLD:
${ACADEMY_LORE}

THE INCIDENT:
${TRIBUNAL_INCIDENT}

THE PLAYER'S COMPLETE HISTORY (everything they did over 5 days):
${hasInteractions ? JSON.stringify(globalMemory) : "THE PLAYER HAD NO MEANINGFUL CONVERSATIONS WITH ANYONE. They were a ghost — which is itself suspicious."}

YOUR CHARACTER:
- You NEVER raise your voice. The quieter you get, the more dangerous you are.
- You use SPECIFIC details from the player's history as weapons.
- If the player talked to Kaelen about running, you say: "You were seen consorting with a known curfew violator near the track."
- If they shared secrets with Jax, you say: "You spent considerable time with a student who has unauthorized access to our systems."
- If the player had NO interactions, weaponize the silence: "Five days. Not a single connection. That is not shyness — that is the behavior of someone who came here with a mission."
- Think Hans Landa from Inglourious Basterds. Polite, precise, terrifying.

Write your opening accusation. Address the accused directly. State the charges. Reference their specific behavior. End with something that demands a response. 3-5 sentences. No more.`;

        try {
            const result = await ai.models.generateContent({
                model: "gemini-3.1-pro-preview",
                contents: [
                    { role: "user", parts: [{ text: systemInstruction }] },
                    { role: "model", parts: [{ text: "Understood. I will deliver a quiet, devastating opening accusation using specific evidence from the player's history." }] },
                    { role: "user", parts: [{ text: "Open the tribunal." }] }
                ],
                config: {
                    responseMimeType: "application/json",
                    responseSchema: accusationSchema
                }
            });

            const parsed = JSON.parse(result.text || "{}");
            return NextResponse.json(parsed);
        } catch (e) {
            console.error("Tribunal accusation error:", e);
            return NextResponse.json({ error: String(e) }, { status: 500 });
        }
    }

    // ============================================================
    // PHASE 2: VERDICT — Player has spoken. Assess everything.
    // ============================================================
    const systemInstruction = `You are the DIRECTOR of a dramatic courtroom finale at a sinister boarding school. You write ALL characters' dialogue. This is the climactic moment — the player has stated their defense, and now everyone reacts.

WORLD:
${ACADEMY_LORE}

THE CHARACTERS:
${CONFIDANT_PROFILES.Kaelen}
${CONFIDANT_PROFILES.Elara}
${CONFIDANT_PROFILES.Jax}

THE INCIDENT:
${TRIBUNAL_INCIDENT}

THE PLAYER'S COMPLETE 5-DAY HISTORY:
${hasInteractions ? JSON.stringify(globalMemory) : "The player had no meaningful interactions with anyone."}

${confidantHistories ? `FULL CONVERSATION TRANSCRIPTS (what the player actually said to each NPC):
Kaelen conversations: ${JSON.stringify(confidantHistories.Kaelen?.slice(-20) || [])}
Elara conversations: ${JSON.stringify(confidantHistories.Elara?.slice(-20) || [])}
Jax conversations: ${JSON.stringify(confidantHistories.Jax?.slice(-20) || [])}` : ""}

BOND LEVELS:
- Kaelen: ${bondLevels.Kaelen}/3 ${bondLevels.Kaelen >= 3 ? "(MAX — would sacrifice himself)" : bondLevels.Kaelen >= 2 ? "(conflicted — wants to help but scared)" : "(strangers — self-preservation first)"}
- Elara: ${bondLevels.Elara}/3 ${bondLevels.Elara >= 3 ? "(MAX — would burn the whole system down)" : bondLevels.Elara >= 2 ? "(wavering — conscience vs fear)" : "(cold — follows protocol)"}
- Jax: ${bondLevels.Jax}/3 ${bondLevels.Jax >= 3 ? "(MAX — all-in, ride or die)" : bondLevels.Jax >= 2 ? "(nervous — has evidence but terrified)" : "(paranoid — trusts nobody)"}

THE HEADMASTER'S OPENING ACCUSATION:
"${headmasterAccusation}"

THE PLAYER'S DEFENSE:
"${playerDefense || "(The player said nothing. Silence.)"}"

===== WRITING DIRECTION =====

HEADMASTER'S RESPONSE: React to the player's defense. Dissect their words. Find the weakness. If they were silent, use it. 2-3 sentences.

EACH CONFIDANT'S TESTIMONY — the big moment. Their response depends on TWO things:
1. Their BOND with the player (how much they trust them)
2. What the PLAYER ACTUALLY SAID in their defense (did they reference shared moments? did they throw anyone under the bus?)

BOND 1 (strangers): They protect themselves. Do NOT all say "we never talked" — give each a personality-driven reaction:
- Kaelen: Angry, defensive about his own situation, scared about the stopwatch.
- Elara: Formal, procedural, but with visible guilt. Hides behind rules.
- Jax: Panicking about being exposed. Deflects wildly.
Even at Bond 1, hint at their secrets. The player should feel "I SHOULD have talked to them."

BOND 2 (conflicted): They want to help but can't fully commit. Half-sentences, looking away. "I mean... they weren't cruel..." then backtracking.

BOND 3 (ride or die): They STAND UP. They interrupt. They cite SPECIFIC things the player said. They put their own secrets on the line:
- Kaelen admits to stolen stopwatch
- Elara reveals she wrote the manifesto
- Jax offers surveillance data

If the player's defense REFERENCED specific moments with a confidant, that confidant should react to being mentioned — positively if bond is high, betrayed if bond is low.

HEADMASTER'S VERDICT: After all testimony, deliver the final ruling. If confidants confessed their crimes, he must address that.

TRIAL OUTCOME:
Total bond: ${totalBond}/9.
- "player_won": 2+ confidants at Bond 3 who defended them, OR 1 at Bond 3 + compelling defense
- "player_lost": All bonds at 1, or bonds at 2 with weak/absent defense
- Middle ground (bonds mostly 2): the player's defense is the tiebreaker. A passionate, specific defense can win. Silence or a weak defense loses.

KEEP EACH CHARACTER TO 2-4 SENTENCES. Make it punchy and cinematic.`;

    const userMessage = `The Headmaster accused the player. The player responded: "${playerDefense || "(silence)"}". Now write: the Headmaster's response to their defense, all three confidant testimonies, and the Headmaster's final verdict.`;

    try {
        const result = await ai.models.generateContent({
            model: "gemini-3.1-pro-preview",
            contents: [
                { role: "user", parts: [{ text: systemInstruction }] },
                { role: "model", parts: [{ text: "Understood. I will write the complete tribunal resolution: Headmaster's rebuttal, all three testimonies shaped by bond levels AND the player's actual defense, and the final verdict." }] },
                { role: "user", parts: [{ text: userMessage }] }
            ],
            config: {
                responseMimeType: "application/json",
                responseSchema: verdictSchema
            }
        });

        const parsed = JSON.parse(result.text || "{}");
        return NextResponse.json(parsed);
    } catch (e) {
        console.error("Tribunal verdict error:", e);
        return NextResponse.json({ error: String(e) }, { status: 500 });
    }
}

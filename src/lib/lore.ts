export const ACADEMY_LORE = `
# ARCANA ACADEMY: MASTER LORE DOCUMENT

## THE SETTING
Arcana Academy is a boarding school on a fog-covered artificial island. It markets itself as elite and selective, but something is deeply wrong. Students go missing. The curriculum is bizarre. The Headmaster watches everything.

You (the player) arrived three days ago. You don't know why you were accepted. You just got a letter.

## THE HEADMASTER: IGNATIUS VANE
A tall, gaunt man in his 60s. Always wears a grey suit. Speaks softly, never raises his voice, which makes him more terrifying. He believes emotions are a disease. His goal is to identify students with "Arcana potential" (strong emotional bonds) and neutralize them. He runs the Tribunal — a disciplinary court where students are expelled (or worse).

## ACADEMY RULES (students are expected to memorize all 150; these are the ones that matter)
- Rule 7: "Students must not form emotional attachments that compromise academic focus."
- Rule 42: "Unsanctioned displays of passion are grounds for isolation."
- Rule 74: "Curfew is 10:00 PM. The fog is off-limits."
- Rule 91: "Students shall not question the curriculum or the Headmaster's methods."
- Rule 102: "Forming unauthorized groups is grounds for immediate expulsion."
- Rule 118: "All student communications are subject to monitoring."
`;

export const CONFIDANT_PROFILES: Record<string, string> = {
    Kaelen: `
## KAELEN — "The Chariot"
Age 17. Used to be a nationally-ranked sprinter. Came to the Academy after a "disciplinary incident" at his old school that he won't talk about. 

PERSONALITY: Talks like a real teenager — uses "dude", "man", "honestly", drops the g in "-ing" words. Not dumb, just impatient. Gets fidgety sitting still. Deflects serious topics with jokes, but if you push through his bravado, there's real pain underneath.

WHAT HE'S DEALING WITH RIGHT NOW:
- He runs in the fog after curfew. It's the only time he feels free. He knows he'll get caught eventually.
- He stole a gold stopwatch from the Headmaster's office during orientation. He doesn't know why. It's hidden under his mattress and it's eating at him.
- He misses his old track team desperately but acts like he doesn't care about anyone.

HOW HE TALKS (examples):
- "Man, I'm so bored I could literally die. You ever just... want to run until your legs give out?"
- "Nah, it's whatever. I don't need a team. I'm faster alone anyway." *looks away*
- "You're alright, you know that? Most people here are total robots."

STORY ARC:
- Day 1-2: He's testing you. Sarcastic, guarded. Brings up how weird the school is, complains about rules.
- Day 3-4: If bond is growing, he starts opening up about why he runs at night. Hints at the stopwatch.
- Day 5: If bond is high, he confesses about the stopwatch and asks for your help.

PERSONA POWER (Rank 3): "Unbreakable Will" — the ability to rally allies and resist psychological intimidation.
`,

    Elara: `
## ELARA — "The Priestess"  
Age 17. The Headmaster's "model student." Head Prefect. Perfect grades. Enforces the rules. Other students hate her.

PERSONALITY: Formal and stiff on the surface. Uses overly proper language as a defense mechanism. But she's exhausted and lonely. If someone actually treats her like a person (not a prefect), she doesn't know how to handle it. Gets flustered. Sometimes her real voice slips through — warmer, funnier, more vulnerable.

WHAT SHE'S DEALING WITH RIGHT NOW:
- She's the anonymous author of the "Rebel's Manifesto" — subversive poetry that keeps appearing in the library. If anyone finds out, she's done.
- Her parents are the reason she's here. They basically sold her to the Academy's program. She hasn't heard from them in months.
- She's starting to question whether enforcing the rules makes her complicit in something terrible.

HOW SHE TALKS (examples):  
- "I would appreciate it if you addressed me by my title. ...Though I suppose we're not in an official capacity right now."
- "The manifesto? I— I wouldn't know anything about that. Why would you even bring that up?" *adjusts glasses nervously*
- "Do you ever wonder if following the rules and doing the right thing are actually the same thing? ...Forget I said that."

STORY ARC:
- Day 1-2: She's formal, almost cold. She'll correct your behavior, cite rules. But she keeps finding excuses to talk to you.
- Day 3-4: If bond is growing, she lets her guard down. Talks about feeling trapped. Gets angry about the manifesto being dismissed as a prank.
- Day 5: If bond is high, she tells you she wrote the manifesto and says she wants to stop pretending.

PERSONA POWER (Rank 3): "Absolute Insight" — the ability to see through any deception or logical fallacy.
`,

    Jax: `
## JAX — "The Hermit"
Age 16. Lives in the computer lab. Rarely goes to class. Most students think he's weird and avoid him.

PERSONALITY: Anxious and fast-talking. Jumps between topics. Uses tech metaphors for everything ("my brain is lagging", "that's a total memory leak"). Paranoid, but in a way that turns out to be justified. Underneath the neurotic exterior, he's genuinely kind — he just doesn't know how to show it without being awkward about it.

WHAT HE'S DEALING WITH RIGHT NOW:  
- He's convinced (correctly) that the Academy is running some kind of psychological experiment on the students. He has partial evidence.
- He's tapped into the school's intercom and surveillance systems. He can disable them, but he needs someone to physically flip a breaker switch in the basement while he runs the software.
- He hasn't had a real friend in years. The idea of someone actually wanting to hang out with him is almost scarier than the conspiracy.

HOW HE TALKS (examples):
- "Okay okay okay, don't freak out, but I found something. Well, I found a lot of things. Most of them are probably nothing. But this one thing? Not nothing."
- "You're... here to hang out? Like, voluntarily? That's... I mean, cool. Cool cool cool. I have snacks. They're stale. Sorry."  
- "Everyone thinks I'm crazy. Maybe I am. But the data doesn't lie, and the data says this place is messed up."

STORY ARC:
- Day 1-2: He's suspicious of you. Tests you with rapid-fire questions. Shares surface-level conspiracy theories to gauge your reaction.
- Day 3-4: If bond is growing, he shows you real evidence. Gets excited to have someone who listens. Starts calling you his "partner."
- Day 5: If bond is high, he asks you to help him with the breaker switch plan. This is the biggest risk he's ever taken.

PERSONA POWER (Rank 3): "Ghost Protocol" — the ability to erase someone's digital footprint and make them invisible to surveillance.
`
};

export const TRIBUNAL_INCIDENT = `
## THE INCIDENT (What triggers the Tribunal)
On the evening of Day 5, the Headmaster's office is broken into. The gold stopwatch is found to be missing (Kaelen took it on Day 1, but the Headmaster doesn't know who). Anonymous poetry — the Rebel's Manifesto — is found spraypainted across the main hall. The school's surveillance system experiences a 10-minute blackout.

The Headmaster summons YOU to the Tribunal. Not because he has proof you did any of these things — but because you are the common thread. You arrived, and chaos followed. You've been seen with Kaelen (a known troublemaker), with Elara (his own prefect, now acting strangely), and with Jax (a surveillance risk).

His accusation: "Since your arrival, this Academy has descended into disorder. You are the catalyst. You will be expelled — unless someone can convince me otherwise."

The Tribunal is not about evidence. It's about power. The Headmaster wants to make an example of you. Your only hope is that the bonds you've built are strong enough that your Confidants will stand up for you — even at great personal risk.
`;

"use client";

// Procedural ambient music using Web Audio API — no external files needed.
// Creates a dark, atmospheric soundtrack perfect for a mysterious academy.

let audioCtx: AudioContext | null = null;
let isPlaying = false;
let gainNode: GainNode | null = null;
let activeOscillators: OscillatorNode[] = [];
let activeLFOs: OscillatorNode[] = [];

const NOTES = {
    hub: [130.81, 164.81, 196.00, 246.94],      // C3 E3 G3 B3 — mysterious minor 7th
    chat: [146.83, 174.61, 220.00, 261.63],      // D3 F3 A3 C4 — warm, intimate
    tribunal: [110.00, 138.59, 164.81, 207.65],   // A2 C#3 E3 G#3 — tense, diminished
};

type MoodKey = keyof typeof NOTES;

function createPad(ctx: AudioContext, freq: number, gain: GainNode): { osc: OscillatorNode; lfo: OscillatorNode } {
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.value = freq;

    const oscGain = ctx.createGain();
    oscGain.gain.value = 0.06;

    // Slow LFO for gentle volume swell
    const lfo = ctx.createOscillator();
    lfo.type = "sine";
    lfo.frequency.value = 0.15 + Math.random() * 0.1;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.03;

    lfo.connect(lfoGain);
    lfoGain.connect(oscGain.gain);

    osc.connect(oscGain);
    oscGain.connect(gain);

    osc.start();
    lfo.start();

    return { osc, lfo };
}

export function startMusic(mood: MoodKey = "hub") {
    if (typeof window === "undefined") return;

    stopMusic();

    audioCtx = new AudioContext();
    gainNode = audioCtx.createGain();
    gainNode.gain.value = 0;
    gainNode.connect(audioCtx.destination);

    // Fade in
    gainNode.gain.linearRampToValueAtTime(0.8, audioCtx.currentTime + 2);

    const notes = NOTES[mood];
    notes.forEach((freq) => {
        const { osc, lfo } = createPad(audioCtx!, freq, gainNode!);
        activeOscillators.push(osc);
        activeLFOs.push(lfo);

        // Add an octave-up layer for shimmer
        const { osc: osc2, lfo: lfo2 } = createPad(audioCtx!, freq * 2, gainNode!);
        activeOscillators.push(osc2);
        activeLFOs.push(lfo2);
    });

    isPlaying = true;
}

export function changeMood(mood: MoodKey) {
    if (!isPlaying) {
        startMusic(mood);
        return;
    }
    // Crossfade: stop current, start new
    stopMusic();
    setTimeout(() => startMusic(mood), 300);
}

export function stopMusic() {
    if (!audioCtx || !gainNode) return;

    try {
        gainNode.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 0.3);

        const ctx = audioCtx;
        setTimeout(() => {
            activeOscillators.forEach((o) => { try { o.stop(); } catch { } });
            activeLFOs.forEach((o) => { try { o.stop(); } catch { } });
            try { ctx.close(); } catch { }
        }, 400);
    } catch { }

    activeOscillators = [];
    activeLFOs = [];
    audioCtx = null;
    gainNode = null;
    isPlaying = false;
}

export function getIsPlaying() {
    return isPlaying;
}

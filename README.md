# Whatever, Laugh (Phase 1)

Expo React Native app that compares a user's laugh to a template and returns a real similarity score (0-100).  
No randomness, no fake scoring.

## How it works

### 1) Audio capture
We use `expo-av` with metering enabled. Every ~100 ms we collect a dB value (loudness).  
The raw audio file is deleted immediately after scoring.

### 2) Feature extraction (same features as templates)
From the metering series:

- **avgEnergy**: mean loudness in dB.
- **energyVariance**: variance of loudness in dB.
- **laughBurstRate**: number of loud "bursts" per second (thresholded above mean + 0.75 std with a 250 ms gap).
- **avgPitch**: estimated modulation rate (Hz) via autocorrelation of the energy envelope.

These are extracted in `src/services/featureExtractor.ts`.

### 3) Normalization
Each feature is normalized to a 0-1 range before comparison:

- avgEnergy: -50 dB -> -5 dB
- energyVariance: 0 -> 200
- laughBurstRate: 0 -> 6 bursts/sec
- avgPitch: 0.8 -> 6 Hz

### 3.5) Personal calibration baseline
The app stores a personal baseline from short laugh samples.

- First-time users are guided through **Calibration** after microphone permission.
- Calibration becomes active after 3 samples.
- Once active, user and target features are projected into the user's own range
  before similarity scoring.

### 4) Similarity & score
For **Imitate** and **Daily** modes:

1. Build a 4D vector from normalized features.  
2. Compute **cosine similarity**.  
3. Map similarity to a 0-100 score.

Breakdown:
- **Energy** = similarity over avgEnergy + energyVariance  
- **Rhythm** = similarity over laughBurstRate  
- **Pitch** = similarity over avgPitch

### 5) Modes
- **Imitate**: compares to a template signature from `src/data/template_signatures.json`.  
- **Together**: score is based on duration + stability (low energy variance) + pitch.  
- **Daily**: deterministic daily target vector derived from the local date seed.
- **Duel**: local pass-and-play battle (Player 1 vs Player 2), winner is highest score.

### 6) Weekly challenge + badges
- A deterministic weekly challenge is selected from a rotating set.
- Progress is measured from runs completed during the current local week (Monday start).
- Completing the challenge unlocks a badge stored locally.

### 7) Shareable score card image
- Results screen captures the score card as a PNG image from the UI.
- The PNG file is shared through the native share sheet.

### 8) Advanced stats
- Stats screen includes per-mode trend cards (average, recent sparkline, and momentum delta).
- Rolling average chart tracks score consistency over recent runs.
- Improvement graph compares early vs recent breakdown metrics (Energy/Rhythm/Pitch).

### 9) Adaptive Daily difficulty
- Daily mode now adjusts tolerance based on recent Daily performance and Daily streak.
- Better streak/performance makes matching stricter; lower streak/performance keeps it more forgiving.
- Results include a Daily difficulty insight line.

### 10) Onboarding flow
- New two-step onboarding after permission:
  - Mic test with live meter feedback.
  - Mini tutorial explaining Energy, Rhythm, Pitch, and quality impact.
- Completion marks onboarding done and continues to calibration.

## Storage
History, calibration profile, and unlocked badges are stored locally with AsyncStorage.

## Run

```bash
npm install
npm run start
```

## Tests

```bash
npm test
```

## Notes
- Scoring is deterministic and derived from actual signal features.  
- User audio files are deleted by default after scoring.
- Template audio used for "Imitate" playback lives in `assets/templates/*.wav` and can be regenerated with `node scripts/generateTemplateAudio.js`.

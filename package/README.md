# Capitano UI

Animated React components written in TypeScript. Requires React 18+ and nothing else. Import the stylesheet once in your app.

```sh
npm install capitano-ui@beta
```

This is a beta: names and props can still change between versions.

```tsx
"use client";
import { WaveSlider, RippleButton } from "capitano-ui";
import "capitano-ui/styles.css";

export function Controls() {
  return (
    <>
      <WaveSlider label="Gain" initial={42} onChange={console.log} />
      <RippleButton onClick={() => console.log("Saved")}>Save</RippleButton>
    </>
  );
}
```

Run `npx capitano-ui list` for every component. Among them are AsciiKnot, AsciiTerrain, CipherText, ThinkingBloom, GlassDock, PrismPass, GlassWeather, CardStack, GlassFolder, GlassPlayer, Bookshelf, WaveSlider, TickSlider, MorphSwitch, SlidingTabs, RippleButton, FlipText, DotOrb and ParticleWave. Import named exports from the package root. Supply your own media URLs for CardStack and GlassPlayer.

Set `--cu-accent` on an ancestor to change the highlight color. Set `--cu-inverse` for the text on the selected tab. Use the color prop to customize each canvas. Reduced motion is respected automatically.

## Editable source

Once installed, run `npx capitano-ui list` to see component names. Run `npx capitano-ui add glass-weather wave-slider --dry-run` to check the paths, then omit `--dry-run` to write the files. Run from your app root. Local changes are preserved.

```tsx
import { GlassWeather } from "./components/capitano/glass-weather";

export default function Example() {
  return (
    <GlassWeather
      place="Dolomites, Italy"
      temperatures={[18, 16, 15, 13, 12]}
    />
  );
}
```

## Agent status

Use ThoughtHalo, PixelMind or AgentSteps to display progress from your own agent events. The status is announced politely. All three support thinking, pondering, searching, researching, writing, waiting, complete and error. The optional label overrides the phase text.

```tsx
import { ThoughtHalo, type AgentPhase } from "capitano-ui";
import "capitano-ui/styles.css";

export function ReplyStatus({ phase }: { phase: AgentPhase }) {
  return <ThoughtHalo phase={phase} />;
}
```

Use AgentSteps for a plan, search and write sequence. Its waiting and error states leave all steps unmarked when progress is unknown.

## ASCII icons

Use `AsciiIcon` for React or `asciiText("heart", "plain")` for monospaced text. The 320 masks in `iconSets` are grouped by category. For editable source use `npx capitano-ui add ascii-icon` once the package is installed.

```tsx
import { AsciiIcon } from "capitano-ui";
import "capitano-ui/styles.css";

export const Badge = () => (
  <AsciiIcon
    name="heart"
    mode="3d"
    size={72}
    color="#ff733e"
    label="Favorite"
  />
);
```

Modes are plain, shaded and 3d. Use label for meaningful icons and omit it for decoration. The depth and gradients require CSS. Plain text copies contain characters only.

### Agent component directory

| Area    | Exports                                                                     |
| ------- | --------------------------------------------------------------------------- |
| Signals | PhaseShift, OrbitTrace, SpectrumVoice, RadarSweep, NeuralMesh, TokenCascade |
| Motion  | PrismLoop, InkPulse                                                         |

Signals and motion components accept the same phase and label props as ThoughtHalo. Once the package is installed, use `npx capitano-ui add orbit-trace prism-loop ink-pulse` for editable source.

Use `<PhaseShift phase="pondering" />` when comparing options. Use `searching` for finding sources and `researching` for reading them. Only show these states while the corresponding operation is active. The library never advances phases on a timer.

## License

MIT, © 2026 Bishrul Haq. A few icon drawings come from Lucide and Feather; their licenses are in `THIRD-PARTY-NOTICES.txt`.

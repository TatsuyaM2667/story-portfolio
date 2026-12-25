# STORYBOARD

1 unit = 170vh, 45.4 units in total (about 77 screens). The project list comes after the fixed stage as an ordinary page.

| time  | scene       | ground                           | 3D                             | type / diagrams                                                                                                                           | transition                            |
| ----- | ----------- | -------------------------------- | ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------- |
| 0     | 00 POST     | ink                              | Core                           | BIOS self-test, hex dump, glitch logo                                                                                                     | strobe → flash                        |
| 1.45  | 01 CORE     | paper                            | Core orbit, burst of dots      | masked headline, typewriter, BUILD / UNDERSTAND slam, diagonal tickers                                                                    | zoom punch, shake, stripe wipe        |
| 4.4   | INDEX       | ame                              | —                              | shapes, typed table of contents                                                                                                           | iris                                  |
| 5.5   | 02 CIRCUIT  | ink                              | PCB: traces grow, signals run  | pin labels, I²C oscilloscope, full-screen circuit draw, C / Arduino / ESP-IDF                                                             | RGB split, crane to top-down, shutter |
| 8.15  | 03 HARDWARE | paper                            | CanSat, figure                 | reticle, telemetry counters + altitude graph                                                                                              | rack focus, glitch                    |
| 10.95 | 04 RADIO    | red                              | hand → ESP32                   | LoRa chirp spectrogram, packet layout, LoRa / WiFi / BLE split                                                                            | RGB split                             |
| 13.55 | 05 EDGE     | ink                              | PCB from above, fast pulses    | 3 × ESP32 cluster: web / DB / AP tiers, packets over ESP-NOW                                                                              | RGB split, glitch                     |
| 13.55 | 05 KERNEL   | red                              | kneeling figure                | heptagram, INSIDE slam, Tux strobe, BORE Gantt, strace                                                                                    | shutter                               |
| 16.25 | 06 SOURCE   | ink                              | light tunnel                   | scrambled title, LFS package build + progress                                                                                             | pixelate, speed ramp                  |
| 18.9  | 07 LANGUAGE | yellow → ame → red               | slowed tunnel                  | Zig / Odin / Rust logos + typed code (EN + JP), 3×3 logo grid, terminal-pixel-animation pipeline (Odin / Zig → terminal and Wasm → React) | strobes                               |
| 22.6  | 08 UNIX     | ame → paper → red → ink → yellow | —                              | Arch → Chimera → FreeBSD rail, "Do one thing and do it well" (McIlroy), small-command grid + pipe                                         | glitch, strobes                       |
| 25.62 | 09 WEB      | paper                            | windows tile 3×3               | THE WEB + React / TS / Bun / Wasm / WebGPU, typed TSX, "You are looking at it."                                                           | whip pan (blur + RGB)                 |
| 28.25 | 10 DESKTOP  | red → paper                      | CRT: Chimera boot log          | Seoritsu. splash, desktop layer stack                                                                                                     | glitch, clip wipe                     |
| 33.6  | 12 TERMINAL | ink → paper                      | —                              | kuraokami window running music-tui: a live Braille-rendered MV                                                                            | iris, pixelate                        |
| 31.0  | 11 FUTURE   | ink                              | 7 walkers gather               | NEXT. slam, path Hosei Daini → SAK University → UK, CHERI capability, monolithic vs microkernel                                           | RGB split                             |
| 34.3  | RECAP       | all                              | rapid cuts through all 9 shots | numbered chapter labels                                                                                                                   | punch every cut, strobes              |
| 36.2  | CREDITS     | ink                              | —                              | roll + "built with" logos                                                                                                                 | —                                     |

Logos: `public/logos/` (Simple Icons, CC0; Odin from odin-lang.org, Chimera Linux from chimera-linux.org). They are trademarks of their owners.

Times after 13.55 in the table above are from before EDGE and TERMINAL were inserted (each +2.6); the code holds the current values.

WHOAMI (4.4–6.5, ame ground) was inserted after CORE: a braille self-portrait typed in a terminal and the halftone avatar; every later time shifted +2.2. Contacts live in `src/data/contact.ts` (null url = hidden). Regenerate the portrait with `python3 blender/portrait.py <photo>`.

LANGUAGE (23.7) now opens with a 0.8-unit title card ("Languages I write in." / 使用言語) and numbers each panel 01–03; every later time shifted +0.8 (SCENES 46.2). A "SCROLL ↓" nudge appears after 1.4 s of idle when auto-scroll is off.
INDEX now shows one shape per table-of-contents item (12, 0.15 units each) and highlights that row; INDEX lengthened by 1.0 (SCENES 47.2).

## Reading holds and navigation

- `HOLDS` in `src/Experience.tsx` lists `[time, length]` pairs. At each one the scroll keeps going but the timeline stays put, so text can be read. Cue times are never shifted for this; only the scroll → time mapping (`drive`) gets flat segments. Total scroll length is `UNITS` (scenes + holds).
- To add a hold, pick a time where a box is fully shown and append it; nothing else moves.
- The chapter name in the top bar opens a menu (jump without fast-forwarding). Space / PageDown go to the next hold, Shift+Space / PageUp to the previous one; the NEXT button does the same.

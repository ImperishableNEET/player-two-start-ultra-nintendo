# Ultra Nintendo • Player Two Start • Rev 2

**[Play Seabird](https://imperishableneet.github.io/player-two-start-ultra-nintendo/)** · [Gameplay video](https://github.com/ImperishableNEET/player-two-start-ultra-nintendo/releases/download/v0.2.0/Seabird.mp4) · [Offline kit](https://github.com/ImperishableNEET/player-two-start-ultra-nintendo/releases/download/v0.2.0/Ultra-Nintendo-Rev-2.zip) · [Rev 1 prototype](Ultra/)

[![Seabird coastal flight](Preview.png)](https://imperishableneet.github.io/player-two-start-ultra-nintendo/)

[Nintendo Playstation](https://imperishableneet.github.io/player-two-start-nintendo-playstation/) · [Compatibility lab](https://imperishableneet.github.io/player-two-start-nintendo-playstation/Compatibility/Report.html) · [SNES-CD](https://imperishableneet.github.io/player-two-start-snes-cd/) · [Field Station 32 (N32)](https://imperishableneet.github.io/field-station-32/) · [Theseus Field Copy](https://imperishableneet.github.io/theseus-field-copy/)

Extract the folder and open **Ultra Nintendo Rev 2.html** in a desktop browser. No installation or network is required. Keep SNES-CD.html beside it for the legacy player. The two built-in programs execute guest SuperH machine code. No game-specific drawing code runs in the browser shell.

## Fly Seabird

Press Enter or Launch. Use left and right arrows, D-pad or left stick. Center the gold guide above the white notch to clear each gate. The left number counts successful passes, the center strip tracks the 20 gates and the right number is your card record. After the finish, press Enter to fly again. Space pauses. Click Sound on to enable the original music and engine. The soundtrack includes a repeating synthesizer pattern, percussion and stereo effects.

## Other discs and devices

- **Port check** draws four controller panels. Move the sticks and press buttons to light the indicators and request vibration. Teal panels indicate cards, and the lower bar shows whether the first card word contains data.
- **Open GigaDisc** loads a Rev 2 .ugd. Load Probe.ugd for a division test. Green means the arithmetic passed, red indicates a failure. Rev 1 UGD1 binaries require the prototype player.
- **Memory cards** are shared across titles. Choose the port before ejecting or inserting. Export a 4 MiB .umc before moving browsers or files. Import into another port to transfer a card. IndexedDB availability and file origins vary by browser. Ejection is temporary, and previously saved cards are inserted again on reload. Untrusted programs can write inserted cards.
- **Open tracks** accepts browser audio files and raw stereo CD audio tracks (.bin, .raw or .cdda, little-endian signed 16-bit PCM at 44.1 kHz, 2352 bytes per sector). Select multiple files to queue them. Supply audio tracks only. No mixed-mode cue sheets, physical drives or optical copy protection are modeled.
- **SNES-CD** opens the existing emulator. Choose Open disc there to play .ptscd files. Browser Back returns to Ultra. The players use separate save systems. The shared legacy-card behavior from the story remains outstanding.

## Architecture

[Hardware dossier](HARDWARE.md) records the source lines and Rev 1 comparison. [Guest programming and timing](SDK.md) specifies the Rev 2 choices. The launch specification takes priority over the earlier development meeting. This is a fan interpretation of RySenkari and Nivek's fictional console.

| Published device | Rev 2 behavior |
|---|---|
| Custom Hitachi Hippolyta, 141.75 MHz | Little-endian SH-3 integer interpreter with branch delay slots plus a four-lane fixed-point transform device. The 128-bit description inspired the parallel datapath. |
| Sony Artemis, 100 MHz | Screen-space depth test, camera-space near clipping, texture modulation, perspective correction, fog, optional backface rejection and half blending. 64-bit color clear traffic modeled as two 32-bit pixels per beat. |
| Sony Calliope, 46 MHz | 32 software voices with Sony-style predictive ADPCM, pitch interpolation, volume, pan, looping and cross-channel feedback delay. |
| 16 MB Rambus DRAM | One shared 16 MiB guest address space. Display backing and decoded sound buffers are host-side. |
| GigaDisc, 1,024,000,000 bytes | Boot image plus checked payload, one timed read request at a time. Browser buffers the whole disc and checks both CRCs. |
| Four controller ports | Two sticks, Select, Start, D-pad, four face and four shoulder buttons per port. Graded dual-rumble requests where supported. |

The story does not supply the instruction extensions, clocks per operation, command format, video modes, sound voice count or save filesystem. The clocks above establish device budgets. The published 220 and 850 MIPS figures remain ratings, with no benchmark or instruction mix to reproduce them. This is a functional emulator with estimated timing. The SH-3 subset omits privileged execution, MMU, cache behavior, interrupt handling and some integer instructions. Unsupported opcodes stop with an address. There is no full hardware BIOS.

## Verification

A 1,660-frame scripted run in Node cleared 20 of 20 gates. The busiest observed frames used 204,450 scalar instructions, 385,995 estimated graphics clocks and 288,540 estimated sound clocks. Peak submission was 365 triangles. These are individual maxima on one route. Tests also cover branch slots, division, transforms, depth, clipping, ADPCM prediction, disc bounds, corruption, transfers, all four logical ports and shared card data.

An isolated Edge run checked keyboard launch, banking, audio samples, port state, Select, ejection, save reload, export size, external image loading, raw PCM playback and the legacy player opening. Physical controllers and motor strength were not tested. The included preview is a browser capture.

The legacy player contains Snes9x under its personal noncommercial terms. See SNES-CREDITS.md and the accompanying license files. No commercial software or original console firmware is needed for the bundled programs.

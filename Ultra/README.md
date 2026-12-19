# Ultra Nintendo • Player Two Start • Rev 1

Extract and open Ultra Nintendo.html offline. Both native demos are embedded. Keep SNES-CD.html alongside for legacy .ptscd games. Browser Back returns to Ultra.

Afterglow starts with Enter or steering. Use left/right or the left stick. Fly through cyan gates. Gold shows the best streak stored by boot CRC in browser local storage. Moving files or changing browser profiles may change storage. Turn on Sound for synth audio. Space pauses.

Prism 3D draws a textured cube. Hold left to reverse or right to accelerate. Open GigaDisc boots .ugd images. Probe shows a near-black blue screen. Open audio tracks plays selected browser-supported files in order. Physical discs and raw CD images are unsupported.

## Design

[RySenkari and Nivek, Player Two Start, E3 1997](https://www.alternatehistory.com/forum/threads/player-two-start-an-snes-cd-timeline.280151/page-89) describes four ports, a gold 1 GB GigaDisc and playback of SNES-CD games and music CDs. Massively Multiplayer describes the right stick. CPU, clocks, GPU, memory map and format are engineering choices. Legacy mode delegates to the existing standalone SNES-CD emulator.

## Development

Use Python 3 and Zig 0.14.1 on PATH. Run python build.py here to regenerate the discs and HTML. Copy Probe.c to MyName.c and run python build.py MyName. Keep bundled discs present during assembly. Run node test.cjs and python check.py (Playwright and Edge).

UGD1 begins with ASCII UGD1 then little-endian uint32 boot length, IEEE CRC32 of boot bytes and entry address. Next are 48 bytes of zero-padded UTF-8 title. Boot bytes at offset 64 load at 0x10000, maximum 0x7e0000 bytes. Append assets up to 1,000,000,000 total bytes. The browser buffers the entire file.

N32 R3000 little-endian MIPS I, load and branch delays, soft float, no COP2 geometry unit. Stack starts at 0x7ffff0. Each frame allows 1.5 million clocks at nominal 60 Hz, equivalent to 90 MHz. PRESENT sleeps until next frame. Excess time faults. Host refresh may limit speed. Graphics and reads are synchronous without hardware timing.

8 MiB RAM at zero, 32 KiB save at 0x10000000. IO indices are word offsets from 0x1f000000.

| Index | Function |
|---|---|
|0–3|Clear RGB and depth, present, triangle wave Hz (0 silent), frame number|
|4–7|Buttons from bit zero left/right/start/up/down/A/B/X/Y/L/R/LT/RT. Keyboard arrows, Enter, Z X A S Q W 1 2 feed port one|
|8–11|Per port signed bytes LX LY RX RY positive right/down|
|16–19|Three XY vertices then RGB triggers flat triangle|
|20–22|Origin, size, RGB triggers rectangle|
|24–27|Disc offset, RAM destination, count triggers read up to 65536 bytes, status 0 success or 1 range error|
|29 then 28|Set 64×64 RGB word texture pointer then submit pointer to three vertices, five signed words each x y positive-depth u v. Use memory barriers as in Prism.c|

320×240 top left origin. Packed XY has signed x in low half. RGB is 0xRRGGBB. Textured triangles use nearest wrapping, perspective correction and reciprocal depth. Flat primitives draw in order without depth. Clip behind-camera geometry in guest code.

R3000 from SNES-CD / N32, see LICENSE-N32. The legacy player includes Snes9x under personal noncommercial terms. See SNES-CREDITS.md, LICENSE-Snes9x and LICENSE-FS32. Independent fan project.

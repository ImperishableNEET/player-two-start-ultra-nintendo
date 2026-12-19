# Ultra Nintendo • Hardware evidence and Rev 1 audit

Use the **Ultra Nintendo Technical Specifications** section in Player Two Start (PTS), lines 54230–54254, immediately before the November 21, 1997 North American launch (54262–54266). It supersedes the October 14, 1996 development meeting. The release price was $299.99. All line numbers count blank lines in the original text files.

## Launch target

| Device | Published design | Rev 1 implication | PTS line |
|---|---|---|---|
| Hippolyta | Custom Hitachi SH-3, described as 128-bit, 141.75 MHz, rated 220 MIPS | Replace the 90 MHz R3000 target. Recompile guest code and change the loader. Keep old discs explicitly identified as prototypes. | 54244 |
| Artemis | Sony 64-bit GPU, 100 MHz, rated 850 MIPS | Model a separate graphics budget. The existing host renderer has no clock. | 54246 |
| Memory | 16 MB Rambus DRAM | Rev 1 has 8 MiB. Allocation to video and sound is unspecified. | 54248 |
| Calliope | Custom Sony audio processor designed by Ken Kutaragi, 46 MHz | A single triangle oscillator cannot deliver the sampled speech and effects described. | 54250, 54782–54788 |
| Sony GigaDisc | 1,024,000,000 bytes | Raise both 1,000,000,000-byte limits by 24,000,000 bytes. UGD1 is our invention. | 36078–36080, 54254 |
| Compatibility | SNES-CD games and music CDs | The separate legacy player and audio file playlist are partial substitutes. No stock SNES cartridge slot specified. | 54254 |
| Memory cards | 4 MB each, removable, rear controller slot also accepts accessories | Replace isolated 32 KiB saves with selectable card images that multiple games can inspect. | 54236 |
| Controllers | Four flat ports. Two sticks flank Start and Select. Left D-pad. Red A, green B, blue X, yellow Y. L/R above ZL/ZR. Built-in variable Rumbleshock. | Add Select, per-pad accessory state and graded vibration. Trigger travel and motor count unspecified. | 54236, 53552, 54794 |

MIPS here measures millions of instructions per second. It does not identify the CPU architecture. The custom 128-bit designation does not define register widths, instruction encodings or vector extensions. A documented SH-3 baseline with explicitly provisional extensions would be an engineering choice. Do not equate GPU MIPS to polygons per second.

## Physical reference

PTS 54234–54236 describes a black rectangular unit slightly smaller than an original Xbox One. Red Nintendo mark centered on top. Front upper-left disc slot, top-center Ultra Nintendo name, small silver Sony mark lower right. The controller connectors resemble PS1 ports. Rear composite, RGB component (the story's wording), S-Video and N64-like power connection. Do not assume a particular RGB pinout or progressive scan.

## Evidence for emulator behavior

- PTS 36008–36080 gives 140.5 MHz CPU and 102 MHz GPU as development figures and makes 16 MB contingent on Rambus pricing. The preview at 39768–39774 gives approximate clocks. The launch table resolves all three.
- PTS 54254 places graphics above the real N64 and characterizes the machine as a precursor to Dreamcast. PTS 54776–54778 claims over 16 million simultaneous colors in Nintendo Power. Support full RGB color. This is marketing evidence, not a framebuffer layout or a specified display mode.
- PTS 53728 and 54684 describe moving racing data between households. PTS 54752 describes swapping cards to detect an older SNES save. PTS 79498 describes unlocks based on other games' saves. Test a shared card across two discs, then unplug it and verify the data is unavailable.
- PTS 92806–92810 describes the absence of online matchmaking for StarCraft and lack of online play on the console at that time. Avoid assuming an integrated network service.
- Battle Royale (BR) 27106, 49664, 53869–53881 and 59286 cover mobile ports, Classic/Mini hardware and later emulation. BR 68952 gives lifetime sales. These are later products or retrospectives. No competing launch hardware table found.

## Unknowns

No confirmed register map, cache geometry, bus width, endianness, custom opcodes, texture formats, fill rate, depth precision, audio voice count, disc speed, sector layout, save filesystem or fixed resolution/frame rate found. Treat 320×240 and 60 Hz as demo settings. Keep assumptions separate from the published specification.

## Source provenance

Source archive SHA-256 9A03B5FFC0D45CA66A1DC451460DEFD5E26A01711434CC140B34C16D417B0E55.

- PTS — Player Two Start - RySenkari, Nivek.txt
- BR — Battle Royale_ The Last Generation Of An SNES-CD Saga - RySenkari.txt
- [Online E3 unveiling](https://www.alternatehistory.com/forum/threads/player-two-start-an-snes-cd-timeline.280151/page-89) for the earlier public description. The detailed launch figures above come from the local text.

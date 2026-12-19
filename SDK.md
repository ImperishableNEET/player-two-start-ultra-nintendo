# Ultra Rev 2 guest programming

## Build

The offline HTML and discs are ready to run. To compile programs use an Ubuntu 24.04 x86-64 shell with Python 3, GCC 13 SuperH and binutils. For a separate local install without system changes run the following from the source directory.

~~~sh
(
 mkdir -p ~/pts-ultra2/tool
 cd ~/pts-ultra2
 apt download gcc-13-sh4-linux-gnu cpp-13-sh4-linux-gnu binutils-sh4-linux-gnu
 for f in *.deb; do dpkg-deb -x "$f" tool; done
)
bash compile.sh
python3 build.py
node tests.cjs
~~~

On Windows the last two commands can be run with Windows Python and Node after compilation. To repeat the browser smoke test run python check.py with Playwright and Edge. The test uses an isolated browser context. The out folder contains generated assembly, ELF, flat binaries, listings and a Node module.

Write a new file such as Harbor.c using ultra.h. Run bash compile.sh Harbor and python3 build.py Harbor, then open Harbor.ugd in the player. Use a short ASCII filename. Programs must enter through BOOT, avoid returning, and call present once per frame. Start with Ports.c or Probe.c. Floating point, libc and system calls are unavailable.

~~~c
#include "ultra.h"
BOOT {
 for (;;) {
  R[0]=0x102439;
  rect(140+((signed char)sticks(0)>>1),100,40,40,0xffb54c);
  present();
 }
}
~~~

GCC 13.3.0 (Ubuntu revision 6ubuntu2~24.04cross1) uses -m4-nofpu to select its available integer backend. GNU as 2.42 enforces --isa=sh3 on each assembly file including the division stubs. Code accepted by the assembler can still use an instruction missing in this interpreter. Consult out/*.lst on a fault. GCC helper arithmetic, memcpy and memset are supplied as source. See [GCC SuperH options](https://gcc.gnu.org/onlinedocs/gcc/SH-Options.html) and the [Hitachi assembler reference](https://antime.kapsi.fi/sega/files/e702090_superh.pdf).

## Disc and address map

UGD2 starts with four ASCII magic bytes followed by little-endian uint32 boot length, boot CRC32, entry address and payload CRC32. Both checks use IEEE CRC32. Bytes 20–63 hold a zero-padded UTF-8 title. Boot code begins at 64, with remaining bytes available for assets. Size cap 1,024,000,000 bytes. Assets in Seabird are generated in build.py. The payload starts at the file offset in R[28].

Boot bytes load at 0x10000, initial R15 is 0xffffe0. RAM is zero initialized. The linker reserves the first 4 MiB for code and static allocations. The demo loads sound data at 0x400000. Use aligned byte, word and long accesses. The four 4 MiB cards start at 0x10000000 with stride 0x400000. Empty slots read as all ones. Seabird uses words 0 and 1 on card one for magic 0x53454132 and best score. It skips an unfamiliar nonzero magic. Back up cards before sharing them.

## Registers

All devices use 32-bit word indices from 0x1f000000. The header names this array R. The frame target is 60 Hz. The scalar interpreter charges one clock per instruction and allows 2,362,500 CPU clocks before yielding to the host. Present ends the slice early. GPU and sound are synchronous operations with separate modeled limits of 1,666,667 and 766,667 clocks respectively, rounded up. Over-budget graphics or sound halts the disc. See devices.js for operation costs. No wall-clock rate guarantee is implied.

| Index | Meaning |
|---|---|
| 0, 1 | Write RGB to clear color and depth, then write 1 to present |
| 2, 3 | Frame number and card presence mask |
| 4–7 | Button bits per port in order left, right, Start, up, down, A, B, X, Y, L, R, ZL, ZR, Select |
| 8–11 | Signed bytes LX LY RX RY, right and down positive |
| 12–15 | Write rumble once per frame. Low byte weak, next byte strong |
| 16–18 | Packed XY origin, width and height, RGB write triggers flat overlay. X or width in low half |
| 20, 21 | Triangle count then pointer triggers synchronous submission |
| 22, 23 | Fog RGB and far distance |
| 24–28 | Disc byte offset, RAM destination, length triggering read, status, payload offset |
| 29–31 | Vertex stride in bytes, count and triggering address for matrix unit |
| 32–37 | Voice, ADPCM address, block count, Q12 pitch, packed level and pan, key command |
| 40–43 | Guest scratch. Seabird exposes state, score, gate count and record |
| 44–47 | Most recent homogeneous transform result |
| 48–63 | Row-major 4×4 signed Q12 matrix |

Keyboard mapping follows the button order above with Left, Right, Enter, Up, Down, Z, X, A, S, Q, W, 1, 2 and Right Shift. Standard browser pads use their standard indices in connection order.

**Hippolyta.** Each vertex begins with three signed 32-bit integers. The inferred 128-bit unit computes four dot products against (x,y,z,1), using low 32-bit products and a 12-bit arithmetic shift. XYZ return in place. Charge four clocks per vertex. Seabird rotates its aircraft about the cockpit using this device. Compiler barriers surround packet submission.

**Artemis.** Each 72-byte packet contains three vertices of five signed words each (camera X,Y,Z and texel U,V), then RGB modulation, texture address or zero, and mode. Bits 0, 1 and 2 select fog, half blending without depth writes, and culling of negative screen determinant. Z increases away from camera. Near plane 16, focal distance 180 pixels, center (160,120), Y down. Textures are 64×64 wrapping RGB words. Opaque pixels update reciprocal depth. Submit translucent geometry last. Flat overlays ignore depth. Guest code supplies shading by face color.

**Drive.** Boot is immediate. Runtime reads transfer 10,240 bytes per frame after a nine-frame seek for head displacement above 2,048 bytes. Status 0 ready, 1 busy, 2 invalid range. Wait for completion before issuing another command. The game loads its entire 64 KiB bank at startup.

**Calliope.** Voices 0–31. Blocks are 16 bytes, with filter and shift in byte zero, byte one reserved, then 28 low-nibble-first samples. Five predictor pairs, signed saturation and pitch interpolation follow a [Sony SPU-inspired design](https://github.com/psx-spx/psx-spx.github.io/blob/stable/docs/soundprocessingunitspu.md). Rev 2 loops the complete sample via command 2. Command 1 plays once and 0 stops. Level 0–255 in low byte and signed pan −128 to 128 in high half. 4096 means original speed. Guest samples are decoded on key-on, then mixed at 44.1 kHz with a 4096-sample stereo feedback delay. The game uses predictor-zero samples. Each emulated frame produces 735 stereo pairs even when muted.

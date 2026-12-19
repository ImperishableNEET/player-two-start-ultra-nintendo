#!/bin/bash
set -eu
T=${ULTRA_TOOLS:-$HOME/pts-ultra2/tool/usr}
export PATH="$T/bin:$PATH"
export LD_LIBRARY_PATH="$T/lib/x86_64-linux-gnu:${LD_LIBRARY_PATH:-}"
mkdir -p out
sh4-linux-gnu-as --little --isa=sh3 div.S -o out/div.o
if [ "$#" -eq 0 ]; then set -- Seabird Ports Probe; fi
for game in runtime "$@"; do
 sh4-linux-gnu-gcc-13 -m4-nofpu -ml -ffreestanding -fno-pic -fno-pie -fno-stack-protector -fno-unwind-tables -fno-asynchronous-unwind-tables -fno-strict-aliasing -Os -Wall -S "$game.c" -o "out/$game.s"
 sh4-linux-gnu-as --little --isa=sh3 "out/$game.s" -o "out/$game.o"
 if [ "$game" = runtime ]; then continue; fi
 sh4-linux-gnu-ld -EL -T ultra.ld "out/$game.o" out/runtime.o out/div.o -o "out/$game.elf"
 sh4-linux-gnu-objcopy -O binary "out/$game.elf" "out/$game.bin"
 sh4-linux-gnu-objdump -d "out/$game.elf" > "out/$game.lst"
done

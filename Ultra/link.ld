ENTRY(start)
SECTIONS {
 . = 0x10000;
 .text : { *(.boot) *(.text*) }
 .rodata : { *(.rodata*) }
 .data : { *(.data*) *(.sdata*) *(.got*) }
 .bss : { *(.bss*) *(.sbss*) }
 /DISCARD/ : { *(.MIPS*) *(.reginfo) *(.comment) *(.eh_frame*) }
}

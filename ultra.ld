ENTRY(start)
PHDRS { code PT_LOAD FLAGS(5); data PT_LOAD FLAGS(6); }
SECTIONS {
 . = 0x10000;
 .text : { *(.boot) *(.text*) } :code
 .rodata : { *(.rodata*) }
 . = ALIGN(4096);
 .data : { *(.data*) } :data
 .bss : { *(.bss*) *(COMMON) }
 ASSERT(. < 0x400000, "program exceeds guest allocation")
 /DISCARD/ : { *(.comment) *(.note*) }
}

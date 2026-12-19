.macro divide_stub label,func
.global \label
.align 2
\label:
 mov.l r1,@-r15
 mov.l r2,@-r15
 mov.l r3,@-r15
 mov.l r4,@-r15
 mov.l r5,@-r15
 mov.l r6,@-r15
 mov.l r7,@-r15
 sts.l pr,@-r15
 mov.l 1f,r0
 jsr @r0
 nop
 lds.l @r15+,pr
 mov.l @r15+,r7
 mov.l @r15+,r6
 mov.l @r15+,r5
 mov.l @r15+,r4
 mov.l @r15+,r3
 mov.l @r15+,r2
 rts
 mov.l @r15+,r1
.align 2
1: .long \func
.endm
divide_stub __sdivsi3_i4i,__sdivsi3
divide_stub __udivsi3_i4i,__udivsi3
.section .note.GNU-stack,"",@progbits

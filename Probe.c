#include "ultra.h"
BOOT {
 volatile int a=-1997,b=23;
 R[40]=a/b;R[41]=a%b;R[42]=(unsigned)-a/(unsigned)b;
 for(;;){
 R[0]=R[40]==(unsigned)-86&&R[41]==(unsigned)-19&&R[42]==86?0x176454:0xb42d40;
 present();
 }
}

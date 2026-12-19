#include "ultra.h"
BOOT {
 for(;;){
 R[0]=0x102035;
 for(int i=0;i<4;i++){
 int x=12+i*77;
 U bits=pad(i);
 if(bits) R[12+i]=0x6060;
 rect(x,40,65,146,(R[3]>>i&1)?0x126560:0x343450);
 for(int b=0;b<14;b++)rect(x+6+(b%7)*8,55+(b/7)*12,6,8,(bits>>b&1)?0xffda61:0x171727);
 for(int j=0;j<2;j++){
 int a=sticks(i)>>(j*16);
 rect(x+17+j*29+((signed char)a>>4),110+((signed char)(a>>8)>>4),4,4,0xffffff);
 }
 if(R[3]>>i&1)rect(x+8,155,card(i)[0]?48:4,8,0x7afdec);
 }
 present();
 }
}

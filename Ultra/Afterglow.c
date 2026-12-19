#include "ultra.h"
#define PINK 0xff4779
#define ICE 0x63faff
#define GOLD 0xffde77
#define DARK 0x100f29
static void digit(int x,int n,U c){
 int m=(int[]){63,6,91,79,102,109,125,7,127,111}[n];
 for(int i=0;i<7;i++)if(m>>i&1){
 int h=i==0||i==3||i==6;
 rect(x+(i==1||i==2?6:0),12+(i==3?12:i==6||i==2||i==4?6:0),h?8:2,h?2:8,c);
 }
}
static int lane(int i){return ((i*7+i/3)%5-2)*36;}
BOOT {
 int x=0,t=0,score=0,flash=0,vel=0,active=0;
 for(;;){
 U pad=PAD(0);int dir=!!(pad&2)-!!(pad&1);
 if(dir||pad&4||(signed char)STICK(0))active=1;
 vel=(vel*7)/8+dir*6+(signed char)STICK(0)/20;
 x+=vel/6;if(x>112)x=112;if(x< -112)x=-112;
 if(active)t++;
 int gate=t/90;
 if(t%90==0&&active){
 int d=x-lane(gate-1);
 if(d<27&&d> -27){score++;flash=15;if(score>(int)SAVE[0])SAVE[0]=score;}
 else{score=0;flash=-18;}
 }
 TONE(flash>0?660+flash*23:flash<0?85:active?110+((t/15)%4)*11:0);
 CLEAR(DARK);
 for(int i=0;i<56;i++)rect(0,i*2,320,2,0x201747+i*0x040101);
 for(int i=0;i<47;i++)rect((i*83)%320,(i*i*17)%67,1,1,0xffd6d1);
 for(int i=-32;i<=32;i++){
 int w=0;while(w*w+i*i<1024)w++;
 if(i<3||i%6>1)rect(160-w,73+i,w*2,1,i<0?GOLD:0xff9563);
 }
 for(int j=0;j<2;j++)for(int i=-2;i<12;i++){
 int a=i*36+j*17,b=66+j*14+((i*i*13+j*3)%30);
 tri(xy(a-36,112),xy(a+9,b),xy(a+52,112),j?0x28204e:0x713665);
 tri(xy(a+9,b),xy(a+52,112),xy(a+20,112),j?0x191738:0xa44769);
 }
 rect(0,110,320,2,PINK);
 for(int i=-9;i<=9;i++){
 int a=160+i*48;
 tri(xy(160,111),xy(a,240),xy(a+2,240),0x753771);
 }
 for(int i=0;i<18;i++){
 int z=i*10+t%10;
 int y=112+z*z/250;
 rect(0,y,320,1,0x733462);
 }
 for(int i=3;i>=0;i--){
 int s=270-i*90+t%90;
 int y=112+s*s/1440,c=160+lane(gate+i)*s/360,w=27*s/360,h=45*s/360;
 for(int k=-1;k<=1;k+=2){
 int a=c+k*w;
 rect(a-2,y-h,5,h,0x135779);rect(a-1,y-h,2,h,ICE);
 rect(a-3,y-h,7,3,GOLD);
 }
 rect(c-w,y-h,2*w,1,ICE);
 }
 int a=160+x;
 tri(xy(a-8,204),xy(a+8,204),xy(a,220+(t%6)),PINK);
 tri(xy(a,181),xy(a-23,210),xy(a,203),0xfff3c5);
 tri(xy(a,181),xy(a+23,210),xy(a,203),0xff7056);
 tri(xy(a,187),xy(a-6,201),xy(a+6,201),0x23376a);
 rect(a-6,204,12,3,ICE);
 for(int i=0,m=1;i<3;i++,m*=10){digit(34-i*11,score/m%10,ICE);digit(300-i*11,SAVE[0]/m%10,GOLD);}
 if(flash){rect(0,0,320,4,flash>0?ICE:PINK);flash+=flash>0?-1:1;}
 PRESENT();
 }
}

#include "ultra.h"
#define WHITE 0xffefd1
#define GOLD 0xffbc4a
#define AQUA 0x60ffe6
#define NAVY 0x142740
#define RED 0xf04c39
static U sea[4096],stone[4096];
static Tri list[1200];
static int cnt,cam,alt,roll;
static void tri(V a,V b,V c,U col,U *tex,int mode){
 Tri *p=&list[cnt++];p->v[0]=a;p->v[1]=b;p->v[2]=c;
 p->rgb=col;p->tex=(U)tex;p->mode=mode;
}
#define P(x,y,z) ((V){(x)-cam,(y)+alt,(z),0,0})
#define Q(x,y,z) ((V){(x),(y),(z),0,0})
static void quad(V a,V b,V c,V d,U col,U *tex,int mode){
 a.u=a.v=b.v=d.u=0;b.u=c.u=c.v=d.v=128;
 tri(a,b,c,col,tex,mode);tri(a,c,d,col,tex,mode);
}
static void box(int x,int y,int z,int w,int h,int d,U c,U *tex){
 int b=y+h,r=x+w,f=z+d;
 quad(P(x,y,z),P(r,y,z),P(r,b,z),P(x,b,z),c,tex,1);
 if(x>cam)quad(P(x,y,f),P(x,y,z),P(x,b,z),P(x,b,f),((c>>1)&0x7f7f7f)+0x111111,tex,1);
 if(r<cam)quad(P(r,y,z),P(r,y,f),P(r,b,f),P(r,b,z),((c>>1)&0x7f7f7f)+0x111111,tex,1);
 if(y+alt>0)quad(P(x,y,f),P(r,y,f),P(r,y,z),P(x,y,z),c,tex,1);
}
static void gate(int x,int z){
 box(x-93,-157,z,13,160,14,GOLD,0);box(x+80,-157,z,13,160,14,GOLD,0);
 box(x-93,-170,z,186,14,14,RED,0);
 for(int i=-1;i<=1;i+=2){
 int a=x+i*85;
 box(a-9,-140,z-3,18,35,18,WHITE,0);
 box(a-9,-68,z-3,18,31,18,WHITE,0);
 }
 tri(P(x-24,-145,z),P(x,-120,z),P(x+24,-145,z),AQUA,0,0);
 quad(P(x-80,-36,z),P(x+80,-36,z),P(x+80,-28,z),P(x-80,-28,z),AQUA,0,2);
}
static void plane(){
 int first=cnt;
 // A 3D banking transform about the pilot's seat, signed Q12 coefficients.
 int sine=roll*40,cosine=4096-((sine*sine)>>13);
 R[48]=cosine;R[49]=-sine;R[50]=0;R[51]=sine*18;
 R[52]=sine;R[53]=cosine;R[54]=0;R[55]=(4096-cosine)*18;
 R[56]=0;R[57]=0;R[58]=4096;R[59]=0;
 R[60]=0;R[61]=0;R[62]=0;R[63]=4096;
 for(int i=-1;i<=1;i+=2){
 V tip=Q(i*38,15,97),tail=Q(i*6,23,84),nose=Q(0,9,133);
 tri(nose,tip,tail,i<0?WHITE:0xffaa58,0,0);
 tri(Q(i*36,15,94),Q(i*30,17,92),Q(i*26,14,103),RED,0,0);
 tri(Q(i*29,17,91),Q(i*24,18,90),Q(i*21,15,102),NAVY,0,0);
 tri(Q(i*6,21,82),Q(i*23,24,82),Q(i*5,16,90),WHITE,0,0);
 tri(tail,Q(i*9,5,87),Q(i*2,20,100),RED,0,0);
 tri(Q(0,14,100),Q(i*7,21,93),nose,0x204568,0,0);
 tri(tail,Q(0,28,85),Q(0,14,100),i<0?0xff7037:0xbf2932,0,0);
 }
 tri(Q(-4,22,82),Q(4,22,82),Q(0,28,75),AQUA,0,0);
 tri(Q(-3,23,80),Q(3,23,80),Q(0,26,70),WHITE,0,0);
 for(int i=first;i<cnt;i++)transform(list[i].v,3);
}
static void digit(int x,int y,int n,U c){
 static const unsigned char seg[]={63,6,91,79,102,109,125,7,127,111};
 for(int i=0;i<7;i++)if(seg[n]>>i&1){
 int h=i==0||i==3||i==6;
 rect(x+(i==1||i==2?6:0),y+(i==3?12:i==6||i==2||i==4?6:0),h?8:2,h?2:8,c);
 }
}
static void number(int x,int v,U col){digit(x,10,v/10,col);digit(x+10,10,v%10,col);}
static int lane(int i){static const int a[]={0,128,-64,-162,32,162,0,-122,90,-80,172,48,-128,64,155,-32,-170,90,0,-96};return a[i];}
static void sky(int t){
 R[0]=0xffcf92;
 for(int i=0;i<56;i++)rect(0,i*2,320,2,RGB(53+i*3,103+i*2,162+i/2));
 for(int i=-22;i<=22;i++){
 int w=0;while(w*w+i*i<484)w++;
 rect(226-w,75+i,w*2,1,0xffefac);
 }
 for(int i=0;i<17;i++){
 int x=((i*127+t/8)&511)-90,y=30+(i*37&63);
 rect(x,y,35,2,WHITE);rect(x+6,y-2,17,2,0xffdeb6);
 }
 for(int i=-1;i<=10;i++){
 int x=i*34-(cam>>4),y=88+(i*i*9&15);

 for(int j=0;j<120-y;j++)rect(x-j,y+j,j*3,1,0xab9aaa);
 }
}
static void music(int tick){
 static const int scale[]={4096,4869,6137,7298,8192,7298,6137,4869,3649,4869,6137,7298,5470,6137,4869,3649};
 int beat=(tick>>3)&15;
 if(!(tick&7))play(beat&1,0,scale[beat],beat&1?46:-46,48,0);
 if(!(tick&31)){play(2,1,scale[beat]>>1,0,88,0);play(3,3,4096,0,90,0);}
 if((tick&15)==8)play(4,4,4096,30,24,0);
 if(!(tick&63))play(5,2,scale[beat]>>2,-55,42,0);
}
BOOT {
 for(int i=0;i<4096;i++){
 int x=i&63,y=i>>6;
 int wave=((x*5+y*29+((x*y)>>3))>>4)&7;
 sea[i]=wave==0?0x94ddce:0x247990+wave*0x020806;
 stone[i]=(y%16==0||((x+(y&16))%32==0))?0x9991a0:0xddd7cf+(wave<<16);
 }
 R[22]=0xffd297;R[23]=2020;
 read_disc(R[28],0x400000,65536);
 while(R[27]){R[0]=NAVY;rect(65,120,190,2,AQUA);present();}
 int active=0,dist=0,tick=0,passed=0,score=0,flash=0,vel=0,old=0;
 alt=89;
 play(7,7,2650,0,27,1);
 for(;;){
 int p=pad(0),press=p&~old;old=p;
 int stick=(signed char)sticks(0);
 if((press&4)&&active!=1){
 active=1;dist=passed=score=cam=vel=flash=0;
 }
 if(active==1){
 int dir=!!(p&2)-!!(p&1);
 vel=(vel*7)/8+dir*5+stick/24;
 cam+=vel/7;if(cam>210)cam=210;if(cam< -210)cam=-210;
 roll=vel;
 dist+=8;
 if(dist>=712+passed*640){
 int dx=cam-lane(passed);passed++;
 if(dx>-80&&dx<80){score++;flash=14;play(6,5,4900,0,98,0);}
 else{flash=-18;play(6,6,3100,0,100,0);}
 if(passed==20)active=2;
 }
 }
 int best=0;
 if(R[3]&1){
 if(card(0)[0]==0x53454132&&card(0)[1]<=20)best=card(0)[1];
 if(score>best&&(!card(0)[0]||card(0)[0]==0x53454132)){card(0)[0]=0x53454132;card(0)[1]=score;best=score;}
 }
 cnt=0;sky(tick);
 for(int i=0;i<10;i++){
 int z=i*192-dist%192;
 quad(P(-1600,0,z),P(1600,0,z),P(1600,0,z+192),P(-1600,0,z+192),0xffffff,sea,1);
 list[cnt-1].v[2].v=list[cnt-1].v[1].v=list[cnt-2].v[2].v=64;
 list[cnt-1].v[1].u=list[cnt-2].v[1].u=list[cnt-2].v[2].u=1024;
 int id=i+dist/192;
 for(int side=-1;side<=1;side+=2){
 int h=80+((id*73+side*21)&127),x=side*(370+((id*47)&63))-80;
 box(x,-h,z,160,h,180,side==1?0xbc805b:0x905554,stone);
 box(x-4,-h-16,z,168,17,180,0x6da458,0);
 if(!((id+(side>0?2:0))&3)){
 box(x+55,-h-138,z+65,44,122,44,WHITE,0);
 box(x+48,-h-149,z+58,58,19,58,RED,0);
 box(x+60,-h-172,z+70,34,24,34,GOLD,0);
 }
 }
 }
 for(int i=passed;i<20&&i<passed+3;i++)gate(lane(i),800+640*i-dist);
 plane();draw(list,cnt);
 rect(8,6,28,22,NAVY);rect(284,6,28,22,NAVY);number(13,score,AQUA);number(289,best,GOLD);
 for(int i=0;i<20;i++)rect(71+i*9,14,7,4,i<passed?WHITE:0x45688a);
 if(passed<20){int pos=160+(lane(passed)-cam)/3;rect(pos-5,218,11,4,GOLD);rect(158,222,4,6,WHITE);}
 if(flash){R[12]=flash<0?0xc060:0x1840;rect(0,237,320,3,flash<0?RED:AQUA);flash+=flash<0?1:-1;}
 R[40]=active;R[41]=score;R[42]=passed;R[43]=best;
 music(tick);tick++;present();
 }
}

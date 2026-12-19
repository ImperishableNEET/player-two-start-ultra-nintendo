#include "ultra.h"
typedef struct {int x,y,z,u,v;} Vertex;
static U texture[4096];
static Vertex points[8],cmd[3];
static void face(int a,int b,int c,int d){
 cmd[0]=points[a];cmd[1]=points[b];cmd[2]=points[c];
 cmd[1].u=64;cmd[2].u=64;cmd[2].v=64;__asm__ volatile("" ::: "memory");IO[28]=(U)cmd;
 cmd[1]=cmd[2];cmd[2]=points[d];cmd[2].v=64;__asm__ volatile("" ::: "memory");IO[28]=(U)cmd;
}
BOOT {
 for(int y=0;y<64;y++)for(int x=0;x<64;x++){
 U c=((x/8^y/8)&1)?0x194c72:0x142547;
 if(x<2||y<2||x>61||y>61)c=0x63faff;
 if((x>=12&&x<18&&y>=18&&y<43)||(x>=18&&x<29&&y>=38&&y<44)||(x>=24&&x<30&&y>=18&&y<43))c=0xffcd70;
 if(x>=35&&x<53&&((y>=18&&y<23)||(y>=28&&y<33)||(y>=39&&y<44)||(x>=48&&y>=23&&y<28)||(x<40&&y>=33&&y<39)))c=0xff557e;
 texture[y*64+x]=c;
 }
 IO[29]=(U)texture;
 int co=10000,si=0;
 for(;;){
 CLEAR(0x101427);
 for(int j=0;j<90;j++)rect(j*97%320,j*j*73%240,1,1,0x69759b);
 int speed=PAD(0)&1?-24:PAD(0)&2?24:6;
 si+=co*speed/512;co-=si*speed/512;
 for(int i=0;i<8;i++){
 int x=i&1?65:-65,y=i&2?65:-65,z=i&4?65:-65;
 int X=(x*co-z*si)/10000,Z=(x*si+z*co)/10000;
 int Y=(y*4-Z*3)/5,D=340+(y*3+Z*4)/5;
 points[i]=(Vertex){160+X*300/D,120+Y*300/D,D,0,0};
 }
 face(0,1,3,2);face(5,4,6,7);face(4,0,2,6);face(1,5,7,3);
 face(4,5,1,0);face(2,3,7,6);
 PRESENT();
 }
}

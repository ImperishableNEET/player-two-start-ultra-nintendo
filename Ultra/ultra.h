typedef unsigned U;
#define IO ((volatile U*)0x1f000000)
#define PAD(n) IO[4+(n)]
#define STICK(n) IO[8+(n)]
#define SAVE ((volatile U*)0x10000000)
static inline U xy(int x,int y){return (x&65535)|((U)y<<16);}
static inline void tri(U a,U b,U c,U color){
 IO[16]=a;IO[17]=b;IO[18]=c;IO[19]=color;
}
static inline void rect(int x,int y,int w,int h,U color){
 IO[20]=xy(x,y);IO[21]=xy(w,h);IO[22]=color;
}
#define PRESENT() (IO[1]=1)
#define TONE(hz) (IO[2]=(hz))
#define CLEAR(rgb) (IO[0]=(rgb))
#define BOOT __attribute__((section(".boot"),noreturn)) void start(void)

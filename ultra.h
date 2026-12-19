typedef unsigned U;
#define BOOT __attribute__((section(".boot"),noreturn)) void start(void)
#define R ((volatile U*)0x1f000000)
#define sync() __asm__ volatile("":::"memory")
#define present() (R[1]=1)
#define pad(i) R[4+i]
#define sticks(i) R[8+i]
#define card(i) ((volatile U*)(0x10000000u+(i)*0x400000u))
#define RGB(r,g,b) (((r)<<16)|((g)<<8)|(b))
static inline U xy(int a,int b){return (a&65535)|((U)b<<16);}
static inline void rect(int x,int y,int w,int h,U rgb){R[16]=xy(x,y);R[17]=xy(w,h);R[18]=rgb;}
typedef struct {int x,y,z,u,v;} V;
typedef struct {V v[3];U rgb,tex,mode;} Tri;
static inline void transform(V *p,int count){
 sync();R[29]=sizeof(V);R[30]=count;R[31]=(U)p;sync();
}
static inline void draw(Tri *p,int count){sync();R[20]=count;R[21]=(U)p;sync();}
static inline void read_disc(U off,U dest,U len){R[24]=off;R[25]=dest;R[26]=len;sync();}
static inline void play(int channel,int sample,U step,int pan,int vol,int loop){
 R[32]=channel;R[33]=0x400000+sample*8192;R[34]=512;R[35]=step;R[36]=xy(vol,pan);R[37]=loop+1;
}

#include "ultra.h"
void *memcpy(void *dest,const void *src,unsigned size){
 unsigned char *d=dest; const unsigned char *s=src;
 if(!(((U)d|(U)s|size)&3)){for(unsigned i=0;i<size;i+=4)*(U*)(d+i)=*(const U*)(s+i);}else while(size--)*d++=*s++;
 return dest;
}

void *memset(void *dest,int c,unsigned n){
 unsigned char *d=dest;while(n--)*d++=c;return dest;
}
static unsigned divide(unsigned a,unsigned b,unsigned *rem){
 unsigned q=0,r=0;
 for(int i=31;i>=0;i--){
  unsigned over=r>>31;r=(r<<1)|((a>>i)&1);
  if(over||r>=b){r-=b;q|=1u<<i;}
 }
 *rem=r;return q;
}
unsigned __udivsi3(unsigned a,unsigned b){unsigned r;return divide(a,b,&r);}
unsigned __umodsi3(unsigned a,unsigned b){unsigned r;divide(a,b,&r);return r;}
static unsigned mag(int a){return a<0?0u-(unsigned)a:(unsigned)a;}
int __sdivsi3(int a,int b){
 unsigned q=__udivsi3(mag(a),mag(b));return (a^b)<0?0u-q:q;
}
int __divsi3(int a,int b){return __sdivsi3(a,b);}
int __modsi3(int a,int b){
 unsigned r=__umodsi3(mag(a),mag(b));return a<0?0u-r:r;
}


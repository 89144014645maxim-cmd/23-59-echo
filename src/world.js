// The three chapters: baked PBR floors, sky and city far below, architecture, lamps, gears, weather.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { F, X, ZB, U, LB, NOISE, LMGLSL, lit, part, stdMat, fsMat, blit, TAU, rnd, clamp, col, damp } from './core.js';
import { minuteHand, hourHand, hub } from './hands.js';
import { props2, decor2 } from './levels.js';
import { props3, decor3 } from './levels2.js';

const BW = 24, BH = 48;
const WHITE = new THREE.Color('#e8e4e0');
export const CH = [
  { amb: '#33406e', gnd: '#141828', ambI: .60, moon: '#9db4ff', moonI: 2.1, rim: '#5d7ad8', gain: [.97, 1.02, 1.1], lift: [0, .004, .014], lamp: '#ffb46a', fog: '#1a2547', mist: .5, dust: '#8c96c4' },
  { amb: '#3a3f5c', gnd: '#5a2412', ambI: .56, moon: '#ffb27a', moonI: 1.5, rim: '#ff8a4a', gain: [1.05, 1, .97], lift: [.012, .004, 0], lamp: '#ffa04a', fog: '#2c1c1c', mist: .3, dust: '#c89068' },
  { amb: '#41447e', gnd: '#24204a', ambI: .52, moon: '#c4ccff', moonI: 1.5, rim: '#a48cff', gain: [1.02, 1, 1.12], lift: [.006, 0, .016], lamp: '#c9a0ff', fog: '#231f50', mist: .2, dust: '#a8a8e0' },
  { amb: '#335f50', gnd: '#1e2c14', ambI: .62, moon: '#c8f0c0', moonI: 1.75, rim: '#7ae0a0', gain: [1.01, 1.04, .97], lift: [.002, .009, .004], lamp: '#ffd07a', fog: '#173428', mist: .34, dust: '#a8c090' },
  { amb: '#2f5f7a', gnd: '#10282c', ambI: .6, moon: '#9fe8ff', moonI: 1.9, rim: '#58d0e8', gain: [.95, 1.03, 1.08], lift: [0, .007, .013], lamp: '#ffc07a', fog: '#12323e', mist: .36, dust: '#7fb4c4' },
  { amb: '#6a4a48', gnd: '#5a3014', ambI: .62, moon: '#ffd9a0', moonI: 1.9, rim: '#ffb060', gain: [1.05, 1.01, .93], lift: [.01, .004, 0], lamp: '#ffb45a', fog: '#4a2c1c', mist: .4, dust: '#d8a464' },
  { amb: '#3a3f8e', gnd: '#1a1448', ambI: .6, moon: '#c8d0ff', moonI: 1.8, rim: '#8a90ff', gain: [1, 1, 1.09], lift: [.003, .002, .015], lamp: '#ffd890', fog: '#1c1c58', mist: .22, dust: '#9a94e0' }];

function clockMask() {
  const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d'), s = 1024 / 17; x.fillStyle = '#000'; x.fillRect(0, 0, 1024, 1024); x.translate(512, 512); x.strokeStyle = x.fillStyle = '#fff';
  for (const [r, w] of [[7.75, .2], [7.5, .05], [6.1, .09], [5.72, .04], [2, .1], [1.75, .04]]) { x.lineWidth = w * s; x.beginPath(); x.arc(0, 0, r * s, 0, TAU); x.stroke(); }
  for (let i = 0; i < 60; i++) { x.save(); x.rotate(i / 60 * TAU); x.fillRect(-(i % 5 ? .02 : .05) * s, -6.02 * s, (i % 5 ? .04 : .1) * s, .24 * s); x.restore(); }
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `700 ${1.02 * s}px Philosopher,Georgia,serif`;
  ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((n, i) => { x.save(); x.rotate(i / 12 * TAU); x.fillText(n, 0, -6.8 * s); x.restore(); });
  for (let i = 0; i < 12; i++) { x.save(); x.rotate((i + .5) / 12 * TAU); x.beginPath(); x.moveTo(0, -5.3 * s); x.lineTo(.12 * s, -4.7 * s); x.lineTo(0, -2.5 * s); x.lineTo(-.12 * s, -4.7 * s); x.fill(); x.restore(); }
  for (let i = 0; i < 6; i++) { x.save(); x.rotate(i / 6 * TAU); x.beginPath(); x.ellipse(0, -1 * s, .22 * s, .7 * s, 0, 0, TAU); x.lineWidth = .06 * s; x.stroke(); x.restore(); }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
}
const BAKE = `varying vec2 v;uniform sampler2D mk,st;uniform float ch;${NOISE}
float clk(vec2 p){vec2 u=p/17.+.5;if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)return 0.;return texture2D(mk,vec2(u.x,1.-u.y)).r;}
float box(vec2 f,vec2 s,float r){vec2 d=min(f,s-f);float e=min(d.x,d.y);return smoothstep(0.,r,e);}
void surf(vec2 p,out float h,out vec3 al,out float ro,out float me,out float w){
 vec3 gr=texture2D(st,p*.16).rgb;float g=dot(gr,vec3(.33));float k=clk(p);me=0.;w=0.;
 if(ch<.5){
  float row=floor(p.y/1.4);vec2 q=vec2(p.x+row*1.13,p.y);float wd=2.2;vec2 id=vec2(floor(q.x/wd),row),f=vec2(mod(q.x,wd),mod(q.y,1.4));f+=(vec2(vn(p*3.),vn(p*3.+7.))-.5)*.07;
  float r=h21(id+3.),b=box(f,vec2(wd,1.4),.13);float n=fbm(p*2.6),n2=fbm(p*9.);
  float cr=smoothstep(.05,.0,vor(p*.9+n*.7))*step(.5,vn(p*.35+3.));
  h=b*.55+(r-.5)*.16+(f.x-1.1)*(h21(id+9.)-.5)*.1+n*.22+n2*.1-cr*.25*b;
  al=mix(vec3(.085,.10,.155),vec3(.20,.215,.27),r*.6+n*.5)*(.55+g*1.1);al=mix(al*.35,al,b);al*=1.-cr*.6;
  float ms=smoothstep(.5,.75,fbm(p*.55+11.))*(1.-b*.62)+smoothstep(.62,.8,fbm(p*.8+20.))*.7*n2*2.;al=mix(al,mix(vec3(.035,.075,.04),vec3(.10,.15,.06),n2),clamp(ms,0.,.9));h+=ms*.08*n2;
  ro=.72-n2*.2+ms*.3;w=smoothstep(.47,.60,fbm(p*.23+vec2(4.,1.))+(.5-h)*.16);
  h=mix(h,.42,w*.93);ro=mix(ro,.045,w);al=mix(al,al*.38,w);
 }else if(ch<1.5){
  float s=3.;vec2 id=floor(p/s),f=mod(p,s);float r=h21(id+1.7),b=box(f,vec2(s),.07);float n=fbm(p*3.),n2=fbm(p*14.);
  float rv=0.;for(int i=0;i<4;i++){vec2 c=vec2(i==0||i==2?.3:s-.3,i<2?.3:s-.3);rv=max(rv,smoothstep(.13,.06,length(f-c)));}
  al=mix(vec3(.13,.10,.085),vec3(.25,.19,.15),r)*(.6+n*.8);me=.72;ro=.42+n2*.4;h=b*.4+rv*.22+n2*.05;
  if(r>.76){float bars=smoothstep(.1,.16,abs(fract(f.x*2.2)-.5))*step(.32,f.x)*step(f.x,s-.32)*step(.32,f.y)*step(f.y,s-.32);bars*=smoothstep(.04,.08,abs(fract(f.y*.75)-.5));h-=bars*.5;al*=1.-bars*.85;w=bars;}
  else if(r<.42){vec2 q=mat2(.707,.707,-.707,.707)*f*3.;vec2 c=fract(q)-.5;float o=step(.5,fract((floor(q.x)+floor(q.y))*.5));c=o>.5?c:c.yx;float d=smoothstep(.12,.05,length(c*vec2(.32,1.4)));h+=d*.12;al*=1.+d*.35;}
  else if(r<.62){float pl=mod(f.y,.6);float pb=smoothstep(0.,.05,min(pl,.6-pl));float gn=fbm(vec2(p.x*.9,p.y*11.+floor(p.y/.6)*7.));al=mix(vec3(.10,.05,.025),vec3(.27,.15,.075),gn)*pb;me=0.;ro=.66;h=b*.4+pb*.16+gn*.1;}
  float rust=smoothstep(.52,.75,fbm(p*.9+30.));al=mix(al,vec3(.20,.085,.03)*(.6+n2),rust*.75*(1.-w));me*=1.-rust*.8;ro=mix(ro,.85,rust);
 }else if(ch>2.5&&ch<3.5){
  float s=1.2;vec2 q=mat2(.7071,.7071,-.7071,.7071)*p;q+=(vec2(vn(p*2.5),vn(p*2.5+7.))-.5)*.06;vec2 id=floor(q/s),f=mod(q,s);float r=h21(id+2.3),b=box(f,vec2(s),.09),n=fbm(p*2.7),n2=fbm(p*10.);
  float cr=smoothstep(.05,.0,vor(p*.8+n*.6))*step(.55,vn(p*.3+6.));
  al=mix(vec3(.15,.062,.036),vec3(.31,.155,.085),r*.65+n*.45);if(r>.84)al=vec3(.30,.27,.19);else if(r<.12)al=vec3(.055,.13,.115);al*=.5+g*1.15;al=mix(al*.3,al,b);al*=1.-cr*.6;h=b*.5+(r-.5)*.14+n*.16+n2*.08-cr*.22*b;ro=.68-n2*.15;
  float ms=smoothstep(.48,.74,fbm(p*.5+5.))*(1.-b*.55)+smoothstep(.64,.8,fbm(p*.8+31.))*.7*n2*2.;al=mix(al,mix(vec3(.028,.075,.026),vec3(.12,.19,.06),n2),clamp(ms,0.,.92));h+=ms*.1*n2;ro+=ms*.25;
  float so=smoothstep(.57,.635,fbm(p*.21+vec2(9.,3.))+(n2-.5)*.07);vec3 sl=mix(vec3(.035,.021,.012),vec3(.105,.062,.034),n2);float gr2=smoothstep(.42,.62,fbm(p*1.4+13.));sl=mix(sl,mix(vec3(.022,.070,.022),vec3(.11,.20,.055),fbm(p*17.)),gr2);al=mix(al,sl,so);h=mix(h,.34+n2*.32+gr2*.12*fbm(p*22.),so);ro=mix(ro,.93,so);
  w=smoothstep(.62,.68,fbm(p*.27+21.))*(1.-so);h=mix(h,.4,w*.9);ro=mix(ro,.05,w);al=mix(al,al*.42,w);
 }else if(ch>3.5&&ch<4.5){
  float s=2.5;vec2 id=floor(p/s),f=mod(p,s);float r=h21(id+4.1),b=box(f,vec2(s),.05),n=fbm(p*2.1),n2=fbm(p*11.);float ck=mod(id.x+id.y,2.);float ve=1.-smoothstep(0.,.07,abs(fbm(p*.75+n*1.3+r*9.)-.5));
  float bk=smoothstep(.05,.0,vor(p*.7+n*.6))*step(.5,vn(p*.28+9.));al=mix(vec3(.022,.055,.068),vec3(.072,.122,.122),ck)*(.6+r*.45+n*.5);al=mix(al,ck>.5?vec3(.026,.07,.08):vec3(.11,.18,.175),ve*.45);al*=1.-bk*.65;al*=.3+.7*b;h=b*.4+n*.12+n2*.03+(r-.5)*.1-bk*.2*b;ro=.34+n2*.22;
  vec2 c=abs(f-s*.5);float dm=smoothstep(s-.40,s-.44+.09,c.x+c.y+.0);al=mix(al,vec3(.50,.36,.13)*(.55+n2*.6),dm*b);me=dm*b*.85;ro=mix(ro,.32,dm);
  float dr=smoothstep(.60,.72,fbm(p*1.1+17.));al=mix(al,mix(vec3(.016,.045,.036),vec3(.06,.10,.062),n2),dr*.85);me*=1.-dr*.7;ro=mix(ro,.8,dr*.7);
  w=smoothstep(.40,.50,fbm(p*.19+vec2(7.,2.))+(.4-h)*.12);h=mix(h,.42,w*.88);ro=mix(ro,.04,w);al=mix(al,al*vec3(.42,.62,.66),w);me*=1.-w*.6;
 }else if(ch>4.5&&ch<5.5){
  float row=floor(p.y/1.7);vec2 q=vec2(p.x+mod(row,2.)*1.3+vn(p*2.)*.06,p.y+vn(p*2.+5.)*.06);vec2 S=vec2(2.6,1.7);vec2 id=vec2(floor(q.x/S.x),row),f=vec2(mod(q.x,S.x),mod(q.y,1.7));float r=h21(id+6.4),b=box(f,S,.1),n=fbm(p*2.4),n2=fbm(p*11.);
  float cr=smoothstep(.05,.0,vor(p*.75+n*.7))*step(.5,vn(p*.33+2.));al=mix(vec3(.17,.092,.046),vec3(.34,.205,.108),r*.6+n*.5)*(.55+g*1.05);al=mix(al*.3,al,b);al*=1.-cr*.6;h=b*.5+(r-.5)*.15+n*.16+n2*.08-cr*.24*b;ro=.8-n2*.12;
  vec2 c=f/S-.5;if(r>.62){float a=max(abs(c.x),abs(c.y));float bd=smoothstep(.02,.0,abs(a-.36))+smoothstep(.015,.0,abs(a-.31));float gl=step(.60,h21(floor(f*4.5)+id*7.))*step(a,.26)*smoothstep(.12,.2,min(fract(f.x*4.5),fract(f.y*4.5)))*smoothstep(.88,.7,max(fract(f.x*4.5),fract(f.y*4.5)));h-=(bd*.16+gl*.14)*b;al*=1.-(bd*.45+gl*.5)*b;vec3 tl=r>.88?vec3(.03,.19,.20):vec3(.28,.075,.035);al=mix(al,tl*(.5+n2),gl*b*.55);}
  float sd=smoothstep(.44,.62,fbm(p*.24+vec2(3.,8.))+(n2-.5)*.06+(1.-b)*.10);float rp=sin(p.x*3.1+p.y*7.6+fbm(p*.8)*9.)*.5+.5;vec3 sl=mix(vec3(.27,.155,.070),vec3(.50,.325,.170),.35+n2*.4+rp*.25);al=mix(al,sl,sd*.95);h=mix(h,.40+rp*.17+n2*.05,sd);ro=mix(ro,.95,sd);
 }else if(ch>5.5){
  vec2 q=mat2(.7071,.7071,-.7071,.7071)*p;float s=2.2;vec2 id=floor(q/s),f=mod(q,s);float r=h21(id+2.9),b=box(f,vec2(s),.035),n=fbm(p*1.7),n2=fbm(p*10.);float ve=1.-smoothstep(0.,.06,abs(fbm(p*.6+n*1.5+r*7.)-.5));
  al=mix(vec3(.022,.026,.098),vec3(.060,.068,.205),r*.7+n*.5);al=mix(al,vec3(.17,.18,.40),ve*.42);if(mod(id.x+id.y,5.)<.5)al=mix(vec3(.12,.055,.17),vec3(.20,.10,.27),n)*(1.-ve*.2);al*=.35+.65*b;h=b*.4+n2*.02+n*.05;ro=.17+n2*.14;w=.42*b;
  float gd=0.;{vec2 cg=floor(p/2.9);for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){vec2 a=cg+vec2(float(i),float(j));vec2 s0=(a+.5+(h22(a)-.5)*.75)*2.9;float sr=.06+.09*h21(a+3.);vec2 dq=abs(p-s0);float st=smoothstep(.02,-.02,dq.x*dq.y*9.+max(dq.x,dq.y)-sr*1.7);gd=max(gd,st);for(int k=0;k<2;k++){vec2 a2=a+(k==0?vec2(1.,0.):vec2(0.,1.));if(h21(a+a2*1.7)<.42)continue;vec2 s1=(a2+.5+(h22(a2)-.5)*.75)*2.9;vec2 e1=s1-s0,pp=p-s0;float t1=clamp(dot(pp,e1)/dot(e1,e1),0.,1.);float d1=length(pp-e1*t1);gd=max(gd,smoothstep(.026,.012,d1)*step(.16,t1*length(e1))*step(.16,(1.-t1)*length(e1)));}}}
  al=mix(al,vec3(.72,.52,.20)*(.6+n2*.6),gd);me=gd*.95;ro=mix(ro,.26,gd);h+=gd*.05;w*=1.-gd;float gr2=smoothstep(.56,.74,fbm(p*.8+12.))*.6;al=mix(al,al*.55+vec3(.02,.02,.035),gr2);ro=mix(ro,.55,gr2);w*=1.-gr2;
 }else{
  float row=floor(p.y/.86);vec2 q=vec2(p.x+mod(row,2.)*.65,p.y);vec2 id=vec2(floor(q.x/1.3),row),f=vec2(mod(q.x,1.3)-.65,mod(q.y,.86));
  float e=.86-.34*(1.-sqrt(max(0.,1.-f.x*f.x/.4225)))*1.-f.y;float r=h21(id+5.),n=fbm(p*3.),n2=fbm(p*12.);float b=smoothstep(0.,.09,e)*smoothstep(0.,.05,.65-abs(f.x));
  h=b*.35+f.y*.42+(r-.5)*.1+n2*.07;al=mix(vec3(.050,.056,.110),vec3(.105,.112,.200),r*.7+n*.4)*(.6+g);al*=.3+.7*b;ro=.42+n2*.3;
  float sn=smoothstep(.62,.8,fbm(p*.42+7.)+(.35-f.y*.3-b*.1)*.35);sn*=.6+.4*n;al=mix(al,vec3(.20,.25,.37),sn*.8);h+=sn*.3*(.6+n2);ro=mix(ro,.8,sn);
  w=smoothstep(.60,.68,fbm(p*.3+15.))*(1.-sn);h=mix(h,.5,w*.8);ro=mix(ro,.08,w);al=mix(al,vec3(.10,.15,.27),w*.7);
 }
 vec3 br=ch<.5?vec3(.62,.40,.15):ch<1.5?vec3(.80,.46,.18):ch<2.5?vec3(.62,.60,.85):ch<3.5?vec3(.58,.56,.24):ch<4.5?vec3(.70,.54,.26):ch<5.5?vec3(.78,.56,.22):vec3(.86,.68,.34);float wr=fbm(p*5.);k*=smoothstep(.22,.5,wr+.08)*.85;al=mix(al,br*(.5+wr*.7),k);me=mix(me,1.,k);ro=mix(ro,.26+wr*.22,k);h=mix(h,.62+wr*.05,k);if(ch>.5&&ch<1.5)w*=1.-k;
}
void main(){vec2 p=(v-.5)*vec2(${BW}.,${BH}.);float h,ro,me,w;vec3 al;surf(p,h,al,ro,me,w);
#ifdef NRM
 float e=.024,h1,h2,a,b,c;vec3 q;surf(p+vec2(e,0.),h1,q,a,b,c);surf(p+vec2(0.,e),h2,q,a,b,c);vec2 n=vec2(h1-h,h2-h)/e*.30;n/=max(1.,length(n)*.75);gl_FragColor=vec4(n*.5+.5,me,w);
#else
 float oc=0.,ha,b1,b2,b3;vec3 qq;for(int i=0;i<6;i++){float a=float(i)*2.4+.4;float R=.07+.05*float(i);surf(p+vec2(cos(a),sin(a))*R,ha,qq,b1,b2,b3);oc+=clamp((ha-h)*(1.7-float(i)*.15),0.,1.);}
 al*=mix(1.,.34,clamp(oc/3.2,0.,1.));gl_FragColor=vec4(sqrt(al),ro);
#endif
}`;

const SKY = `varying vec3 d;uniform float ch,uT,menu,dawn,mt,mh;uniform vec3 uFlash,cam;uniform sampler2D mk;${NOISE}
/* the sleeping town under the great dial: two rows of roofs, a few windows still awake */
vec4 town(float az,float h){vec4 o=vec4(0.);for(int i=0;i<2;i++){float k=float(i),x=az*(k<.5?30.:18.)+k*37.3,id=floor(x),f=fract(x),a=h11(id*3.7+k*9.1),b=h11(id*7.3+2.+k),w=.5-abs(f-.5);float top=(k<.5?.008:-.020)+a*.022;top+=b>.80?w*.105*step(.16,w):b>.34?w*.046:step(.36,w)*.011*step(b,.2);float m=smoothstep(.0010,-.0010,h-top)*smoothstep(.0,.03,w);
  vec3 q=k<.5?vec3(.060,.050,.150):vec3(.026,.020,.075);vec2 g=vec2(f*6.,h*(k<.5?250.:170.)),gi=floor(g),gf=fract(g)-.5;float lit=step(.80,h11(gi.x*5.1+gi.y*11.7+id*3.3+k))*step(.12,w)*step(h,top-.007)*step(max(abs(gf.x)*1.35,abs(gf.y)),.30);q+=vec3(1.5,.72,.22)*lit*(k<.5?.55:1.05)*(.75+.25*sin(uT*1.3+id*9.));
  q=mix(q,vec3(.13,.095,.24),smoothstep(.02,-.10,h)*.85);o=mix(o,vec4(q,1.),m);}return o;}
vec3 moon(vec3 r,vec3 md,float sz,vec3 c){float a=dot(r,md);vec3 u=normalize(cross(vec3(0.,1.,0.),md)),w=cross(md,u);vec2 q=vec2(dot(r,u),dot(r,w))/sz;float l=length(q);vec3 o=c*(.55*exp(-l*.9)+.12*exp(-l*.25));if(a>0.&&l<1.){float cr=fbm(q*3.+2.)*.55+fbm(q*7.)*.25;float lim=sqrt(1.-l*l);vec3 m=c*(1.9+.9*lim)*(1.05-cr*.75);
  if(menu>.5){vec2 f=vec2(-q.x,q.y);float k=texture2D(mk,f*.5*.93+.5).r;m=mix(m,m*vec3(.36,.22,.20),k*.95);m*=mix(vec3(1.),vec3(1.10,1.0,.84),.8);float an=0.;for(int i=0;i<2;i++){float t=i==0?-.1047*(1.-mt):-.0087;vec2 dr=vec2(sin(t),cos(t));float al=dot(f,dr),sd=abs(f.x*dr.y-f.y*dr.x);float L=i==0?.70:.46,W=i==0?.018:.03;an=max(an,smoothstep(W+.008,W,sd*(1.+smoothstep(L*.6,L,al)*1.5))*step(-.1,al)*step(al,L));}an=max(an,smoothstep(.06,.05,l));m=mix(m,vec3(.045,.018,.050),an*.95);}
  o=mix(o,m,smoothstep(1.,.975,l));}return a>0.?o:vec3(0.);}
void main(){vec3 r=normalize(d),c;
 if(r.y<-.02){float t=(cam.y+70.)/-r.y;vec2 p=cam.xz+r.xz*t;
  if(ch<.5){vec2 g=p*.11;vec2 id=floor(g),f=fract(g);float rd=smoothstep(.12,.0,min(f.x,f.y));vec2 w=fract(p*.9)-.5;float lit=step(.93,h21(floor(p*.9)))*smoothstep(.5,.1,max(abs(w.x),abs(w.y)))*step(.12,min(f.x,f.y));c=vec3(.007,.010,.022)*(.6+h21(id));c+=vec3(1.1,.55,.18)*(lit*1.1+rd*.05*step(.5,vn(p*.05)));float fg=fbm(p*.035+uT*.012);c=mix(c,vec3(.030,.043,.09)*(.6+fg),smoothstep(.25,.75,fg)*.85);}
  else if(ch<1.5){float n=fbm(p*.05+vec2(uT*.02,0.));float v=vor(p*.09+n);c=vec3(.03,.011,.005)+vec3(1.9,.42,.06)*smoothstep(.16,.0,v)*(.35+n)*.8+vec3(.32,.07,.012)*n*n;}
  else{vec2 q=p*.022+uT*.006;float n=fbm(q+fbm(q*1.7)*.8);float n2=fbm(q+vec2(.12,-.16)+fbm(q*1.7)*.8);c=mix(vec3(.018,.018,.055),vec3(.17,.18,.36),smoothstep(.25,.75,n))+vec3(.45,.48,.8)*max(0.,n-n2)*1.1;}
  c=mix(ch<.5?vec3(.03,.045,.1):ch<1.5?vec3(.10,.035,.012):vec3(.10,.10,.24),c,smoothstep(.02,.45,-r.y));
 }else{float h=r.y;c=ch>.5&&ch<1.5?mix(vec3(.12,.04,.015),vec3(.015,.006,.004),smoothstep(0.,.5,h)):mix(ch<.5?vec3(.035,.055,.12):vec3(.12,.11,.27),vec3(.006,.008,.03),smoothstep(-.05,.65,h));
  if(ch>1.5||menu>.5){vec2 s=r.xz/(r.y+.35)*42.;vec2 id=floor(s);float hs=h21(id);vec2 o=fract(s)-.5-(h22(id)-.5)*.6;c+=vec3(.8,.85,1.)*step(.86,hs)*smoothstep(.09,.0,length(o))*(.55+.45*sin(uT*2.+hs*90.))*smoothstep(0.,.25,h)*1.3;
   vec2 q=r.xz/(h+.22)*1.1+uT*.01;float n=fbm(q+fbm(q*2.)*.6);c=mix(c,vec3(.10,.10,.24),smoothstep(.5,.85,n)*.6);}
  if(!(ch>.5&&ch<1.5)){vec3 md=menu>.5?normalize(vec3(.02,mh,-1.)):normalize(vec3(.5,.35,-1.));c+=moon(r,md,menu>.5?.088:.09,ch<.5&&menu<.5?vec3(.5,.6,.85):menu>.5?vec3(.50,.46,.52):vec3(.95,.93,.98));}}
 if(menu>.5&&ch>1.5&&dawn<.999){/* deep night above, a rosy haze over the roofs */ float h=r.y;c*=mix(vec3(1.),mix(vec3(.80,.72,.86),vec3(.52,.50,.72),smoothstep(.05,.5,h)),step(-.02,h)*(1.-dawn)*smoothstep(.088,.10,acos(clamp(dot(r,normalize(vec3(.02,mh,-1.))),-1.,1.))));c+=vec3(.20,.085,.13)*exp(-abs(h-.01)*13.)*(1.-dawn);if(r.z<0.&&h<.10){vec4 t=town(r.x/-r.z,h);c=mix(c,mix(t.rgb,t.rgb*vec3(1.6,1.,.9)+vec3(.09,.035,.03),dawn),t.a);}}
 if(ch>4.5&&menu<.5){float h=r.y;if(ch<5.5){if(h<-.02){float t=(cam.y+60.)/-h;vec2 p=cam.xz+r.xz*t;float n=fbm(p*.02);float rp=sin(p.x*.10+p.y*.34+n*14.);c=mix(vec3(.07,.032,.022),vec3(.42,.215,.10),clamp(n*.7+rp*.22,0.,1.));c=mix(vec3(.36,.16,.085),c,smoothstep(.02,.4,-h));}else{c=mix(vec3(.40,.17,.09),vec3(.035,.02,.075),smoothstep(-.02,.5,h));vec2 s=r.xz/(h+.35)*42.;vec2 id=floor(s);c+=vec3(1.,.85,.65)*step(.9,h21(id))*smoothstep(.08,.0,length(fract(s)-.5))*smoothstep(.1,.4,h);}}
  else{vec2 q=r.xz/(abs(h)+.35)*1.5;float n=fbm(q*1.2+fbm(q*2.1+uT*.006)*.9+uT*.004),n2=fbm(q*2.3+vec2(4.,9.));c=mix(vec3(.008,.008,.035),vec3(.13,.07,.30),smoothstep(.35,.8,n))+vec3(.02,.17,.24)*smoothstep(.52,.85,n2)+vec3(.42,.16,.28)*smoothstep(.62,.9,n)*.7;for(int i=0;i<2;i++){vec2 s=q*(16.+float(i)*13.);vec2 id=floor(s);float hs=h21(id+float(i)*5.);c+=mix(vec3(.7,.85,1.),vec3(1.,.8,.6),h21(id+9.))*step(.80,hs)*smoothstep(.13,.0,length(fract(s)-.5-(h22(id)-.5)*.6))*(.55+.45*sin(uT*2.+hs*90.))*1.4;}}}
 else if(ch>2.5&&menu<.5){float gl=ch<3.5?0.:.5+.5*sin(r.x*9.+uT*.4+sin(r.z*7.));c=ch<3.5?c*vec3(.45,1.15,.75)+vec3(.004,.016,.010):c*vec3(.22,.95,1.1)+vec3(.004,.045,.06)*(.6+gl*.8);}
 if(dawn>.001){float h=r.y;vec3 a=mix(vec3(.80,.27,.085),vec3(.44,.155,.20),smoothstep(-.02,.16,h));a=mix(a,vec3(.15,.145,.36),smoothstep(.10,.42,h));a=mix(a,vec3(.05,.09,.28),smoothstep(.35,.9,h));
  vec2 q=r.xz/(abs(h)+.16)*.9+uT*.008;float n=fbm(q+fbm(q*2.)*.6);a+=vec3(.62,.24,.15)*smoothstep(.45,.8,n)*exp(-abs(h)*3.2)*.55;float s=dot(r,normalize(vec3(.02,mh,-1.)));a+=vec3(.95,.42,.12)*pow(max(s,0.),30.)*.6;
  float an=atan(r.x-.02,r.y-mh);a+=vec3(.55,.26,.09)*pow(max(s,0.),7.)*(.35+.65*smoothstep(.35,.8,vn(vec2(an*5.+uT*.05,uT*.12))))*.35;
  if(h<-.02)a=mix(vec3(.52,.21,.12),vec3(.17,.10,.20),smoothstep(.02,.4,-h))*(.55+.75*fbm(r.xz/(-h+.12)*1.4+uT*.02));float disc=menu>.5?smoothstep(.0885,.0865,acos(clamp(s,-1.,1.))):0.;c=mix(c,mix(a,c*vec3(1.45,.92,.42)+vec3(.12,.04,.0),disc),dawn);}
 c+=uFlash*.06;gl_FragColor=vec4(c,1.);}`;

function gearGeo(R, n, th, o = {}) {
  const s = new THREE.Shape(), k = TAU / n, a = R * .86; for (let i = 0; i < n; i++) { const q = i * k; [[a, 0], [a, .22], [R, .32], [R, .68], [a, .78]].forEach(([r, u], j) => { const g = q + u * k; s[i + j ? 'lineTo' : 'moveTo'](Math.cos(g) * r, Math.sin(g) * r); }); } s.closePath();
  const holes = o.sp ?? 5; for (let i = 0; i < holes; i++) { const h = new THREE.Path(), q0 = i / holes * TAU, w = TAU / holes * .36, r0 = R * .28, r1 = R * .68; h.absarc(0, 0, r1, q0 - w, q0 + w, false); h.absarc(0, 0, r0, q0 + w * .8, q0 - w * .8, true); h.closePath(); s.holes.push(h); }
  const c = new THREE.Path(); c.absarc(0, 0, R * .1, 0, TAU, true); s.holes.push(c);
  const g = new THREE.ExtrudeGeometry(s, { depth: th, bevelEnabled: !o.lo, bevelSize: R * .025, bevelThickness: R * .025, bevelSegments: 2, curveSegments: o.lo ? 2 : 8 }); g.translate(0, 0, -th / 2); g.rotateX(-Math.PI / 2); return g;
}
export const gear = (R, n, th, c, o = {}) => part(gearGeo(R, n, th, o), { c, ro: .38, me: .95, ...o });

const box = (w, h, d, o) => part(new THREE.BoxGeometry(w, h, d), o), cyl = (a, b, h, n, o) => part(new THREE.CylinderGeometry(a, b, h, n), o);
function rough(g, k = .06) { const P = g.attributes.position, m = new Map(); for (let i = 0; i < P.count; i++) { const q = [P.getX(i), P.getY(i), P.getZ(i)].map(v => v.toFixed(2)).join(); let o = m.get(q); if (!o) m.set(q, o = [rnd(-k, k), rnd(-k, k), rnd(-k, k)]); P.setXYZ(i, P.getX(i) + o[0], P.getY(i) + o[1], P.getZ(i) + o[2]); } g.computeVertexNormals(); return g; }
const lathe = (pts, n, o) => part(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), n), o);

function props(ch, TOP) {
  const G = [], z0 = ZB(TOP) - 1.5, z1 = ZB(F.B) + .35, L = z1 - z0, pick = a => a[Math.random() * a.length | 0];
  if (ch === 0) {
    const st = ['#4d5672', '#454e69', '#565f7d', '#3f4761'];
    for (const s of [-1, 1]) for (let z = z0; z < z1; z += 1.5) { G.push(part(rough(new THREE.BoxGeometry(.9, .75, 1.44, 2, 1, 2), .035), { c: pick(st), ro: .8, p: [s * 9.75, .3, z + .75], ao: .5 })); if (Math.random() < .8) G.push(part(rough(new THREE.BoxGeometry(1.1, .22, 1.46, 2, 1, 2), .025), { c: pick(st), ro: .7, p: [s * 9.75, .78, z + .75] })); }
    for (let x = -10; x < 10; x += 1.6) G.push(part(rough(new THREE.BoxGeometry(1.55, .8, 1, 2, 1, 2), .04), { c: pick(st), ro: .8, p: [x + .8, .3, z0 - .3], ao: .5 }));
    for (const x of [-9.6, -3.4, 3.4, 9.6]) { G.push(lathe([[.75, 0], [.75, .3], [.55, .45], [.48, .6], [.42, 4.2], [.55, 4.35], [.7, 4.6], [.7, 5]], 12, { c: '#5a6384', ro: .75, p: [x, .3, z0 - .4], ao: .4 })); }
    for (let x = -9.6; x < 9; x += .55) G.push(cyl(.035, .035, 1.2, 5, { c: '#20242f', me: .8, ro: .5, p: [x, 1.3, z0 - .3] }));
    G.push(box(19.2, .08, .08, { c: '#20242f', me: .8, ro: .5, p: [0, 1.95, z0 - .3] }));
    for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1; G.push(part(rough(new THREE.IcosahedronGeometry(rnd(.12, .34), 0), .05), { c: pick(st), ro: .85, p: [s * rnd(8.6, 9.2), .08, rnd(z0, z1)] })); }
    for (let i = 0; i < 40; i++) { const s = i % 2 ? 1 : -1, z = rnd(z0, z1), x = s * rnd(9.1, 9.9); for (let k = 0; k < 4; k++) G.push(part(new THREE.SphereGeometry(rnd(.08, .2), 6, 5), { c: '#26402a', c2: '#4f7a3c', ro: .95, s: [1, .7, 1], p: [x + rnd(-.25, .25), rnd(.65, .95), z + rnd(-.3, .3)] })); }
  } else if (ch === 1) {
    for (const s of [-1, 1]) {
      G.push(box(.5, .5, L, { c: '#3b2a22', me: .8, ro: .5, p: [s * 9.7, .1, (z0 + z1) / 2] })); G.push(part(new THREE.CylinderGeometry(.2, .2, L, 12), { c: '#b8713a', me: 1, ro: .3, r: [Math.PI / 2, 0, 0], p: [s * 9.6, .75, (z0 + z1) / 2] }));
      G.push(part(new THREE.CylinderGeometry(.12, .12, L, 10), { c: '#8a8f9c', me: 1, ro: .35, r: [Math.PI / 2, 0, 0], p: [s * 10, 1.1, (z0 + z1) / 2] }));
      for (let z = z0; z < z1; z += 2.4) { G.push(part(new THREE.TorusGeometry(.24, .07, 8, 14), { c: '#e0a050', me: 1, ro: .3, p: [s * 9.6, .75, z] })); G.push(box(.3, 1.2, .3, { c: '#33241d', me: .7, ro: .5, p: [s * 9.9, .5, z] })); }
    }
    for (let x = -9; x <= 9; x += 3) { G.push(cyl(.55, .6, 3.4, 14, { c: '#7a4626', me: .9, ro: .4, p: [x, 1.5, z0 - .9] })); for (const y of [.4, 1.6, 2.9]) G.push(part(new THREE.TorusGeometry(.6, .06, 6, 18), { c: '#d89a4c', me: 1, ro: .3, r: [Math.PI / 2, 0, 0], p: [x, y, z0 - .9] })); G.push(part(new THREE.SphereGeometry(.56, 14, 8, 0, TAU, 0, Math.PI / 2), { c: '#b8713a', me: 1, ro: .3, p: [x, 3.2, z0 - .9] })); }
    G.push(box(20, .5, .5, { c: '#3b2a22', me: .8, ro: .5, p: [0, .1, z0] }));
  } else if (ch > 4) G.push(...props3(ch, TOP, rough)); else if (ch > 2) G.push(...props2(ch, TOP, rough)); else {
    for (const s of [-1, 1]) for (let z = z0; z < z1; z += 1.1) { G.push(part(new THREE.ConeGeometry(.13, .9, 6), { c: '#4a4480', c2: '#b8b4f0', me: .5, ro: .35, p: [s * 9.7, .75, z + .5] })); G.push(part(rough(new THREE.BoxGeometry(.7, .4, 1.08, 2, 1, 2), .02), { c: '#352f66', ro: .6, p: [s * 9.7, .15, z + .5] })); G.push(part(new THREE.SphereGeometry(rnd(.25, .42), 8, 6), { c: '#b9c4ee', ro: .85, s: [1.1, .45, 1.4], p: [s * 9.7 + rnd(-.12, .12), .38, z + .5] })); }
    for (let x = -9; x <= 9; x += 1.1) { G.push(part(rough(new THREE.BoxGeometry(1.08, .4, .7, 2, 1, 2), .02), { c: '#352f66', ro: .6, p: [x, .15, z0] })); G.push(part(new THREE.SphereGeometry(rnd(.28, .45), 8, 6), { c: '#b9c4ee', ro: .85, s: [1.4, .5, 1.1], p: [x, .38, z0 + rnd(-.1, .1)] })); G.push(part(new THREE.ConeGeometry(.13, .9, 6), { c: '#4a4480', c2: '#b8b4f0', me: .5, ro: .35, p: [x, .75, z0] })); }
    for (const x of [-9.7, 9.7]) { G.push(lathe([[.9, 0], [.9, .5], [.7, .6], [.62, 2.2], [.95, 2.4], [0, 4.6]], 8, { c: '#3a3470', c2: '#7f78c8', ro: .55, p: [x, 0, z0 - .2] })); G.push(part(new THREE.SphereGeometry(.16, 10, 8), { c: '#ffd890', me: 1, ro: .2, p: [x, 4.65, z0 - .2] })); }
  }
  // bottom ledge, low enough not to hide the arena
  const cc = [['#3b4360', .8, 0], ['#3b2a22', .5, .8], ['#352f66', .6, 0], ['#7a4028', .8, 0], ['#24505a', .5, 0], ['#8a5c34', .85, 0], ['#1a2058', .45, .1]][ch]; for (let x = -10; x < 10; x += 1.6) G.push(part(rough(new THREE.BoxGeometry(1.56, .5, .8, 2, 1, 2), ch === 1 ? 0 : .04), { c: cc[0], ro: cc[1], me: cc[2], p: [x + .8, 0, z1 + .2] }));
  return mergeGeometries(G);
}
function lampGeo(ch) { const k = ['#2a2d3a', '#6b4122', '#3a3470', '#1c3a34', '#24505a', '#7a5030', '#2a2f78'][ch], b = ['#8a6a3a', '#d89a4c', '#b0a8f0', '#c89a4a', '#c89a4a', '#ffc858', '#ffdf8a'][ch]; return mergeGeometries([lathe([[.34, 0], [.34, .12], [.16, .22], [.08, .5], [.07, 2.1], [.16, 2.2], [.05, 2.3]], 10, { c: k, me: .8, ro: .45 }), cyl(.3, .2, .08, 6, { c: b, me: 1, ro: .3, p: [0, 2.36, 0] }), lathe([[.4, 0], [.33, .08], [.06, .34], [.05, .46], [0, .5]], 6, { c: b, me: 1, ro: .3, p: [0, 2.98, 0] }), ...[0, 1, 2, 3, 4, 5].map(i => cyl(.02, .02, .6, 4, { c: k, me: .8, ro: .4, p: [Math.cos(i / 6 * TAU) * .27, 2.68, Math.sin(i / 6 * TAU) * .27] }))]); }

/* things lying about in the arena: low, dull and unlit by the threat pass, so they add depth without looking like enemies */
function decor(ch, TOP) {
  const G = [], L = [], vents = [], z0 = ZB(TOP) + .6, z1 = ZB(F.B) - .8, used = []; let sd = 7 + ch * 31; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647, rr = (a, b) => a + (b - a) * R();
  const spot = (d, r0 = 3.2) => { for (let i = 0; i < 40; i++) { const x = rr(-8.5, 8.5), z = rr(z0, z1); if (Math.hypot(x, z) > r0 && used.every(q => Math.hypot(q[0] - x, q[1] - z) > d + q[2])) { used.push([x, z, d]); return [x, z]; } } return null; };
  const put = (n, d, f, r0) => { for (let i = 0; i < n; i++) { const p = spot(d, r0); if (p) f(p[0], p[1], i); } }, light = (x, z, r, c, i, y = .5) => L.push({ x, z, r, c, i, y, p: R() * 9 });
  const candle = (x, z, h, r, y0 = 0) => { G.push(lathe([[r * 1.7, 0], [r * 1.5, .03], [r, .05], [r, h * .96], [r * .8, h], [0, h * .97]], 9, { c: '#cdbb98', c2: '#f1e3c4', ro: .5, e: .05, p: [x, y0, z] })); G.push(part(new THREE.SphereGeometry(.065, 7, 7), { c: '#ffc45a', c2: '#fff2c0', e: 9, s: [.8, 2.1, .8], p: [x, y0 + h + .1, z], rig: [7, .13, x * 3, y0 + h] })); };
  if (ch === 0) {
    put(5, 1.3, (x, z) => { const n = 3 + (R() * 3 | 0); for (let i = 0; i < n; i++) { const a = i / n * TAU + R(); candle(x + Math.cos(a) * rr(.12, .34), z + Math.sin(a) * rr(.1, .3), rr(.2, .55), rr(.07, .11)); } light(x, z, 3.4, '#ff9a3c', 1.05, .45); }, 4.4);
    put(16, .5, (x, z) => { const n = 9 + (R() * 8 | 0); for (let i = 0; i < n; i++) { const a = R() * TAU, r = R() * .34, h = rr(.16, .42); G.push(part(new THREE.ConeGeometry(.022, h, 3), { c: '#16261a', c2: R() < .3 ? '#7d8f4a' : '#4c7a48', ro: .8, r: [rr(-.45, .45), a, rr(-.45, .45)], p: [x + Math.cos(a) * r, h * .42, z + Math.sin(a) * r], rig: [3, .02, x + i * .3, 0] })); } });
    put(11, .7, (x, z) => { const n = 2 + (R() * 4 | 0); for (let i = 0; i < n; i++) { const s = rr(.1, .3); G.push(part(rough(new THREE.BoxGeometry(s * 1.7, s, s * 1.2, 2, 2, 2), s * .16), { c: ['#66708f', '#7680a0', '#565f7e'][i % 3], ro: .85, ao: .4, r: [rr(-.3, .3), R() * 6, rr(-.3, .3)], p: [x + rr(-.45, .45), s * .36, z + rr(-.4, .4)] })); } });
    put(22, .2, (x, z) => G.push(part(new THREE.CircleGeometry(.1, 5), { c: ['#6b4a20', '#7a3a1c', '#4a5a2a'][R() * 3 | 0], ro: .7, r: [-1.4 + rr(-.3, .3), 0, R() * 6], s: [1, 1.7, 1], p: [x, .035, z] })));
    put(3, 1.1, (x, z) => { const r = .62; G.push(part(new THREE.TorusGeometry(r, .06, 7, 26), { c: '#3a3f4c', me: .9, ro: .42, r: [Math.PI / 2, 0, 0], p: [x, .03, z] })); G.push(part(new THREE.CircleGeometry(r, 26), { c: '#030408', ro: .3, r: [-Math.PI / 2, 0, 0], p: [x, .012, z] })); for (let i = -3; i <= 3; i++) G.push(box(.05, .045, 2 * Math.sqrt(Math.max(.02, r * r - (i * .17) ** 2)), { c: '#3a3f4c', me: .9, ro: .42, p: [x + i * .17, .035, z] })); }, 5);
    put(3, 1.2, (x, z) => { const a = R() * 6; G.push(part(rough(new THREE.CylinderGeometry(.36, .4, 1.15, 12, 3), .035), { c: '#6d7899', ro: .8, ao: .3, r: [Math.PI / 2, 0, a], p: [x, .26, z] })); G.push(part(rough(new THREE.CylinderGeometry(.52, .52, .2, 12), .03), { c: '#7a86a8', ro: .8, r: [Math.PI / 2 - .12, 0, a], p: [x + Math.sin(a) * -.75, .36, z + Math.cos(a) * .75] })); }, 6.4);
  } else if (ch === 1) {
    put(5, 1.4, (x, z, i) => { const r = rr(.55, .85); G.push(part(new THREE.CircleGeometry(r + .1, 28), { c: '#0c0705', ro: .4, r: [-Math.PI / 2, 0, 0], p: [x, .014, z] })); G.push(part(new THREE.TorusGeometry(r + .1, .07, 8, 30), { c: '#a86c34', me: 1, ro: .32, r: [Math.PI / 2, 0, 0], p: [x, .03, z] })); for (let k = 0; k < 8; k++) G.push(part(new THREE.SphereGeometry(.045, 6, 5), { c: '#e0b070', me: 1, ro: .3, p: [x + Math.cos(k / 8 * TAU) * (r + .1), .09, z + Math.sin(k / 8 * TAU) * (r + .1)] })); L.gears = L.gears || []; L.gears.push([x, z, r, i % 2 ? 1 : -1]); light(x, z, 1.9, '#ff7a2a', .5, 0); }, 4.6);
    for (const [zz, y] of [[rr(.24, .30), .1], [rr(.72, .78), .13]]) { const z = mixN(z0, z1, zz), r = y; for (const s of [-1, 1]) { const w = rr(2.6, 3.6); G.push(part(new THREE.CylinderGeometry(r, r, w, 10), { c: '#8a5228', me: 1, ro: .34, r: [0, 0, Math.PI / 2], p: [s * (9.3 - w / 2), r * .8, z] })); G.push(part(new THREE.SphereGeometry(r * 1.25, 10, 8), { c: '#c08a4a', me: 1, ro: .3, p: [s * (9.3 - w), r * .8, z] })); G.push(part(new THREE.CylinderGeometry(r, r, 2.2, 10), { c: '#8a5228', me: 1, ro: .34, r: [Math.PI / 2, 0, 0], p: [s * (9.3 - w), r * .8, z + 1.1] })); for (let k = 0; k < 3; k++) G.push(part(new THREE.TorusGeometry(r * 1.2, .035, 6, 12), { c: '#d8a050', me: 1, ro: .28, r: [0, Math.PI / 2, 0], p: [s * (9 - k * w * .33), r * .8, z] })); used.push([s * (9.3 - w), z + 1, 1.3]); vents.push([s * (9.3 - w), z + 2.3]); G.push(part(new THREE.TorusGeometry(.2, .035, 6, 16), { c: '#a02a1c', me: .5, ro: .4, r: [Math.PI / 2, 0, 0], p: [s * (9.3 - w), r * 2 + .16, z] })); for (const q of [0, 1.05, 2.1]) G.push(box(.38, .03, .03, { c: '#a02a1c', me: .5, ro: .4, r: [0, q, 0], p: [s * (9.3 - w), r * 2 + .16, z] })); G.push(cyl(.03, .03, .2, 6, { c: '#5a3a24', me: 1, ro: .4, p: [s * (9.3 - w), r * 2 + .06, z] })); } }
    put(16, .4, (x, z) => { const r = rr(.12, .3); G.push(gear(r, 8 + (R() * 3 | 0), .05, ['#8a5a2a', '#b07c3c', '#5a4a44'][R() * 3 | 0], { sp: 3, lo: 1, r: [rr(-.12, .12), R() * 6, rr(-.12, .12)], p: [x, .05, z] })); });
    put(12, .5, (x, z) => { for (let i = 0; i < 4; i++) G.push(cyl(.045, .045, .09, 6, { c: '#9a9486', me: 1, ro: .35, r: [Math.PI / 2 * (R() < .5), 0, R() * 6], p: [x + rr(-.3, .3), .045, z + rr(-.3, .3)] })); });
    put(4, 1, (x, z) => { let a = R() * 6, px = x, pz = z; for (let i = 0; i < 15; i++) { a += rr(-.35, .35); px += Math.cos(a) * .15; pz += Math.sin(a) * .15; G.push(part(new THREE.TorusGeometry(.09, .024, 5, 9), { c: '#4a4646', me: 1, ro: .42, r: [i % 2 ? Math.PI / 2 : .35, -a, 0], s: [1.25, 1, 1], p: [px, .045, pz] })); } });
  } else if (ch > 4) decor3(ch, G, { R, rr, put, light, candle, rough, vents, z0 }); else if (ch > 2) decor2(ch, G, { R, rr, put, light, candle, rough, vents }); else {
    put(4, 1.5, (x, z, i) => { const w = 1.5, h = 1.05; G.push(box(w + .24, .14, h + .24, { c: '#2c2858', ro: .5, p: [x, .05, z] })); G.push(box(w, .02, h, { c: '#ffb35c', c2: '#ffc070', e: .5, ro: .2, p: [x, .125, z] })); for (const q of [-w / 4 - .02, w / 4 + .02, 0]) G.push(box(.055, .06, h, { c: '#1e1a40', ro: .5, p: [x + q, .15, z] })); for (const q of [-.18, .18]) G.push(box(w, .06, .05, { c: '#1e1a40', ro: .5, p: [x, .15, z + q] })); G.push(part(new THREE.SphereGeometry(.4, 10, 6), { c: '#aab6e2', ro: .85, s: [1.8, .3, .6], p: [x + rr(-.3, .3), .12, z - h / 2 - .06] })); light(x, z, 3.7, '#ffab58', .95, .1); }, 4.6);
    put(12, .9, (x, z) => { const n = 9 + (R() * 6 | 0), a0 = R() * 6; for (let i = 0; i < n; i++) { const k = i / n, a = a0 + i * 2.4, d = Math.sqrt(k) * .85, r = rr(.2, .36) * (1.35 - k * .75); G.push(part(rough(new THREE.SphereGeometry(r, 9, 6), r * .09), { c: '#4a5284', c2: '#c6cfee', ro: .92, s: [1.25, .42 - k * .16, 1], p: [x + Math.cos(a) * d * 1.3, -.02, z + Math.sin(a) * d * .7] })); } });
    put(9, .6, (x, z) => { const n = 3 + (R() * 3 | 0); for (let i = 0; i < n; i++) { const h = rr(.16, .42); G.push(part(new THREE.ConeGeometry(rr(.05, .09), h, 5), { c: '#4a78b0', c2: '#cfeaff', ro: .12, me: .1, e: .1, r: [rr(-.35, .35), R() * 6, rr(-.35, .35)], p: [x + rr(-.22, .22), h * .45, z + rr(-.2, .2)] })); } });
    put(3, 1.2, (x, z) => { const h = .52; for (let k = 0; k < 3; k++) for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + (k % 2) * .4; G.push(part(rough(new THREE.BoxGeometry(.5, h / 3 - .015, .28, 2, 1, 1), .015), { c: ['#94606a', '#835260', '#a56c70'][(i + k) % 3], ro: .85, ao: .4, r: [0, -a, 0], p: [x + Math.sin(a) * .28, h / 6 + k * h / 3, z + Math.cos(a) * .28] })); } G.push(part(new THREE.CircleGeometry(.24, 12), { c: '#050308', r: [-Math.PI / 2, 0, 0], p: [x, h - .06, z] })); vents.push([x, z, 1]); }, 6.2);
    put(14, .3, (x, z) => { const a = R() * 6; G.push(part(rough(new THREE.BoxGeometry(.5, .07, .36, 2, 1, 2), .02), { c: '#3a3668', ro: .55, r: [rr(-.2, .2), a, rr(-.2, .2)], p: [x, .07, z] })); });
  }
  return { geo: mergeGeometries(G), L, vents };
}
const mixN = (a, b, k) => a + (b - a) * k;

export class World {
  constructor(r, scene, tex) {
    this.r = r; this.scene = scene; const top = scene, grp = this.grp = new THREE.Group(); top.add(grp); scene = grp; this.ch = -1; this.mask = clockMask(); this.tex = tex; tex.stone.wrapS = tex.stone.wrapT = THREE.RepeatWrapping;
    this.floors = []; this.sets = []; this.used = [];
    // floor
    const u = this.fu = { uSt: { value: tex.stone }, fA: { value: null }, fN: { value: null }, fCh: { value: 0 }, uRefl: { value: null }, uRM: { value: new THREE.Matrix4() }, uRe: { value: 0 }, uRain: { value: 0 }, uHand: { value: 0 }, uWs: { value: 1 } };
    const g = new THREE.PlaneGeometry(BW, BH); g.rotateX(-Math.PI / 2); const n = g.attributes.position.count; g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3)); g.setAttribute('aMat', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3));
    this.floorMat = lit(stdMat({ envMapIntensity: .34 }), {
      key: 'floor', rim: 0, u, fp: `uniform sampler2D uSt,fA,fN,uRefl,uDec;uniform mat4 uRM;uniform float fCh,uRe,uRain,uHand,uWs;vec4 fs,fn,dc;float wet;${NOISE}
       vec2 rip(vec2 p){vec2 o=vec2(0.);for(int k=0;k<2;k++){vec2 q=p*(1.1+float(k)*.7)+float(k)*17.3;vec2 id=floor(q),f=fract(q)-.5;float h=h21(id);float t=fract(uT*(.55+h*.5)+h*9.);vec2 c=(h22(id+floor(uT*(.55+h*.5)+h*9.))-.5)*.5;vec2 d=f-c;float l=length(d);float w=sin((l-t*.45)*46.)*smoothstep(.09,.0,abs(l-t*.45))*(1.-t);o+=d/(l+.01)*w;}return o;}`,
      pre: `vec2 fu=vWP.xz/uWs/vec2(${BW}.,${BH}.)+.5;fs=texture2D(fA,fu);fn=texture2D(fN,fu);dc=texture2D(uDec,(vWP.xz-uLB.xy)*uLB.zw);wet=fn.a;
       if(fu.x<.0||fu.x>1.||fu.y<0.||fu.y>1.||abs(vWP.x)>10.2*uWs)discard;
       diffuseColor.rgb=fs.rgb*fs.rgb;roughnessFactor=fs.a;metalnessFactor=fn.b;vec2 du=vWP.xz*vec2(.43,.47);float dt0=texture2D(uSt,du).g,dt1=texture2D(uSt,du*2.9+.37).g;float dk=(1.-wet)*(1.-metalnessFactor*.5);diffuseColor.rgb*=1.+(dt0*.8+dt1*.8-.62)*dk;roughnessFactor=clamp(roughnessFactor+(dt1-.4)*.35*dk,.05,1.);vec2 dn=(vec2(texture2D(uSt,du*2.9+.37+vec2(.004,0.)).g,texture2D(uSt,du*2.9+.37+vec2(0.,.004)).g)-dt1)*3.2*dk;
       float sc=clamp(dc.r*(.65+.7*vn(vWP.xz*5.)),0.,.92);diffuseColor.rgb*=1.-sc;roughnessFactor=mix(roughnessFactor,.95,sc);
       float fz=clamp(dc.b*1.25,0.,1.);float fc=0.;if(fz>.01){fc=1.-smoothstep(.0,.10,vor(vWP.xz*2.2+vn(vWP.xz*1.5)*1.2));float fe=smoothstep(.12,.55,fz+(vn(vWP.xz*4.)-.5)*.5);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.30,.47)*(.45+.95*fc+.3*vn(vWP.xz*26.)),fe*.8);roughnessFactor=mix(roughnessFactor,.17,fe);metalnessFactor*=1.-fe;fz=fe;}
       if(fCh<.5||fCh>1.5){wet=wet*(1.-sc);}else wet=0.;`,
      nrm: `{vec2 n2=(fn.xy*2.-1.)*1.35+dn;n2*=1.-fz*.5;if(uRain>0.)n2+=rip(vWP.xz)*(wet*.55+.05)*uRain;if(fCh>3.5&&fCh<4.5){vec2 q=vWP.xz*1.3;n2+=vec2(vn(q+vec2(uT*.5,uT*.22))+vn(q*2.1-vec2(uT*.45,uT*.6))-1.,vn(q+vec2(4.-uT*.3,uT*.5))+vn(q*2.1+vec2(uT*.6,9.))-1.)*wet*.16;}if(fz>.0)n2+=vec2(vn(vWP.xz*7.)-.5,vn(vWP.xz*7.+9.)-.5)*fz*.5;vec3 nw=normalize(vec3(-n2.x,1.,-n2.y));normal=normalize((viewMatrix*vec4(nw,0.)).xyz);}`,
      em: `{float ck=1.-smoothstep(.0,.13,vor(vWP.xz*1.7+vn(vWP.xz*2.)*.9));float ht=dc.g;totalEmissiveRadiance+=vec3(4.2,.85,.10)*pow(ck,2.)*smoothstep(.05,.7,ht)*ht*1.7+vec3(1.4,.16,.02)*ht*ht*.35;
       if(fCh>.5&&fCh<1.5)totalEmissiveRadiance+=vec3(1.9,.33,.035)*fn.a*pow(vn(vWP.xz*1.1+vec2(0.,uT*.45))*.7+vn(vWP.xz*2.7-vec2(0.,uT*.8))*.45,2.2)*1.6;
       if(fCh>5.5){vec2 q=vWP.xz*1.6;vec2 id=floor(q);float hs=h21(id+3.);vec2 f=abs(fract(q)-.5-(h22(id)-.5)*.6);totalEmissiveRadiance+=mix(vec3(.5,.8,1.6),vec3(1.5,1.05,.5),h21(id+8.))*step(.72,hs)*smoothstep(.03,.0,f.x*f.y*14.+max(f.x,f.y)*.3)*(.25+.75*pow(.5+.5*sin(uT*(1.+hs*2.)+hs*80.),3.))*.8*(1.-dc.r);}
       totalEmissiveRadiance+=vec3(.05,.2,.3)*fc*fz;}`,
      post: `{vec3 wv=normalize(cameraPosition-vWP);float fr=.10+.9*pow(1.-max(dot(vec3(0.,1.,0.),wv),0.),4.);
       if(uRe>0.){vec4 rp=uRM*vec4(vWP,1.);vec3 wn2=inverseTransformDirection(normal,viewMatrix);vec2 ru=rp.xy/rp.w+wn2.xz*vec2(.05,.05);vec3 rc=min(texture2D(uRefl,ru).rgb,vec3(6.));float k=max(wet,max(fz*.35,metalnessFactor*.25))*uRe;reflectedLight.directDiffuse*=1.-k*.35;reflectedLight.directSpecular+=rc*k*(fr*1.9+.24);}
       float eg=smoothstep(8.4,9.6,abs(vWP.x)/uWs);reflectedLight.directDiffuse*=1.-eg*.6;reflectedLight.indirectDiffuse*=1.-eg*.6;}`
    });
    this.floor = new THREE.Mesh(g, this.floorMat); this.floor.receiveShadow = true; this.floor.layers.set(1); scene.add(this.floor);
    // thickness of the platform
    this.slab = new THREE.Mesh(new THREE.BoxGeometry(20.6, 6, 1), new THREE.MeshBasicMaterial({ color: '#05060c' })); scene.add(this.slab);
    // sky + the world far below
    this.su = { ch: { value: 0 }, uT: U.uT, uFlash: U.uFlash, cam: { value: new THREE.Vector3() }, mk: { value: this.mask }, menu: { value: 0 }, dawn: { value: 0 }, mt: { value: 0 }, mh: { value: .062 } };
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: this.su, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: SKY })); this.sky.renderOrder = -10; this.sky.frustumCulled = false; top.add(this.sky);
    this.pm = lit(stdMat({ envMapIntensity: .6 }), { rim: .7 }); this.prop = new THREE.Mesh(new THREE.BufferGeometry(), this.pm); this.prop.castShadow = true; this.prop.receiveShadow = true; scene.add(this.prop);
    this.dm = lit(stdMat({ envMapIntensity: .55 }), { rig: true, rim: .35 }); this.deco = new THREE.Mesh(new THREE.BufferGeometry(), this.dm); this.deco.castShadow = this.deco.receiveShadow = true; this.deco.frustumCulled = false; scene.add(this.deco); this.fg = [];
    this.lamps = [0, 1].map(() => { const g = new THREE.Group(), m = new THREE.Mesh(new THREE.BufferGeometry(), this.pm), gl = new THREE.Mesh(new THREE.CylinderGeometry(.25, .2, .55, 8), new THREE.MeshBasicMaterial({ color: 0xffffff })); gl.position.y = 2.68; m.castShadow = true; g.add(m, gl); g.gl = gl; g.m = m; scene.add(g); return g; });
    // gears turning at the edges, one tooth a second
    this.gears = []; const gm = lit(stdMat({ envMapIntensity: .9 }), { rim: .5 });
    [[3.4, 22, .5, '#a8672e'], [2.3, 16, .45, '#c98a42'], [4.6, 30, .55, '#6d4326'], [1.7, 12, .4, '#d8a050']].forEach(([R, n, t, c]) => { const geo = gear(R, n, t, c, { sp: R > 3 ? 6 : 5 }); this.gears.push([geo, R]); }); this.gm = gm; this.gg = []; for (let i = 0; i < 10; i++) { const q = this.gears[i % 4], m = new THREE.Mesh(q[0], gm); m.R = q[1]; scene.add(m); this.gg.push(m); }
    // bell
    const bell = mergeGeometries([lathe([[0, 0], [.35, -.02], [.62, -.18], [.82, -.7], [.95, -1.4], [1.25, -2], [1.5, -2.25], [1.42, -2.32], [1.1, -2], [.8, -1.4]], 28, { c: '#b8803a', me: 1, ro: .3 }), part(new THREE.TorusGeometry(1.02, .05, 8, 30), { c: '#ffd890', me: 1, ro: .2, r: [Math.PI / 2, 0, 0], p: [0, -1.5, 0] }), part(new THREE.SphereGeometry(.26, 12, 10), { c: '#5a3a1c', me: 1, ro: .4, p: [0, -2.35, 0] }), cyl(.05, .05, 2, 6, { c: '#5a3a1c', me: 1, ro: .4, p: [0, -1.4, 0] }), box(.4, .5, .3, { c: '#33241d', ro: .7, p: [0, .2, 0] })]);
    this.bell = new THREE.Mesh(bell, gm); this.bell.a = 0; this.bell.v = 0; this.bell.castShadow = true; scene.add(this.bell); this.beam = new THREE.Mesh(mergeGeometries([box(20, .5, .5, { c: '#3a2a20', ro: .8 })]), this.pm); scene.add(this.beam);
    // clock hands on the floor
    const hm = lit(stdMat({ envMapIntensity: 1.5, side: THREE.DoubleSide }), { rim: .55 }); this.hand = new THREE.Mesh(minuteHand(), hm); this.hour = new THREE.Mesh(hourHand(), hm); this.pin = new THREE.Mesh(hub(), hm); for (const m of [this.hand, this.hour, this.pin]) { m.position.y = .04; m.castShadow = m.receiveShadow = true; scene.add(m); }
    // mist lit by the light map
    const N = 128, d = new Uint8Array(N * N * 4); { const per = 8, oc = [[8, .5], [16, .27], [32, .15], [64, .08]].map(([g, a]) => ({ g, a, v: Float32Array.from({ length: g * g }, Math.random) })); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { let f = 0; for (const o of oc) { const u = i / N * o.g, w = j / N * o.g, a = u | 0, b = w | 0, s = t => t * t * (3 - 2 * t), fu = s(u - a), fw = s(w - b), q = (x, y) => o.v[(y % o.g) * o.g + x % o.g]; f += o.a * ((q(a, b) * (1 - fu) + q(a + 1, b) * fu) * (1 - fw) + (q(a, b + 1) * (1 - fu) + q(a + 1, b + 1) * fu) * fw); } const k = (j * N + i) * 4; d[k] = d[k + 1] = d[k + 2] = d[k + 3] = f * 255; } }
    const nt = this.noise = new THREE.DataTexture(d, N, N); nt.wrapS = nt.wrapT = THREE.RepeatWrapping; nt.magFilter = nt.minFilter = THREE.LinearFilter; nt.needsUpdate = true;
    this.mu = { ...U, nt: { value: nt }, amb: { value: new THREE.Color() }, den: { value: 0 }, off: { value: new THREE.Vector2() }, hero: { value: new THREE.Vector3() }, blind: { value: 0 }, ds: { value: null }, live: { value: 0 }, dc: { value: new THREE.Color('#8a90b8') } };
    const mm = new THREE.ShaderMaterial({ uniforms: this.mu, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, vertexShader: 'varying vec3 p;void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: `varying vec3 p;uniform sampler2D nt;uniform vec3 amb,hero;uniform float den,blind,live,uT;uniform vec2 off;uniform sampler2D ds;uniform vec3 dc,uFlash;${LMGLSL}
vec3 dust(vec2 q,float h,float n0){vec2 uv=(q-uLB.xy)*uLB.zw;vec4 s=texture2D(ds,uv);vec2 u=s.zw;float t=uT*.55,a=fract(t),b=fract(t+.5);float wa=1.-abs(a*2.-1.);float n1=texture2D(nt,(q-u*a*.55)*.115+h*.31).r*.62+texture2D(nt,(q-u*a*.8)*.31-off*2.+h*.17).r*.38,n2=texture2D(nt,(q-u*b*.55)*.115+h*.31+.37).r*.62+texture2D(nt,(q-u*b*.8)*.31-off*2.+h*.17+.21).r*.38;float n=mix(n2,n1,wa);float d=s.x*(1.15-h*.42)+s.y*.5;float w=smoothstep(.34,.66,n+(d-.5)*.12);float a0=clamp(d*(.12+1.05*w*w)-h*.05,0.,1.);return vec3(a0,n,s.y);}
void main(){if(live>.5){vec3 D=dust(p.xz,p.y,0.);float ed=smoothstep(12.5,8.5,abs(p.x));float hd=length((p.xz-hero.xz)*vec2(1.,.8));float a=D.x*ed*.5*mix(.45,1.,smoothstep(.6,2.6,hd));vec3 ld;vec3 l=lmDir(p.xz,ld);float sh=.62+.75*D.y;float nl=.55+.45*clamp(ld.x*(D.y-.5)*3.+.5,0.,1.);vec3 am=mix(amb,vec3(lumi(amb)),.45);vec3 c=(am*1.9*dc+dc*l*1.05*nl+dc*uFlash*.6)*sh*a;if(blind>0.){float f=smoothstep(3.6,8.5,hd)*blind;c=c*(1.-f)+(amb*1.2+l*.25)*f*(.75+D.y*.35);a=max(a,f*.93);}gl_FragColor=vec4(c,a);return;}float n=texture2D(nt,p.xz*.055+off).r*texture2D(nt,p.xz*.021-off*.6+p.y*.2).r*2.2;float a=smoothstep(.32,1.05,n)*den;a*=smoothstep(12.,8.5,abs(p.x));vec3 l=lmAt(p.xz);vec3 c=(amb+l*.42)*a;if(blind>0.){float d=length(p.xz-hero.xz);float f=smoothstep(3.6,8.5,d)*blind;c=c*(1.-f)+(amb*1.2+l*.25)*f*(.75+n*.35);a=max(a,f*.93);}gl_FragColor=vec4(c,a);}` });
    this.mist = [.3, .62, 1, 1.5].map(y => { const g = new THREE.PlaneGeometry(26, 50); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, mm); m.position.y = y; m.renderOrder = 5; m.layers.set(1); scene.add(m); return m; });
    // weather particles, animated entirely in the vertex shader
    const wg = this.wg = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); wg.index = q.index; wg.setAttribute('position', q.attributes.position); const wn = 620, wa = new Float32Array(wn * 4); for (let i = 0; i < wn * 4; i++) wa[i] = Math.random(); wg.setAttribute('s', new THREE.InstancedBufferAttribute(wa, 4)); wg.instanceCount = wn;
    this.wu = { ...U, k: { value: 0 }, w: { value: 0 }, wa: { value: 0 }, c: { value: new THREE.Vector3() } };
    this.weather = new THREE.Mesh(wg, new THREE.ShaderMaterial({ uniforms: this.wu, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: `attribute vec4 s;uniform float uT,k,w,wa;uniform vec3 c;varying vec2 q;varying vec4 col;${LMGLSL}
      void main(){q=position.xy*2.;vec3 p;vec2 sz;col=vec4(0.);float ht=13.;vec3 up=vec3(0.,1.,0.);vec3 cr=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);vec3 cu=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
      if(k<.5||(k>3.5&&k<4.5&&s.w<.17)){if(s.w<.32){float t=fract(uT*(1.6+s.z)+s.y*7.);vec2 r=fract(s.xz*vec2(7.1,5.3)+floor(uT*(1.6+s.z)+s.y*7.)*vec2(.37,.61));p=vec3((r.x-.5)*20.,.05,(r.y-.5)*42.);p+=cr*q.x*(.08+t*.2)+cu*q.y*(.05+t*.12);col=vec4(vec3(.32,.42,.62)*(1.-t)*.8,2.);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);col.rgb+=lmAt(p.xz)*.2*(1.-t);return;}
       float v=19.+s.w*9.;float y=ht-fract(s.y+uT*v/ht)*ht;vec3 d=normalize(vec3(w*.42,-1.,.05));p=vec3((s.x-.5)*24.+w*(ht-y)*.42,y,(s.z-.5)*46.);vec3 vd=normalize(p-cameraPosition);vec3 sd=normalize(cross(d,vd));p+=sd*q.x*.013+d*q.y*(.32+s.w*.3);col=vec4(vec3(.26,.33,.5)*.55,0.);}
      else if(k<1.5){float y=fract(s.y+uT*(.05+s.w*.09))*9.;p=vec3((s.x-.5)*22.+sin(uT*(.6+s.w)+s.z*40.)*.7+wa*.05,y,(s.z-.5)*44.+cos(uT*.7+s.x*30.)*.5);float z=.022+s.w*.035;p+=(cr*q.x+cu*q.y)*z*step(s.x,.5);col=vec4(vec3(3.6,1.1,.22)*(1.-y/9.)*(.5+.5*sin(uT*7.+s.x*80.)),1.);}
      else if(k>4.5){if(k<5.5){float sp=1.6+s.w*3.4;float xx=mod((s.x-.5)*26.+uT*sp+wa*.12+13.,26.)-13.;float y=.15+s.y*s.y*4.5+sin(uT*(1.+s.w)+s.x*40.)*.25;p=vec3(xx,y,(s.z-.5)*46.+sin(uT*.5+s.x*20.)*.8);float z=.016+s.w*.02;p+=cr*q.x*z*(2.2+sp*.8)+cu*q.y*z;col=vec4(vec3(.85,.52,.24)*(.55+.45*sin(uT*3.+s.z*60.))*(1.-s.y*.5),1.);}
       else if(s.w<.035){float t=fract(uT*(.10+s.x*.06)+s.y);vec3 d=normalize(vec3(-.8,-.42,.25));p=vec3((s.x-.2)*22.+6.,9.,(s.z-.5)*34.)+d*t*22.;vec3 sd=normalize(cross(d,normalize(p-cameraPosition)));p+=sd*q.x*.045*(1.-q.y*.5)+d*q.y*.9;col=vec4(vec3(1.3,1.5,2.4)*smoothstep(0.,.1,t)*smoothstep(.62,.35,t),0.);}
       else{float y=fract(s.y-uT*(.012+s.w*.02))*7.;p=vec3((s.x-.5)*22.+sin(uT*(.3+s.w*.5)+s.z*40.)*.8,y,(s.z-.5)*44.+cos(uT*.4+s.x*30.)*.7);float z=.018+s.w*.026;p+=(cr*q.x+cu*q.y)*z;float tw=.2+.8*pow(.5+.5*sin(uT*(1.2+s.x*2.4)+s.z*80.),4.);col=vec4(mix(vec3(.55,.75,1.5),vec3(1.5,1.1,.55),step(.62,s.z))*tw,1.);}}
      else if(k>2.5){float dn=k<3.5&&s.w<.22?-1.:1.;float h2=k<3.5?6.5:8.;float y=fract(dn*s.y+dn*uT*(k<3.5?.022+s.w*.035:.05+s.w*.09))*h2;p=vec3((s.x-.5)*22.+sin(uT*(.4+s.w*.6)+s.z*40.)*.9+wa*.06,y,(s.z-.5)*44.+cos(uT*.5+s.x*30.)*.7);float z=.02+s.w*.03;
       if(dn<0.){float a=uT*(1.+s.x)+s.z*9.;z=.085;p+=(cr*cos(a)+cu*sin(a))*q.x*z+(cu*cos(a)-cr*sin(a))*q.y*z*.5;col=vec4(vec3(.95,.38,.52)*.55,1.);}
       else{p+=(cr*q.x+cu*q.y)*z*(k<3.5?1.:step(s.x,.4)*1.6);float tw=.35+.65*pow(.5+.5*sin(uT*(1.5+s.x*2.)+s.z*80.),2.);col=vec4((k<3.5?mix(vec3(1.5,1.2,.35),vec3(.6,1.5,.5),step(.5,s.z)):vec3(.3,.75,.9)*.7)*tw*(1.-y/h2*.6),k<3.5?1.:2.);}}
      else{float v=.55+s.w*.8;float y=9.-fract(s.y+uT*v/9.)*9.;float xx=(s.x-.5)*24.+wa*.09*(1.+s.w)+sin(uT*(.5+s.w)+s.z*40.)*.6;xx=mod(xx+12.,24.)-12.;p=vec3(xx,y,(s.z-.5)*46.+cos(uT*.6+s.x*30.)*.4);float z=.03+s.w*.05;p+=(cr*q.x+cu*q.y)*z;col=vec4(vec3(.42,.46,.7),1.);}
      col.rgb+=lmAt(p.xz)*.38/(1.+p.y*.6)*(k<1.5&&k>.5?0.:1.);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader: 'varying vec2 q;varying vec4 col;uniform vec3 uFlash;void main(){float a=col.a>1.5?smoothstep(.22,.0,abs(length(q)-.75)):col.a>.5?smoothstep(1.,.1,length(q)):(1.-abs(q.x))*(1.-q.y*q.y);gl_FragColor=vec4((col.rgb+uFlash*.12)*a,1.);}' }));
    this.weather.frustumCulled = false; this.weather.renderOrder = 8; this.weather.layers.set(1); scene.add(this.weather);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0, 1); this.moon = new THREE.DirectionalLight(0xffffff, 1); this.moon.position.set(6, 12, -8); { const m = this.moon, c = m.shadow.camera; m.shadow.mapSize.set(1536, 1536); c.left = -15; c.right = 15; c.top = 17; c.bottom = -17; c.near = 2; c.far = 60; m.shadow.bias = -.0009; m.shadow.normalBias = .035; m.shadow.radius = 2.4; m.position.set(12, 24, -16); } top.add(this.hemi, this.moon);
    const s = this.lantern = new THREE.SpotLight('#ffc98a', 100, 0, 1.2, .55, 1.15); s.castShadow = true; s.shadow.mapSize.set(1024, 1024); s.shadow.camera.near = 1; s.shadow.camera.far = 18; s.shadow.bias = -.0012; s.shadow.normalBias = .02; s.shadow.radius = 3; top.add(s, s.target);
  }
  bakeEnv(c) {
    const sc = new THREE.Scene(); const p = CH[c]; sc.background = col(['#0b1024', '#170a05', '#15123a', '#0a1c12', '#062430', '#2c160a', '#0e0c38'][c]); const b = (cl, k, x, y, z, w, h) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: col(cl).clone().multiplyScalar(k), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); sc.add(m); };
    b(p.moon, 5, 6, 9, -8, 5, 5); b(p.lamp, 7, -9, 2, 3, 2, 5); b(p.lamp, 5, 9, 1, 5, 2, 4); b(p.rim, 1.2, 0, 4, -12, 22, 5); b(p.amb, 2.4, 0, 12, 0, 16, 16); b(p.gnd, 1.5, 0, -8, 0, 24, 24);
    const g = this.pmrem || (this.pmrem = new THREE.PMREMGenerator(this.r)); const e = g.fromScene(sc, .03); e.texture.rt = e; return e.texture;
  }
  bake(c, res = 1) {
    if (this.sets[c]) { this.used.splice(this.used.indexOf(c), 1); this.used.push(c); return this.sets[c]; } const rts = [], mk = (d) => { const rt = new THREE.WebGLRenderTarget(1024 * res, 2048 * res, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 4 }); const m = fsMat(BAKE, { mk: { value: this.mask }, st: { value: this.tex.stone }, ch: { value: c } }, { defines: d }); blit(this.r, m, rt); m.dispose(); rts.push(rt); return rt.texture; };
    const q = this.sets[c] = { a: mk({}), n: mk({ NRM: '' }), env: this.bakeEnv(c), rts }; this.used.push(c); if (this.used.length > 3) { const i = this.used.findIndex(k => k !== c && k !== this.ch), o = this.used.splice(i, 1)[0]; for (const t of this.sets[o].rts) t.dispose(); this.sets[o].env.rt.dispose(); this.sets[o] = null; } return q;
  }
  // v = 1 - (z/BH+.5) flipped by the bake quad: uv.y grows with +z, matching fu above
  ready(c) { this.floors[c] = this.floors[c] || props(c, this.TOP); this.decos[c] = this.decos[c] || decor(c, this.TOP); this.lg[c] = this.lg[c] || lampGeo(c); }
  build(TOP) { this.TOP = TOP; this.floors.forEach(g => g && g.dispose()); (this.decos || []).forEach(d => d && d.geo.dispose()); this.floors = []; this.decos = []; this.lg = this.lg || []; const c = this.ch; this.ch = -1; if (c >= 0) this.set(c, this.su.menu.value); }
  set(c, menu = 0) {
    this.su.menu.value = menu; this.deco.visible = !menu && !this.tiny; if (c === this.ch) return; this.ch = c; this.ready(c); const p = CH[c], s = this.bake(c), z0 = ZB(this.TOP) - 1.5;
    this.fu.fA.value = s.a; this.fu.fN.value = s.n; this.fu.fCh.value = c; this.su.ch.value = c; this.wu.k.value = c; this.scene.environment = s.env; this.prop.geometry = this.floors[c]; const D = this.decos[c]; this.deco.geometry = D.geo; this.fg.forEach(m => this.grp.remove(m)); this.fg = (D.L.gears || []).map(([x, z, r, s]) => { const m = new THREE.Mesh(this.flat || (this.flat = gear(2.3, 16, .45, '#c98a42', { lo: 1, sp: 5 })), this.gm); m.scale.set(r / 2.3, .16, r / 2.3); m.position.set(x, .02, z); m.s = s; m.receiveShadow = true; this.grp.add(m); return m; });
    this.hemi.color.set(p.amb); this.hemi.groundColor.set(p.gnd); this.hemi.intensity = p.ambI; this.moon.color.set(p.moon); this.moon.intensity = menu ? p.moonI * .5 : p.moonI; U.uRim.value.set(p.rim); this.mu.amb.value.set(p.fog); this.fu.uRain.value = c === 0 ? 1 : c === 4 ? .3 : 0; U.uFogC.value.set(p.fog);
    this.lamps.forEach((l, i) => { l.m.geometry = this.lg[c]; l.gl.material.color.set(p.lamp).multiplyScalar(5); const q = [[-9.0, F.B * .34], [9.0, F.B * .64]][i]; l.position.set(q[0], 0, ZB(q[1])); });
    this.slab.position.set(0, -3.05, ZB(F.B) + .2); this.bell.visible = this.beam.visible = c === 0; this.beam.position.set(0, 5.3, z0 - .4); this.bell.position.set(0, 5, z0 - .2);
    const P = [[[-13.5, -3, -9], [13, -4, 4], [-13, -5, 13], [14, -3, -14]], [[-12.2, .2, -11], [12.4, -.4, -4], [-12.6, -.6, 3], [12, 0, 11], [-11.6, .4, 14], [13.5, -2, 1], [-14, -2, -4], [0, -1.6, z0 - 3.6], [6.5, -.8, z0 - 3], [-6.6, -.6, z0 - 3.2]], [[-14, -5, -6], [14, -5, 8]], [[-14, -4, -8], [14, -4, 6]], [[-13.6, -3, -4], [13.8, -3.6, 9], [14, -4, -12]], [[-13.6, -2.4, -9], [13.4, -3, 2], [-13.2, -3.4, 11]], [[13.6, -3, -9], [-14, -3.4, 3], [13.2, -4, 13]]][c];
    this.gg.forEach((m, i) => { m.visible = !!P[i]; if (P[i]) m.position.set(...P[i]); });
  }
  update(t, dt, o) { // o: wind, windAcc, tick, rewind, hand angle, hour angle, lampK
    const p = CH[this.ch]; this.su.cam.value.copy(o.cam); this.sky.position.copy(o.cam); this.wu.w.value = o.wind; this.wu.wa.value = o.windAcc; this.mu.off.value.set(t * .006 - o.windAcc * .0012, t * .004); this.mu.dc.value.set(p.dust).lerp(WHITE, .35); this.mu.den.value = p.mist * o.mist * (this.su.menu.value ? .35 : 1); this.mu.blind.value = damp(this.mu.blind.value, o.blind, 3, dt); this.mu.hero.value.copy(o.hero);
    this.gg.forEach((m, i) => { m.rotation.y = o.gear * (i % 2 ? -1 : 1) * 2.4 / m.R; });
    this.bell.v += (-this.bell.a * 9 - this.bell.v * .55) * dt; this.bell.a += this.bell.v * dt; this.bell.rotation.x = this.bell.a;
    this.dm.userData.u.uA.value.x = t * 4.2; this.fg.forEach((m, i) => { m.visible = this.deco.visible; m.rotation.y = o.gear * m.s * (2.2 + i * .3); }); U.uGob.value.set(this.ch, this.su.menu.value || this.low ? 0 : 1, o.gear * .22, t); this.hand.rotation.y = -o.hand; this.hour.rotation.y = -o.hour;
    this.weather.visible = o.weather;
  }
}

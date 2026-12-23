// Living dust: a tiny top-down fluid (density + velocity) that the fight stirs. Running parts it, dashes tear it, blasts punch holes and roll it outwards.
// The haze planes in world.js read it, light it with the light map, and so every flash and flame glows inside the dust.
import * as THREE from 'three';
import { U, fsMat, blit, NOISE } from './core.js';

const N = 14;
export class Dust {
  constructor() {
    const mk = () => new THREE.WebGLRenderTarget(128, 232, { type: THREE.HalfFloatType, depthBuffer: false, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter });
    this.a = mk(); this.b = mk(); this.q = []; this.on = true; this.fresh = true; this.acc = 0;
    this.u = { ...U, t: { value: null }, dt: { value: 0 }, w: { value: new THREE.Vector2() }, amb: { value: .4 }, n: { value: 0 }, off: { value: new THREE.Vector2() }, P: { value: Array.from({ length: N }, () => new THREE.Vector4()) }, V: { value: Array.from({ length: N }, () => new THREE.Vector4()) }, reset: { value: 1 } };
    this.m = fsMat(`varying vec2 v;uniform sampler2D t;uniform vec4 uLB,P[${N}],V[${N}];uniform float dt,amb,uT,reset;uniform vec2 w,off;uniform int n;${NOISE}
    void main(){vec2 p=v/uLB.zw+uLB.xy;vec4 c=texture2D(t,v);vec4 s=texture2D(t,v-c.zw*dt*uLB.zw);
     float base=amb*smoothstep(.34,.72,fbm(p*.2+off)*.8+vn(p*.6-off*2.)*.25)*1.25;if(reset>.5){gl_FragColor=vec4(base,0.,0.,0.);return;}
     float d=s.x,f=s.y;vec2 u=s.zw*exp(-dt*1.25);
     /* swirl from the curl of its own flow keeps the wisps rolling */
     vec2 e=1./vec2(128.,232.);float cl=(texture2D(t,v+vec2(e.x,0.)).w-texture2D(t,v-vec2(e.x,0.)).w)-(texture2D(t,v+vec2(0.,e.y)).z-texture2D(t,v-vec2(0.,e.y)).z);
     vec2 g=vec2(texture2D(t,v+vec2(e.x,0.)).x-texture2D(t,v-vec2(e.x,0.)).x,texture2D(t,v+vec2(0.,e.y)).x-texture2D(t,v-vec2(0.,e.y)).x);u-=g*dt*7.;u+=vec2(-g.y,g.x)*clamp(cl,-3.,3.)*dt*3.;
     float a=fbm(p*.5+uT*.06)*6.283*2.;u+=(vec2(cos(a),sin(a))*.35+w)*dt*.8;
     d+=(base-d)*(1.-exp(-dt*.3));f*=exp(-dt*1.6);
     for(int i=0;i<${N};i++){if(i>=n)break;vec2 r=p-P[i].xy;float R=P[i].z,l=length(r),k=exp(-l*l/(R*R));u+=(V[i].xy+(l>1e-3?r/l:vec2(0.))*V[i].z*smoothstep(0.,.6,l/R)+vec2(-r.y,r.x)/R*P[i].w)*k;float ring=smoothstep(.35,.95,l/R)*k*2.2;d=mix(d,d*(1.-.75*k),clamp(abs(V[i].z)*.12,0.,1.))+V[i].w*(V[i].z>1.?ring:k);f+=max(0.,V[i].w)*k;}
     gl_FragColor=vec4(clamp(d,0.,2.2),clamp(f,0.,1.5),clamp(u,-14.,14.));}`, this.u);
  }
  /* x z radius, push along (vx vz), outward blast, added dust, swirl */
  add(x, z, r, vx, vz, out, den, sw = 0) { if (this.on && this.q.length < 40) this.q.push([x, z, r, vx, vz, out, den, sw]); }
  step(r, dt, wind, amb, t) {
    const u = this.u; if (!this.on) return; if (this.fresh) { u.reset.value = 1; this.fresh = false; } else u.reset.value = 0;
    u.dt.value = Math.min(.033, dt); u.w.value.set(wind * .35, 0); u.amb.value = amb; u.off.value.set(t * .012, t * .007); const n = Math.min(N, this.q.length); for (let i = 0; i < n; i++) { const q = this.q[i]; u.P.value[i].set(q[0], q[1], q[2], q[7]); u.V.value[i].set(q[3], q[4], q[5], q[6]); } this.q.splice(0, n); if (this.q.length > N) this.q.length = N; u.n.value = n;
    u.t.value = this.a.texture; blit(r, this.m, this.b); [this.a, this.b] = [this.b, this.a];
  }
}

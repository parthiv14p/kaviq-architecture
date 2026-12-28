/**
 * Plays rendered frames on a WebGL canvas.
 *
 * Film: a picture can sit anywhere between two frames of a camera move. A motion map for each pair
 * of frames says where every pixel is going, so in-betweens are moved, not cross-faded.
 *
 * Living pictures: the opening view and the last frame of each room also carry a depth map taken from the 3D model.
 * With it a picture at rest still answers to the mouse, near things pass in front of far things,
 * mist drifts between the trees, water ripples and dust floats behind the furniture.
 */
import { asset } from "./asset";

/** Shots and how many frames each has: [landscape, portrait]. Files: /film/{wide|tall}/{shot}-{nn}.webp */
export const SHOTS = {
  build: [10, 10], day: [4, 4], rise: [16, 13], plan2: [1, 1], plan1: [1, 1], axo: [16, 12], sec: [16, 10],
  ink0: [1, 1], elev0: [1, 1], ink1: [1, 1], elev1: [1, 1], ink2: [1, 1], elev2: [1, 1], ink3: [1, 1], elev3: [1, 1],
  walk0: [7, 5], walk1: [7, 5], walk2: [7, 5], walk3: [7, 5],
} as const;
export type Shot = keyof typeof SHOTS;
/** Pictures that are used in more than one place. The house is finished at sunrise, then its first day passes. */
const SAME: Record<string, string> = { "build-07": "day-00", "build-08": "day-01", "build-09": "rise-00", "day-02": "rise-00", "day-03": "day-02" };
/** What a picture is called on disk. */
export const picture = (s: Shot, i: number) => { const k = `${s}-${String(i).padStart(2, "0")}`; return SAME[k] ?? k; };
/** These also exist in 4K (3840 by 2160). They come in when the film rests on them, on screens that can show the difference. */
const FINE = new Set(["rise-00", "day-00", "day-01", "day-02", "walk0-06", "walk1-06", "walk2-06", "walk3-06", "plan1-00", "plan2-00", "axo-15", "sec-15", "elev0-00", "elev1-00", "elev2-00", "elev3-00"]);
/** What brings a still picture to life. Lengths are metres in the real house. */
export type Life = {
  depth: "hero" | "walk0" | "walk1" | "walk2" | "walk3";
  /** camera offset: right, up, forward */ cam: [number, number, number];
  water: number; mist: number; fire: number; dust: number; rain?: number;
  /** 0 to 1: the large name rising behind the house */ word?: number;
};
export type Pic = { shot: Shot; /** position inside the shot, 0 to 1 */ at: number; life?: Life; /** extra magnification about a point of the screen */ zoom?: number; about?: [number, number]; /** 0 to 1: speed blur towards that point */ rush?: number };
export type View = {
  left: Pic; right: Pic; /** where the dividing line stands, 0 to 1 */ split: number; /** 0 shows left, 1 shows right, on both sides of the line */ fade: number;
  zoom: number; /** darkens the lower left for large words, for left and right */ shade: [number, number]; /** move the picture down, as a share of the screen */ drop?: number;
  /** a round window onto the finished house: x, y, size as shares of the screen's width */ lens?: [number, number, number];
};

const VERT = `#version 300 es
in vec2 p;out vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;
/** What a picture needs. Each combination is its own small program, so graphics drivers compile them quickly. */
type Needs = { /** depth: parallax, water, mist, fire, the name */ life?: boolean; /** in between two frames */ move?: boolean; /** speed blur */ rush?: boolean; /** the round window in the drawing */ lens?: boolean };
const FRAG = (n: Needs, steps: number, taps: number) => `#version 300 es
precision highp float;precision highp int;in vec2 v;out vec4 o;
uniform sampler2D a,b,flow,deep,word,later;
uniform vec4 fit,s,c,l,g,z,rect,lens;uniform vec2 shift;uniform float t,wd,shade,alpha,zoom,drop,time,aspect,lod,tallness,rain,grade;
#define TX(m,p) textureLod(m,p,0.)
#define A(p) textureLod(a,p,lod).rgb
#define B(p) textureLod(b,p,lod).rgb
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return .5*noise(p)+.25*noise(p*2.03+17.1)+.125*noise(p*4.12+51.8)+.0625*noise(p*8.37+122.);}
${n.move ? `
float inside(vec2 p){vec2 e=smoothstep(vec2(-.004),vec2(.03),p)*smoothstep(vec2(-.004),vec2(.03),1.-p);return e.x*e.y;}
// where a spot is going: movement x and y, which neighbour sees it (below zero only the first, above only the second), how close it is
vec4 going(vec2 q){vec4 k=TX(flow,q);return vec4((k.xy*255.-128.)/127.*s.xy+s.zw,(k.z*255.-128.)/127.,k.a);}
vec3 between(vec2 q){
  // the map shows the moment halfway. Find which of its spots is passing here at time t: the obvious one first, then anything closer that covers it
  float h=.5-t;vec4 k=going(q);k=going(q+k.xy*h);k=going(q+k.xy*h);
  vec2 R=(abs(s.zw)+s.xy)*abs(h);bool seek=k.w<.999&&abs(h)>.02;
  for(int n=0;n<8;n++){if(!seek)break;float e=float(n),w=e*2.39996;vec4 m=going(q+vec2(cos(w),sin(w))*sqrt((e+.5)/8.)*R);float first=m.w;m=going(q+m.xy*h);vec2 at=q+m.xy*h;m=going(at);
    if(m.w>k.w+.02&&abs(m.w-first)<.05&&length(q+m.xy*h-at)<.0012)k=m;} // an edge between two things is neither of them
  float f=clamp(k.z,-1.,1.),P=(1.-t)*(1.-max(f,0.)),Q=t*(1.-max(-f,0.));vec2 i=q-k.xy*t,j=q+k.xy*(1.-t);P*=.001+inside(i);Q*=.001+inside(j); // trust the neighbour that still holds this spot
  vec3 X=A(i),Y=B(j);
  if(k.w<.025){ // open sky: a dark sample is a tree that has slipped in. Leave it out, or borrow the sky beside it
    vec3 L=vec3(.3,.59,.11);vec4 best=vec4(X,dot(X,L)),o_=vec4(Y,dot(Y,L));float lx=best.w,ly=o_.w;best=o_.w>best.w?o_:best;
    for(int n=0;n<6;n++){float w=float(n)*1.0472;vec2 e=vec2(cos(w),sin(w)*1.6)*(n<3?.02:.045);vec3 p=n<3?A(clamp(i+e,.002,.998)):B(clamp(j+e,.002,.998));float u=dot(p,L);best=u>best.w?vec4(p,u):best;}
    P*=smoothstep(best.w-.13,best.w-.05,lx);Q*=smoothstep(best.w-.13,best.w-.05,ly);X=P+Q<.02?best.rgb:X;Y=P+Q<.02?best.rgb:Y;}
  return mix(X,Y,Q/max(P+Q,1e-6));}` : `
vec3 between(vec2 q){return t<=0.?A(q):mix(A(q),B(q),t);}`}
vec2 seen;
${n.life ? `
float near_(vec2 q){float m=TX(deep,q).r;return m*m;} // 1 at the closest point, 0 at the horizon
/* c: camera x, y, forward (in units of the nearest distance), closeness kept still.  l: lens, eye level, nearest distance.  g: water, mist, fire, fire place packed */
vec3 look(vec2 q){
  vec2 eye=vec2(.5,l.y),F=vec2(l.x,l.x*aspect),u=q-eye,k=vec2(F.x*c.x,-F.y*c.y);
  #define AT(X) (eye+u*(1.-c.z*(X))+k*((X)-c.w))
  // walk from near to far along the line of sight until something is in the way
  float hi=1.,lo=1.;bool gone=dot(c.xyz,c.xyz)>1e-9;
  for(int i=1;i<=${steps};i++){if(!gone)break;lo=1.-float(i)/${steps}.;lo*=lo;if(near_(AT(lo))>=lo)break;hi=lo;}
  for(int i=0;i<4;i++){if(!gone)break;float m=.5*(hi+lo);if(near_(AT(m))>=m)lo=m;else hi=m;}
  float w=gone?lo:near_(q);
  vec2 p=AT(w);vec3 dd=TX(deep,p).rgb;float far=l.z/max(w,1e-4);vec2 W=vec2((p.x-eye.x)*far/F.x,far);float wet=dd.g*g.x;
  vec2 h=vec2(W.x*1.5,W.y*.8);float rip=noise(h+vec2(time*.25,-time*.55))+.6*noise(h*2.3+vec2(-time*.4,-time*.8))-.8;p+=vec2(.35,1.)*rip*wet*.0052*(.35+w);
  seen=p;vec3 col=between(p);
  col*=1.+wet*(noise(vec2(W.x*3.,W.y*1.3-time*.9))*noise(vec2(W.x*1.1+time*.3,W.y*2.1+time*.4))-.25)*.75;
  if(wd>0.){float O=l.z/57.;vec2 r=(eye+u*(1.-c.z*O)+k*(O-c.w)-rect.xy)/rect.zw;r.y-=(1.-wd)*.55;float in_=step(0.,r.x)*step(r.x,1.)*step(0.,r.y)*step(r.y,1.);
    col=mix(col,vec3(.957,.945,.918),in_*TX(word,r).a*(1.-smoothstep(O*.97,O*1.05,w))*smoothstep(0.,.5,wd)*(.96-.3*r.y));}
  if(g.y>0.){float band=smoothstep(40.,80.,far)*(1.-smoothstep(170.,420.,far)),low=smoothstep(-.02,.34,p.y);vec3 air=min(mix(A(vec2(.24,.09)),B(vec2(.24,.09)),t)*1.32,vec3(.86)); // mist takes its colour from the sky
    col=mix(col,air,g.y*band*low*smoothstep(.36,.78,fbm(vec2(p.x*3.2+k.x*.5-time*.021,p.y*6.+time*.008)))*.62);
    col=mix(col,air*.87,g.y*dd.g*smoothstep(.42,.85,noise(vec2(W.x*.16-time*.05,W.y*.1))*.6+noise(vec2(W.x*.33-time*.07,W.y*.2+9.))*.35)*.3);}
  if(g.z>0.){vec2 e=(p-vec2(floor(g.w)/1000.,fract(g.w)))*vec2(1.,1./aspect);col*=1.+g.z*exp(-dot(e,e)*26.)*(.55*noise(vec2(time*3.1,1.))+.45*noise(vec2(time*8.3,7.))-.35)*vec3(1.,.62,.32)*1.5;}
  if(rain>0.01){
    if(dd.g>0.2){vec2 rw=W*.9;float ring=0.;for(int k=0;k<3;k++){vec2 cell=floor(rw+float(k)*7.31),f=fract(rw+float(k)*7.31)-.5;float ph=fract(time*.72+hash(cell)),dist=length(f);ring+=smoothstep(.055,0.,abs(dist-ph*.45))*(1.-ph)*.55;}col+=vec3(.76,.81,.84)*ring*dd.g*rain*.45;}
    for(int k=0;k<2;k++){float layer=float(k),zL=mix(.28,.75,layer);if(w<zL){vec2 uvR=vec2(p.x*(68.+layer*42.)+p.y*5.2,p.y*(8.5+layer*4.)-time*(2.6+layer*1.4));vec2 rc=floor(uvR),rf=fract(uvR);float dm=step(.84,hash(rc+layer*19.7));float sk=smoothstep(.14,0.,abs(rf.x-.5))*smoothstep(0.,.35,rf.y)*smoothstep(1.,.55,rf.y);col=mix(col,vec3(.85,.88,.91),dm*sk*rain*(.28-layer*.08));}}
  }
  return col;}` : `
vec3 look(vec2 q){seen=q+shift;return between(seen);}`}
vec3 acesFilmic(vec3 x){return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14),0.,1.);}
vec2 place(vec2 S,float k){vec2 q=(S-z.yz)/(z.x*k)+z.yz;q=(q-.5)/zoom+.5;return q*fit.xy+fit.zw;}
void main(){
  vec2 S=vec2(v.x,1.-v.y-drop);vec3 col;
  ${n.rush ? `col=vec3(0);float j_=hash(v*917.+fract(time));for(int i=0;i<${taps};i++)col+=look(place(S,1.+z.w*(float(i)+j_)/${taps}.));col/=${taps}.;` : `col=look(place(S,1.));`}
  col*=1.-shade*(.62*smoothstep(.62,0.,v.y)*smoothstep(1.15,.1,v.x)+.3*smoothstep(.8,1.,v.y));
  ${n.lens ? `vec2 e=(vec2(v.x,1.-v.y)-lens.xy)*vec2(1.,tallness);float n=fbm(vec2(v.x*7.,(1.-v.y)*7.*tallness)+vec2(time*.05,3.))-.5,d=length(e)*(1.+.02*n)+n*.055*smoothstep(0.,.1,lens.z);col=mix(col,TX(later,seen).rgb,smoothstep(lens.z,lens.z*.86,d)*step(.001,lens.z));` : ""}
  if(grade>.01){
    vec2 px=vec2(.003,.003*aspect);
    vec3 b0=A(seen+vec2(px.x,0.)),b1=A(seen-vec2(px.x,0.)),b2=A(seen+vec2(0.,px.y)),b3=A(seen-vec2(0.,px.y));
    vec3 hi=max(vec3(0.),(b0+b1+b2+b3)*.25-vec3(.78));
    vec3 bloom=hi*vec3(1.12,.92,.72)*.38;
    float lum=dot(col,vec3(.2126,.7152,.0722));
    vec3 split=mix(vec3(.96,.985,1.03),vec3(1.045,1.0,.94),smoothstep(.12,.82,lum));
    vec3 graded=acesFilmic((col+bloom)*split*1.04);
    float vig=1.-dot(v-.5,v-.5)*.18;
    col=mix(col,graded*vig,grade);
  }
  o=vec4(col+(hash(v*811.+fract(time))-.5)/255.,alpha);
}`;

/* Dust in the rooms, a few pale specks over the shore. Each speck has a real place, so furniture hides it. */
const DUST_V = `#version 300 es
in vec4 s;uniform sampler2D d;uniform vec4 c,l,z,fit;uniform float zoom,time,aspect,drop,px,far;out float g;
void main(){float dist=mix(1.02,far,s.z*s.z);vec2 F=vec2(l.x,l.x*aspect),eye=vec2(.5,l.y);float w=1./dist;
  vec2 u=(s.xy-.5)*1.25+vec2(sin(time*.11*(1.+s.w)+s.x*40.),cos(time*.09*(1.+s.z)+s.y*50.))*.035+vec2(0.,-mod(time*.004*(1.+s.w)+s.w,1.)*.12+.06);
  vec2 q=eye+(u+vec2(.5)-eye),p=eye+(q-eye-vec2(F.x*c.x,-F.y*c.y)*(w-c.w))/max(1.-c.z*w,.05);
  float n=texture(d,q).r;n*=n;vec2 S=(p-fit.zw)/fit.xy;S=(S-.5)*zoom+.5;S=(S-z.yz)*z.x+z.yz;S.y+=drop;
  gl_Position=vec4(S.x*2.-1.,1.-S.y*2.,n>w*1.04?2.:0.,1.);gl_PointSize=clamp(px*(.8+s.w*1.6)*pow(w,.6),1.,26.);
  g=(.35+.65*sin(time*(.5+s.w)+s.x*30.)*sin(time*.37+s.y*20.))*(.35+.65*s.w);}`;
const DUST_F = `#version 300 es
precision highp float;in float g;out vec4 o;uniform vec4 tint;void main(){float r=length(gl_PointCoord-.5)*2.;o=vec4(tint.rgb,1.)*smoothstep(1.,.1,r)*max(g,0.)*tint.a;}`;

type Slot = { tex?: WebGLTexture; state: "none" | "wait" | "ready"; used: number };
export type Film = { /** returns how far the mouse has leaned a picture without depth, as a share of it */ draw(v: View, pointer: { x: number; y: number }, seconds: number): { x: number; y: number }; want(shots: Shot[]): void; step(shot: Shot): number; capture4K(v: View, pointer: { x: number; y: number }, seconds: number): string; resize(): void; dispose(): void; tall: boolean };
/** The picture is drawn slightly larger than the screen, so leaning never shows its edge. */
export const OVER = 1.015;
const FIRE = { wide: [0.235, 0.74], tall: [0.235, 0.575] }; // where the fire burns in the hall
const DEPTHS: Partial<Record<Shot, Life["depth"]>> = { build: "hero", day: "hero", rise: "hero", walk0: "walk0", walk1: "walk1", walk2: "walk2", walk3: "walk3" };

export async function createFilm(canvas: HTMLCanvasElement, onProgress: (p: number) => void, name: string): Promise<Film> {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "high-performance" });
  if (!gl) throw new Error("no webgl2");
  const tall = window.innerWidth / window.innerHeight < 0.8, set = tall ? "tall" : "wide", aspect = tall ? 9 / 16 : 16 / 9;
  const names = (p: WebGLProgram) => { const u: Record<string, WebGLUniformLocation | null> = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i)!; u[a.name] = gl.getUniformLocation(p, a.name); } return u; };
  // programs compile in the background, so the page never waits for the graphics driver
  const quietly = gl.getExtension("KHR_parallel_shader_compile"), UNITS = ["a", "b", "flow", "deep", "word", "later"];
  type Prog = { p: WebGLProgram; u?: Record<string, WebGLUniformLocation | null>; bad?: boolean };
  const make = (vs: string, fs: string, spot: string): Prog => {
    const p = gl.createProgram()!; for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); }
    gl.bindAttribLocation(p, 0, spot); gl.linkProgram(p); return { p };
  };
  /** true when a program can be used. wait: finish it now, whatever it takes */
  const ready = (q: Prog, wait = false) => {
    if (q.u) return true; if (q.bad || (!wait && quietly && !gl.getProgramParameter(q.p, quietly.COMPLETION_STATUS_KHR))) return false;
    if (!gl.getProgramParameter(q.p, gl.LINK_STATUS)) { q.bad = true; console.warn("shader", gl.getProgramInfoLog(q.p), ...(gl.getAttachedShaders(q.p) ?? []).map((s) => gl.getShaderInfoLog(s))); return false; }
    q.u = names(q.p); gl.useProgram(q.p); UNITS.forEach((n, k) => { if (q.u![n]) gl.uniform1i(q.u![n], k); }); if (q.u.d) gl.uniform1i(q.u.d, 3); return true;
  };
  const progs = new Map<string, Prog>(), look = (n: Needs) => { const k = `${n.life ? "l" : ""}${n.move ? "m" : ""}${n.rush ? "r" : ""}${n.lens ? "n" : ""}`; let q = progs.get(k); if (!q) { q = make(VERT, FRAG(n, tall ? 14 : 24, tall ? 4 : 7), "p"); progs.set(k, q); } return q; };
  const plain = look({}); if (!ready(plain, true)) throw new Error("shader");
  const dust = make(DUST_V, DUST_F, "s");
  for (const n of [{ life: true, lens: true }, { life: true }, { move: true }, { life: true, move: true }, { rush: true }, { life: true, rush: true }] as Needs[]) look(n);
  const quad = gl.createVertexArray()!; gl.bindVertexArray(quad); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const SPECKS = tall ? 70 : 150, seed = new Float32Array(SPECKS * 4); { let r = 7; for (let i = 0; i < seed.length; i++) { r = (r * 16807) % 2147483647; seed[i] = r / 2147483647; } }
  const cloud = gl.createVertexArray()!; gl.bindVertexArray(cloud); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, seed, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);

  const count = (s: Shot) => SHOTS[s][tall ? 1 : 0];
  const files = new Map<string, Promise<Blob>>(), slots = new Map<string, Slot>();
  const room = tall ? 44 : 40; // textures kept on the graphics card at once
  let clock = 0, gone = false, W = 1, H = 1, stale = true;
  const key = picture;
  const file = (k: string, from: string = set) => { const at = `${from}/${k}`; let f = files.get(at); if (!f) { f = fetch(asset(`/film/${at}.webp`)).then((r) => { if (!r.ok) throw new Error(at); return r.blob(); }); f.catch(() => files.delete(at)); files.set(at, f); } return f; };
  const facts = async <T,>(n: string): Promise<Record<string, T>> => fetch(asset(`/film/${n}.json`)).then((r) => r.json()).then((m) => m[set] ?? {}).catch(() => ({}));

  // for each motion map: the range it covers and the average movement, x and y, in pixels of the rendered frame
  const frame = tall ? [608, 1080] : [1440, 810];
  const [reach, lenses] = await Promise.all([facts<{ w: number; h: number; r: number[][] }>("motion"), facts<{ near: number; lens: number; eye: number }>("depth")]);
  const moves = (s: Shot, i: number) => !!reach[s]?.r[i];
  // the motion maps of a shot are stacked in one picture
  const stacks = new Map<Shot, Promise<ImageBitmap>>(), raw = { colorSpaceConversion: "none", premultiplyAlpha: "none" } as const;
  const stack = (s: Shot) => { let p = stacks.get(s); if (!p) { p = file(`${s}-motion`).then((b) => createImageBitmap(b, raw)); p.catch(() => stacks.delete(s)); stacks.set(s, p); } return p; };
  const upload = (src: TexImageSource, inner: number = gl.RGB8, outer: number = gl.RGB, mips = false) => {
    const t = gl.createTexture()!; gl.activeTexture(gl.TEXTURE10); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, inner, outer, gl.UNSIGNED_BYTE, src);
    for (const [n, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, n, v);
    if (mips) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); }
    return t;
  };

  async function load(s: Shot, i: number, map = false) {
    if (map && !moves(s, i)) return;
    const k = key(s, i) + (map ? ".m" : ""); let slot = slots.get(k);
    if (slot && slot.state !== "none") { slot.used = clock; return; }
    slot = { state: "wait", used: clock }; slots.set(k, slot);
    try {
      const bmp = map ? await createImageBitmap(await stack(s), 0, i * reach[s].h, reach[s].w, reach[s].h, raw) : await createImageBitmap(await file(k), raw);
      if (gone) return bmp.close();
      slot.tex = map ? upload(bmp, gl!.RGBA8, gl!.RGBA) : upload(bmp);
      // never average the movement of two different things
      if (map && s !== "axo") { gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MIN_FILTER, gl!.NEAREST); gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MAG_FILTER, gl!.NEAREST); }
      bmp.close(); slot.state = "ready"; stale = true;
      // let go of the frames that have waited longest
      const held = [...slots.entries()].filter(([, q]) => q.state === "ready").sort((a, b) => a[1].used - b[1].used);
      for (const [n, q] of held.slice(0, Math.max(0, held.length - room))) if (clock - q.used > 2) { gl!.deleteTexture(q.tex!); slots.delete(n); }
    } catch { slots.delete(k); }
  }
  /** 4K pictures: fetched when the film has rested on one for a moment, and the last few are kept */
  const net = (navigator as { connection?: { saveData?: boolean } }).connection, big = !tall && !net?.saveData && ((navigator as { deviceMemory?: number }).deviceMemory ?? 8) >= 4 && gl.getParameter(gl.MAX_TEXTURE_SIZE) >= 4096;
  const fine = new Map<string, { tex?: WebGLTexture; since: number; used: number; asked: number }>();
  function sharp(k: string) {
    if (!big || !FINE.has(k) || canvas.width < 1100) return; const t = performance.now(); let f = fine.get(k);
    if (!f) { f = { since: 0, used: t, asked: t }; fine.set(k, f); }
    if (t - f.used > 400) { if (f.asked !== Infinity) f.asked = t; f.since = 0; } f.used = t; // it left the screen in between: wait again
    if (f.tex) { if (!f.since) f.since = t; return f; }
    if (f.asked === Infinity || t - f.asked < 160) return; f.asked = Infinity; const mine = f;
    file(k, "4k").then((b) => createImageBitmap(b, raw)).then((b) => {
      if (gone) return b.close(); mine.tex = upload(b, gl!.RGB8, gl!.RGB, true); b.close(); mine.used = performance.now(); stale = true;
      const held = [...fine.entries()].filter(([, q]) => q.tex).sort((x, y) => x[1].used - y[1].used);
      for (const [n, q] of held.slice(0, Math.max(0, held.length - 4))) { gl!.deleteTexture(q.tex!); fine.delete(n); }
    }).catch(() => {});
  }
  const depths = new Map<string, { tex?: WebGLTexture; since: number }>();
  /** depth maps are small and stay on the card. A picture eases into its depth when the map arrives */
  function depth(n: Life["depth"]) {
    let d = depths.get(n); if (d) return d; if (!lenses[n]) return undefined;
    d = { since: 0 }; depths.set(n, d); const mine = d;
    file(`${n}-depth`).then((b) => createImageBitmap(b, raw)).then((b) => { if (!gone) { mine.tex = upload(b); } b.close(); }).catch(() => {});
    return d;
  }

  // the name of the house, drawn once and placed behind it
  let word: WebGLTexture | undefined, shape = 0.4;
  const write = async () => {
    try { await document.fonts.load("300 200px Manrope", name); } catch { /* the fallback letter will do */ }
    if (gone) return; const c = document.createElement("canvas"), x = c.getContext("2d")!; let size = 400; const face = () => { x.font = `300 ${size}px Manrope, sans-serif`; x.letterSpacing = `${-size * 0.055}px`; };
    c.width = tall ? 1024 : 2048; face(); size *= (c.width * 0.985) / x.measureText(name).width; c.height = Math.round(size * 0.98); face(); x.fillStyle = "#fff"; x.textBaseline = "alphabetic"; x.fillText(name, c.width * 0.004, size * 0.76); shape = c.height / c.width;
    word = upload(c, gl!.RGBA8, gl!.RGBA); stale = true;
  };
  void write();

  /** the two frames around a position, or the nearest ones that have arrived */
  function pair({ shot, at }: Pic): [WebGLTexture | undefined, WebGLTexture | undefined, number, WebGLTexture?, number[]?, boolean?] {
    const n = count(shot), x = Math.min(1, Math.max(0, at)) * (n - 1), i = Math.min(n - 1, Math.floor(x)), j = Math.min(n - 1, i + 1);
    for (const q of [i, j, i - 1, j + 1, i - 2, j + 2, j + 3]) if (q >= 0 && q < n) { void load(shot, q); void load(shot, q, true); }
    const get = (q: number) => { const s = slots.get(key(shot, q)); if (s?.tex) s.used = clock; return s?.tex; };
    const a = get(i), b = get(j);
    const m = moves(shot, i) ? slots.get(key(shot, i) + ".m") : undefined; if (m?.tex) m.used = clock;
    // at rest on one frame: its 4K twin fades in over it
    const whole = Math.round(x), rest = Math.abs(x - whole) < 0.004 ? sharp(key(shot, whole)) : undefined;
    if (rest?.tex) { const f = Math.min(1, (performance.now() - rest.since) / 500), under = whole === i ? a : b; if (f < 1) stale = true; if (f >= 1 || under) return [f >= 1 ? rest.tex : under, rest.tex, f >= 1 ? 0 : f, undefined, undefined, true]; }
    else if (Math.abs(x - whole) < 0.004 && Number.isFinite(fine.get(key(shot, whole))?.asked)) stale = true; // keep asking until it is here
    if (a && b) return [a, b, x - i, m?.tex, m?.tex ? reach[shot].r[i] : undefined];
    if (a || b) return [a ?? b, a ?? b, 0];
    for (let d = 1; d < n; d++) { const c = get(i - d) ?? get(i + d); if (c) return [c, c, 0]; }
    return [undefined, undefined, 0];
  }

  function resize() { const d = Math.min(window.devicePixelRatio || 1, tall ? 1.5 : 2); W = canvas.clientWidth; H = canvas.clientHeight; const fit = Math.min(1, (3840 * quality) / (W * d), quality < 1 ? quality : 1); canvas.width = Math.round(W * d * fit); canvas.height = Math.round(H * d * fit); gl!.viewport(0, 0, canvas.width, canvas.height); stale = true; }
  /** where the picture sits when it covers the screen */
  function cover() { const r = W / H, k = r / aspect; const w = Math.min(1, k), h = Math.min(1, 1 / k); return [w, h, (1 - w) / 2, (1 - h) / 2] as const; }

  /** a picture's camera, lens and weather, ready for the shader */
  function living(p: Pic) {
    const L = p.life, d = L && depth(L.depth), able = L && ready(look({ life: true })) && ready(look({ life: true, lens: true })); if (d?.tex) { if (able) d.since ||= performance.now(); else stale = true; } if (!L || !d?.tex || !able) return { c: [0, 0, 0, 0], l: [1, 0.5, 1, 0], g: [0, 0, 0, 0], tex: undefined, dust: 0, word: 0, rain: 0, moving: false };
    const f = lenses[L.depth], k = Math.min(1, (performance.now() - d.since) / 900), e = k * k * (3 - 2 * k), rest = L.depth === "hero" ? f.near / 34 : f.near / 6.5, fire = FIRE[set], r = (L.rain ?? 0) * e;
    return { c: [(L.cam[0] * e) / f.near, (L.cam[1] * e) / f.near, (L.cam[2] * e) / f.near, rest], l: [f.lens, f.eye, f.near, 1], g: [L.water * e, L.mist * e, L.fire * e, Math.round(fire[0] * 1000) + fire[1]], tex: d.tex, dust: L.dust * e, word: word ? (L.word ?? 0) : 0, rain: r, moving: L.water + L.mist + L.fire + L.dust + r > 0 || k < 1 };
  }

  /** how far down the chain of smaller copies to read, so a 4K picture never shimmers */
  const level = (z: number, on?: boolean) => (on ? Math.max(0, Math.log2((3840 * cover()[0]) / (canvas.width * z)) - 0.35) : 0);
  let last = "", eased = { x: 0, y: 0 }, later: Slot | undefined, before = 0, slow = 0, quality = 1; const locked = new URLSearchParams(window.location.search).has("full"); // ?full keeps every pixel, for screenshots and big screens
  function draw(v: View, pointer: { x: number; y: number }, seconds: number) {
    eased = { x: eased.x + (pointer.x - eased.x) * 0.06, y: eased.y + (pointer.y - eased.y) * 0.06 };
    const lean = { x: eased.x * 0.006, y: eased.y * 0.004 }, A = living(v.left), B = living(v.right), soloA = v.split >= 1 || (v.split <= 0 && v.fade <= 0), soloB = v.split <= 0 && v.fade >= 1;
    const flat = (p: Pic) => [p.shot, p.at.toFixed(4), (p.zoom ?? 1).toFixed(4), (p.rush ?? 0).toFixed(3), p.life?.cam.map((n) => n.toFixed(4)).join("/"), p.life?.word?.toFixed(3), p.life?.rain?.toFixed(2)].join();
    const sig = [flat(v.left), flat(v.right), v.split.toFixed(4), v.fade.toFixed(4), v.zoom.toFixed(4), v.shade.join(), v.lens?.map((n) => n.toFixed(4)).join(), eased.x.toFixed(3), eased.y.toFixed(3)].join(), alive = (!soloB && A.moving) || (!soloA && B.moving) || (v.lens?.[2] ?? 0) > 0.001;
    if (sig === last && !stale && !alive) return lean;
    last = sig; stale = false; clock++;
    const gap = (seconds - before) * 1000; before = seconds; // on weaker graphics, draw fewer pixels rather than fewer frames
    if (gap > 27 && gap < 400) slow++; else slow = Math.max(0, slow - 0.6); if (slow > 14 && quality > 0.5 && !locked) { slow = 0; quality = Math.max(0.5, quality * 0.8); resize(); }
    if (v.lens && v.lens[2] > 0.001) { void load("rise", 0); later = slots.get("rise-00"); if (later) later.used = clock; } else later = undefined;
    const L = pair(v.left), R = pair(v.right), l0 = L[0] ?? R[0], r0 = R[0] ?? L[0]; if (!l0 || !r0) return lean;
    const f = cover(), glass = v.lens && later?.tex ? v.lens : [0, 0, 0], zoomOf = (p: Pic) => [p.zoom ?? 1, p.about?.[0] ?? 0.5, p.about?.[1] ?? 0.5, p.rush ?? 0];
    const wide = f[0] * (tall ? 0.94 : 0.72), high = wide * shape * aspect;
    /** one picture, over the whole screen or on its side of the line */
    const paint = (m: typeof L, t0: WebGLTexture, P: typeof A, Q: Pic, shade: number, alpha: number) => {
      const z = zoomOf(Q), needs: Needs = { life: !!P.tex, move: !!m[4] && m[2] > 0, rush: z[3] > 0.001, lens: !!P.tex && glass[2] > 0.001 }; if (needs.rush) needs.move = false; if (needs.lens) needs.move = needs.rush = false;
      let q = look(needs); if (!ready(q)) { stale = true; q = plain; } // until its program is ready, a simpler one shows the same picture
      const u = q.u!, four = (n: string, x: ArrayLike<number>) => { if (u[n]) gl!.uniform4f(u[n], x[0], x[1], x[2], x[3]); }, one = (n: string, x: number) => { if (u[n]) gl!.uniform1f(u[n], x); };
      gl!.useProgram(q.p); [t0, m[1] ?? t0, m[3] ?? t0, P.tex ?? t0, word ?? t0, later?.tex ?? t0].forEach((t, i) => { gl!.activeTexture(gl!.TEXTURE0 + i); gl!.bindTexture(gl!.TEXTURE_2D, t); });
      four("fit", f); four("s", m[4] ? [m[4][0] / frame[0], m[4][1] / frame[1], m[4][2] / frame[0], m[4][3] / frame[1]] : [0, 0, 0, 0]); four("c", P.c); four("l", P.l); four("g", P.g); four("z", z); four("lens", [glass[0], glass[1], glass[2], 0]); four("rect", [f[2] + (f[0] - wide) / 2, tall ? 0.115 : f[3] + 0.012, wide, high]);
      if (u.shift) gl!.uniform2f(u.shift, lean.x, lean.y); one("t", m[2]); one("wd", P.word); one("shade", shade); one("alpha", alpha); one("zoom", v.zoom * OVER); one("drop", v.drop ?? 0); one("time", seconds % 3600); one("aspect", aspect); one("tallness", H / W); one("lod", level(v.zoom * OVER * z[0], m[5])); one("rain", P.rain);
      const isPhoto = !!P.tex || Q.shot === "day" || Q.shot === "rise" || Q.shot.startsWith("elev") || Q.shot.startsWith("walk") || (Q.shot === "build" && Q.at > 0.45);
      one("grade", isPhoto ? 0.78 : 0.0);
      gl!.drawArrays(gl!.TRIANGLES, 0, 3);
    };
    gl!.bindVertexArray(quad); gl!.disable(gl!.BLEND);
    if (v.split > 0 && v.split < 1) {
      const x = Math.round(v.split * canvas.width); gl!.enable(gl!.SCISSOR_TEST);
      gl!.scissor(0, 0, x, canvas.height); paint(L, l0, A, v.left, v.shade[0], 1); gl!.scissor(x, 0, canvas.width - x, canvas.height); paint(R, r0, B, v.right, v.shade[1], 1); gl!.disable(gl!.SCISSOR_TEST);
    } else {
      const k = v.split >= 1 ? 0 : v.fade; if (k < 1) paint(L, l0, A, v.left, v.shade[0], 1);
      if (k > 0) { if (k < 1) { gl!.enable(gl!.BLEND); gl!.blendFunc(gl!.SRC_ALPHA, gl!.ONE_MINUS_SRC_ALPHA); } paint(R, r0, B, v.right, v.shade[1], k); }
    }

    // specks belong to whichever picture fills the screen
    const P = soloA ? A : soloB ? B : undefined, Q = soloA ? v.left : v.right;
    if (P?.tex && P.dust > 0.01 && ready(dust)) {
      const D = dust.u!; gl!.useProgram(dust.p); gl!.bindVertexArray(cloud); gl!.enable(gl!.BLEND); gl!.blendFunc(gl!.ONE, gl!.ONE); gl!.activeTexture(gl!.TEXTURE3); gl!.bindTexture(gl!.TEXTURE_2D, P.tex);
      const hero = Q.life!.depth === "hero"; gl!.uniform4f(D.c, P.c[0], P.c[1], P.c[2], P.c[3]); gl!.uniform4f(D.l, P.l[0], P.l[1], P.l[2], 1); const z = zoomOf(Q); gl!.uniform4f(D.z, z[0], z[1], z[2], 0); gl!.uniform4f(D.fit, ...f);
      gl!.uniform1f(D.zoom, v.zoom * OVER); gl!.uniform1f(D.time, seconds % 3600); gl!.uniform1f(D.aspect, aspect); gl!.uniform1f(D.drop, v.drop ?? 0); gl!.uniform1f(D.px, (canvas.height / 900) * (hero ? 5 : 6.5)); gl!.uniform1f(D.far, hero ? 4.5 : 5);
      gl!.uniform4f(D.tint, 1, hero ? 0.86 : 0.88, hero ? 0.62 : 0.72, P.dust * (hero ? 0.5 : 0.34)); gl!.drawArrays(gl!.POINTS, 0, SPECKS);
    }
    return lean;
  }

  resize();
  // nothing is shown until the opening picture is here
  await load("build", 0); onProgress(1);
  if (!slots.get(key("build", 0))?.tex) throw new Error("first frame");

  const queue: string[] = []; let busy = 0;
  const pump = () => { while (busy < 4 && queue.length && !gone) { busy++; file(queue.shift()!).catch(() => {}).finally(() => { busy--; pump(); }); } };
  const capture4K = (v: View, pointer: { x: number; y: number }, seconds: number) => {
    const prevW = canvas.width, prevH = canvas.height;
    const targetW = tall ? 2160 : 3840, targetH = tall ? 3840 : 2160;
    canvas.width = targetW; canvas.height = targetH;
    gl!.viewport(0, 0, targetW, targetH);
    stale = true;
    draw(v, pointer, seconds);
    gl!.finish();
    const url = canvas.toDataURL("image/png");
    canvas.width = prevW; canvas.height = prevH;
    gl!.viewport(0, 0, prevW, prevH);
    stale = true;
    draw(v, pointer, seconds);
    return url;
  };
  return {
    tall, draw, resize, capture4K, step: (s) => 1 / Math.max(1, count(s) - 1),
    /** fetch whole shots ahead of time; they are decoded only when needed */
    want(shots) { for (const s of shots) { const d = DEPTHS[s]; if (d) depth(d); for (const k of [...(reach[s] ? [`${s}-motion`] : []), ...Array.from({ length: count(s) }, (_, i) => key(s, i))]) if (!files.has(`${set}/${k}`) && !queue.includes(k)) queue.push(k); } pump(); },
    dispose() { gone = true; queue.length = 0; stacks.forEach((p) => p.then((b) => b.close()).catch(() => {})); for (const s of [...slots.values(), ...fine.values()]) if (s.tex) gl!.deleteTexture(s.tex); gl!.getExtension("WEBGL_lose_context")?.loseContext(); },
  };
}

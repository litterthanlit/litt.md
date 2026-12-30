/**
 * The light on Matter's mark in the four worlds that need it: Matte's ink, Press's keys, Device's silver and Depth's glass.
 * One small WebGL canvas draws them all. A first pass writes down how far every pixel is from the mark's edge; the second
 * reads thickness, slopes and shadow from that. So the shape can turn while the light stays above it.
 */

/** What the canvas shows, in the mark's own units: its 64 grid and 32 of air round it, for shadows and for turning. */
export const AIR = 32, SPAN = 64 + AIR * 2;
/** In the order the shader numbers them. */
const STUFF = ["matte", "press", "device", "flat"] as const;
export type Stuff = (typeof STUFF)[number];
export type Scene = {
  stuff: Stuff;
  night: boolean;
  /** How far it has turned, in half turns. */
  turn: number;
  /** Matte: how far its two corners have run together, 0 to 1. */
  fuse: number;
  /** Press: how far each corner is pressed, 0 up to 1 down. */
  down: [number, number];
  /** Device and Depth: how far their moment has got, 0 to 1, or -1 at rest. */
  pulse: number;
};

const VERT = `#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}`;
const HEAD = `#version 300 es
precision highp float;
uniform vec2 size;
const float AIR=${AIR.toFixed(1)},SPAN=${SPAN.toFixed(1)};
vec2 grid(){vec2 q=gl_FragCoord.xy/size;return vec2(q.x,1.-q.y)*SPAN-AIR;}
`;
/* The mark: a square with one round shoulder, less a smaller square, twice. The corners are today's. */
const DIST = HEAD + `uniform float fuse,turn;out vec4 o;
float box(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return min(max(q.x,q.y),0.)+length(max(q,0.))-r;}
float meet(float a,float b,float r){return min(max(a,b),-r)+length(max(vec2(a,b)+r,0.));}
float corner(vec2 p){float end=2.2,out_=9.8,in_=4.5;vec2 q=p-22.65;
 float d=box(q,vec2(18.65),q.x<0.&&q.y<0.?out_:end),c=box(p-vec2(58.5),vec2(40),in_);return meet(d,-c,end);}
void main(){vec2 p=grid()-32.;float a=turn*3.14159265,c=cos(a),s=sin(a);p=mat2(c,-s,s,c)*p+32.;
 vec2 push=vec2(4.6*fuse);float d1=corner(p-push),d2=corner(64.-p-push),k=.01+9.*fuse;
 float h=max(k-abs(d1-d2),0.)/k;
 o=vec4(min(d1,d2)-h*h*k*.25,d1,d2,1);
}`;
const SHADE = HEAD + `uniform sampler2D map;uniform int stuff,near;uniform bool night;uniform vec2 downs;uniform float pulse,turn;out vec4 o;
/* How far a point is from the mark, or from one of its two corners: 0 for both, 1 and 2 for one. */
int only=0;
float D(vec2 p){vec4 t=texture(map,vec2((p.x+AIR)/SPAN,1.-(p.y+AIR)/SPAN));return only==0?t.r:only==1?t.g:t.b;}
vec2 G(vec2 p){float e=stuff==0?1.5:.35;vec2 g=vec2(D(p+vec2(e,0))-D(p-vec2(e,0)),D(p+vec2(0,e))-D(p-vec2(0,e)));return g/max(length(g),e*2.);}
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
/* A round edge of radius b, and flat past it. */
vec3 N(vec2 p,float b){float u=1.-clamp(-D(p)/b,0.,1.);vec2 g=G(p)*u;return vec3(g,sqrt(max(1.-dot(g,g),0.)));}
float px;
float in_(float d){return clamp(.5-d/px,0.,1.);}
vec2 home(vec2 p,int half_){float a=turn*3.14159265,c=cos(a),s=sin(a);p-=32.;p=vec2(c*p.x+s*p.y,c*p.y-s*p.x);return (half_==0?p:-p)+28.;}
vec2 away(vec2 v,int half_){float a=turn*3.14159265,c=cos(a),s=sin(a);v=vec2(c*v.x-s*v.y,s*v.x+c*v.y);return half_==0?v:-v;}
float hill(float x){return x<=0.||x>=1.?0.:pow(sin(3.14159265*x),2.);}
/* One light set in the silver. e is how far p is from its edge, r half its width, u the way out from its middle. Never full
   white, never quite out, and only a little of it falls on the metal. */
void lampAt(inout vec3 a,float e,float r,vec2 u,float on){
 on=mix(.26,1.,on);float lip=.28,m=clamp(-e/r,0.,1.);
 a=mix(a,a*mix(.50,.90,smoothstep(-.9,.5,u.y)),in_(e-lip)*(1.-in_(e)));
 if(e>lip)a+=vec3(.97,.985,1.)*.17*on*exp(-max(e,0.)*3.3/(r+.6));
 a=mix(a,mix(vec3(.12,.125,.135),mix(vec3(.80,.85,.91),vec3(.955,.965,.975),smoothstep(0.,.45,m)),on),in_(e));
}
/* Three long lines of light that take the bend, wide there and narrow at the ends. Pulse dims each from the bend out. */
void rails(inout vec3 a,vec2 q,int half_){
 vec2 l=home(q,half_);
 for(int k=0;k<3;k++){float in0=3.45+3.8*float(k),R=k==0?6.35:k==1?6.9:7.95,end=33.6;vec2 p=l-in0,g;
  if(p.x<R&&p.y<R){vec2 o=R-p;float len=length(o);g=-o/max(len,.001)*(len-R);}
  else if(p.x>p.y)g=vec2(max(l.x-end,0.),p.y);else g=vec2(p.x,max(l.y-end,0.));
  float far=clamp((max(l.x,l.y)-3.45)/(end-3.45),0.,1.),r=mix(.80,.42,far);
  lampAt(a,length(g)-r,r,away(g/max(length(g),.001),half_),pulse<0.?1.:1.-hill(pulse*1.6-far*.6));}
}
vec4 over(vec4 top,vec4 under){return top+under*(1.-top.a);}
vec4 ink(vec3 c,float a){return vec4(c*a,a);}
void main(){vec2 p=grid();px=SPAN/size.x;float d=D(p);vec4 c=vec4(0);
 if(stuff==0){ /* Matte: soft ink. Broad light, no shine you could point at. */
  c=over(ink(vec3(0),(night?.55:.2)*smoothstep(10.,-7.,D(p-vec2(0,7.)))),c);
  c=over(ink(vec3(0),(night?.6:.32)*smoothstep(1.8,-1.,D(p-vec2(0,.9)))),c);
  vec3 n=N(p,4.);
  float dif=clamp(dot(n,normalize(vec3(-.12,-.75,.62))),0.,1.),sky=.5-.5*n.y,sheen=pow(clamp(dot(n,normalize(vec3(-.06,-.5,.86))),0.,1.),9.);
  vec3 a=night?vec3(.97,.97,.965)*(.62+.34*dif+.12*sky):vec3(.045)+vec3(.075)*dif+vec3(.06)*sky*sky+vec3(.13)*sheen;
  a+=(hash(floor(gl_FragCoord.xy))-.5)*(night?.022:.02);
  c=over(ink(a,in_(d)),c);
 }else if(stuff==1){ /* Press: two blue keys, one up and one down. Seen a little from the front, so what stands
    above the page is drawn higher, and what is below it the edge of its well hides. */
  for(int n=0;n<2;n++){only=n==0?3-near:near;d=D(p);if(d>8.)continue;
  float top=mix(4.2,-2.4,only==1?downs.x:downs.y),w=in_(d-1.3);
  const vec3 face=vec3(.035,.341,.992),wall=vec3(.012,.19,.62);
  c=over(ink(vec3(1),(night?.12:.9)*in_(D(p-vec2(0,.6))-1.3)),c);
  c=over(ink(night?vec3(0):vec3(.05,.17,.29),(night?.78:.40)*w),c);
  float side=1e9;for(int i=0;i<=8;i++)side=min(side,D(p+vec2(0,max(top,0.)*float(i)/8.)));
  c=over(ink(wall,in_(side)*step(0.,top)),c);
  vec2 q=p+vec2(0,top);float f=D(q);
  vec3 a=face*(1.03-.06*(q.y/64.))+smoothstep(-.9,-.2,f)*max(-G(q).y,0.)*(night?.16:.22)*step(0.,top);
  /* Down in its well, the far edge shades it. */
  a*=1.-(.10+.24*max(-G(q).y,0.)*smoothstep(-3.4,0.,f))*smoothstep(1.,-1.6,top);
  c=over(ink(a,in_(f)*mix(1.,w,step(top,0.))),c);}
 }else if(stuff==2){ /* Device: one thick piece of silver, with three long lights that take the bend. */
  const float tall=3.4;vec2 q=p+vec2(0,tall*.5);float f=D(q),side=1e9;
  for(int i=0;i<=8;i++)side=min(side,D(q-vec2(0,tall*float(i)/8.)));
  c=over(ink(night?vec3(0):vec3(.07,.10,.16),(night?.55:.24)*smoothstep(7.,-6.,D(p-vec2(0,6.)))),c);
  c=over(ink(night?vec3(0):vec3(.07,.10,.16),(night?.6:.34)*smoothstep(1.6,-1.,D(p-vec2(0,tall*.5+.7)))),c);
  c=over(ink(vec3(.385,.404,.435)*mix(1.18,.86,clamp(f/tall,0.,1.)),in_(side)),c);
  vec3 a=mix(vec3(.925,.935,.95),vec3(.815,.83,.855),q.y/64.)+(hash(floor(gl_FragCoord.xy*.75))-.5)*.028;
  /* The cut edge all round it catches the light on top. */
  float lift=dot(G(q),normalize(vec2(-.35,-1.)));
  a=mix(a,vec3(.86,.875,.90)+vec3(.20)*lift,smoothstep(-1.15,-.95,f));
  a*=(night?.93:1.)*vec3(.759,.762,.773);
  for(int h=0;h<2;h++)rails(a,q,h);
  c=over(ink(clamp(a,0.,1.),in_(f)),c);
 }else{ /* Pane: a flat sheet of clear glass, clear for real: what lies behind shows through. All you see is its edge,
     a faint reflection and the shadow round it. */
  vec2 g=G(p);float up=-dot(g,normalize(vec2(.45,1.))),in0=in_(d);
  c=over(ink(night?vec3(0):vec3(.16,.22,.32),(night?.5:.17)*smoothstep(7.,-5.,D(p-vec2(0,4.5)))*(1.-in0)),c);
  float z=(p.x+p.y*.55)/99.,rest=pulse<0.?1.:1.-smoothstep(0.,.2,pulse)+smoothstep(.8,1.,pulse),run=pulse*1.4-.3;
  float band=rest*(smoothstep(.34,.36,z)*(1.-smoothstep(.52,.54,z))+.6*smoothstep(.56,.57,z)*(1.-smoothstep(.61,.62,z)));
  if(pulse>=0.)band=max(band,smoothstep(run-.02,run,z)*(1.-smoothstep(run+.18,run+.2,z)));
  vec4 a=ink(night?vec3(1):vec3(.36,.52,.68),night?.05:.075);
  a=over(ink(vec3(1),band*(night?.075:.62)),a);
  /* The edge is where the sheet is thick to look through. */
  float cut=smoothstep(-1.75,-1.45,d),line=smoothstep(-.55,-.3,d);
  a=over(ink(night?vec3(.62,.72,.82):vec3(.42,.55,.66),cut*(night?.20+.14*up:.30-.13*up)),a);
  a=over(ink(night?vec3(.86,.93,1.):vec3(.27,.36,.45),line*(night?.48+.36*up:.60-.20*up)),a);
  c=over(a*in0,c);
 }
 o=c;}`;

export type Lamp = {
  /** Draws one scene, `W` pixels a side, on `el`. Copy it before the next. False once the browser has taken the canvas back. */
  draw(W: number, scene: Scene): boolean;
  el: HTMLCanvasElement;
  close(): void;
};
/** Null where there is no WebGL 2, or it can't hold distances. */
export function openLamp(): Lamp | null {
  const el = document.createElement("canvas");
  const gl = el.getContext("webgl2", { preserveDrawingBuffer: true, antialias: false, powerPreference: "low-power" });
  if (!gl) return null;
  const close = () => gl.getExtension("WEBGL_lose_context")?.loseContext();
  const program = (src: string) => {
    const p = gl.createProgram();
    for (const [type, code] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, src]] as const) {
      const shader = gl.createShader(type);
      if (!shader) return null;
      gl.shaderSource(shader, code);
      gl.compileShader(shader);
      gl.attachShader(p, shader);
    }
    gl.linkProgram(p);
    return gl.getProgramParameter(p, gl.LINK_STATUS) ? p : null;
  };
  const dist = gl.getExtension("EXT_color_buffer_float") && program(DIST), shade = dist && program(SHADE);
  if (!dist || !shade) { close(); return null; }

  const places = (p: WebGLProgram) => {
    const seen = new Map<string, WebGLUniformLocation | null>();
    return (name: string) => {
      if (!seen.has(name)) seen.set(name, gl.getUniformLocation(p, name));
      return seen.get(name) ?? null;
    };
  };
  const inDist = places(dist), inShade = places(shade), map = gl.createTexture(), buffer = gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D, map);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.bindVertexArray(gl.createVertexArray());

  const draw = (W: number, s: Scene) => {
    if (gl.isContextLost()) return false;
    gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
    if (el.width !== W) {
      el.width = el.height = W;
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, W, W, 0, gl.RGBA, gl.HALF_FLOAT, null);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, map, 0);
      gl.viewport(0, 0, W, W);
    }
    gl.useProgram(dist);
    gl.uniform2f(inDist("size"), W, W);
    gl.uniform1f(inDist("fuse"), s.fuse);
    gl.uniform1f(inDist("turn"), s.turn);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.useProgram(shade);
    gl.uniform2f(inShade("size"), W, W);
    gl.uniform1i(inShade("stuff"), STUFF.indexOf(s.stuff));
    gl.uniform1i(inShade("night"), Number(s.night));
    gl.uniform2f(inShade("downs"), s.down[0], s.down[1]);
    gl.uniform1f(inShade("pulse"), s.pulse);
    gl.uniform1f(inShade("turn"), s.turn);
    /* Press's corner nearer to you, lower down, is drawn over the other. */
    gl.uniform1i(inShade("near"), Math.sin((s.turn + 0.25) * Math.PI) >= 0 ? 2 : 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return true;
  };
  return { draw, el, close };
}

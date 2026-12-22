// The plate wall from the launch film, live: thousands of small iron plates that
// glow when they are hot. A 2D canvas paints what the wall shows (red = heat,
// green = cold light) and the shader turns every cell into a lit plate.
// Hero: last time's weight in cold iron heats up into today's, and the plates
// warm under the cursor. Coach: GymBro's glow. Runs only while on screen, drops
// its resolution on slow machines, and draws one still frame for reduced motion.
(() => {
  const VERT = `#version 300 es
in vec2 a; void main(){ gl_Position=vec4(a,0.,1.); }`;
  const FRAG = `#version 300 es
precision highp float;
out vec4 o;
uniform vec2 uRes; uniform sampler2D uTex; uniform vec2 uPlane; uniform float uCells;
uniform vec3 uCam; uniform vec3 uRot; uniform float uTime; uniform float uIron; uniform float uGlow;
uniform float uTexel; uniform vec2 uLight; uniform vec4 uRip; uniform float uExpo;
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
vec2 tuv(vec2 p){ return vec2(p.x/uPlane.x+.5, .5-p.y/uPlane.y); }
vec3 heat(float t){ // cold iron to white hot
  vec3 a=vec3(.0), b=vec3(.42,.035,.0), c=vec3(1.0,.20,.02), d=vec3(1.45,.40,.055), e=vec3(1.9,1.25,.70);
  return t<.3?mix(a,b,t/.3): t<.62?mix(b,c,(t-.3)/.32): t<.86?mix(c,d,(t-.62)/.24): mix(d,e,(t-.86)/.14); }
mat3 rot(vec3 r){ float a=cos(r.x),b=sin(r.x),c=cos(r.y),d=sin(r.y),e=cos(r.z),f=sin(r.z);
  return mat3(1,0,0, 0,a,b, 0,-b,a)*mat3(c,0,-d, 0,1,0, d,0,c)*mat3(e,f,0, -f,e,0, 0,0,1); }
vec3 shade(vec2 frag){
  vec2 s=(frag-.5*uRes)/uRes.y;
  mat3 R=rot(uRot);
  float dist=uPlane.y*1.35/uCam.z;
  vec3 tgt=vec3(uCam.xy,0.);
  vec3 ro=tgt+R*vec3(0,0,dist); vec3 rd=R*normalize(vec3(s,-1.35));
  if(rd.z>-.02) return vec3(0);
  float t=-ro.z/rd.z; vec2 p=(ro+rd*t).xy;
  float cs=uPlane.x/uCells;
  // ripple pushes plates outward from a point
  float rd2=length(p-uRip.xy); float w=uRip.w*exp(-pow((rd2-uRip.z)/1.1,2.));
  p-=normalize(p-uRip.xy+1e-4)*w*.22*smoothstep(.2,1.8,rd2);
  vec2 g=vec2(p.x/cs, p.y/(cs*.866));
  float row=floor(g.y); float off=mod(row,2.)*.5;
  vec2 id=vec2(floor(g.x-off),row);
  vec2 cc=vec2((id.x+.5+off)*cs,(row+.5)*cs*.866);
  vec2 q=(p-cc)/(cs*.49);
  float r=length(q);
  float lod=max(0.,log2(uTexel))-.5;
  vec4 sm=textureLod(uTex,tuv(cc),lod);
  float h=sm.r+w*.55*step(.001,uRip.w)*0.8, c=sm.g; float rnd=hash(id);
  h*=.88+.24*hash(id+3.1)*(.7+.3*sin(uTime*3.+rnd*40.));
  vec2 ed=smoothstep(vec2(0.),vec2(.02),tuv(p))*smoothstep(vec2(0.),vec2(.02),1.-tuv(p));
  // plate profile
  float aa=fwidth(r)*.75+.0001;
  float m=1.-smoothstep(1.-aa,1.+aa,r); float hole=smoothstep(.13-aa,.13+aa,r);
  float slope=0.;
  slope+=smoothstep(.94,1.,r)*1.5;               // outer edge falls away
  slope-=smoothstep(.74,.78,r)*(1.-smoothstep(.80,.84,r))*1.3; // rim to dish
  slope+=smoothstep(.36,.39,r)*(1.-smoothstep(.41,.45,r))*1.1; // hub
  slope+=(1.-smoothstep(.13,.2,r))*-1.2;
  vec2 dir=q/max(r,1e-4);
  vec2 wob=(vec2(hash(id+7.),hash(id+9.))-.5)*.34; wob+=vec2(sin(cc.x*.9+uTime*1.1),cos(cc.y*.8+uTime*.9))*.10;
  vec3 n=normalize(vec3(dir*slope+wob,1.));
  vec3 L=normalize(vec3(uLight-cc,3.2)); vec3 V=normalize(ro-vec3(p,0.)); vec3 H=normalize(L+V);
  float at=1./(1.+dot(uLight-cc,uLight-cc)*.035);
  float sp=pow(max(dot(n,H),0.),46.)*2.0+pow(max(dot(n,H),0.),9.)*.22; float df=max(dot(n,L),0.);
  float dish=mix(.55,1.,smoothstep(.78,.86,r)+ (1.-smoothstep(.36,.42,r)));
  vec3 iron=vec3(.060,.063,.072)*df*dish+vec3(.80,.86,1.)*sp*.40;
  vec3 col=iron*at*uIron*(.75+.5*rnd);
  col+=vec3(.86,.90,1.)*c*(.42+.58*dish)*(.62+.55*df)*(.82+.36*rnd);
  col+=heat(clamp(h,0.,1.))*(.68+.5*dish)*1.05;
  col*=m*mix(.12,1.,hole);
  // glow that spills between the plates
  vec2 u=tuv(p); vec3 gl=vec3(0);
  float g1=textureLod(uTex,u,lod+1.6).r, g2=textureLod(uTex,u,lod+3.).r, g3=textureLod(uTex,u,lod+4.4).r;
  gl+=vec3(1.,.20,.03)*(g1*.16+g2*.26+g3*.34);
  vec2 cg=vec2(textureLod(uTex,u,lod+2.).g,textureLod(uTex,u,lod+4.).g); gl+=vec3(.55,.68,1.)*(cg.x*.05+cg.y*.09);
  col+=gl*uGlow*(1.+.6*m*df);
  float fade=smoothstep(uPlane.y*4.2,uPlane.y*1.2,t);
  return col*fade;
}
void main(){
  vec2 f=gl_FragCoord.xy; vec3 c=(shade(f+vec2(.25,.1))+shade(f+vec2(-.25,-.1)))*.5;
  c*=uExpo; vec2 s=(f-.5*uRes)/uRes; c*=1.-dot(s,s)*1.15;
  c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); c=pow(clamp(c,0.,1.),vec3(1./1.9));
  c+=(hash(f+fract(uTime)*91.)-.5)*.018; o=vec4(c,1.);
}`;
  const FONT = '"Inter Tight", system-ui, sans-serif';
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (x) => Math.max(0, Math.min(1, x));
  const out = (x) => 1 - Math.pow(1 - clamp(x), 4);
  const mix = (a, b, t) => a + (b - a) * t;
  const decay = (t, s) => (t < 0 ? 0 : Math.exp(-t / s));

  function wall(canvas, opt = {}) {
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!opt.keep });
    if (!gl) return null;
    const make = (type, code) => { const s = gl.createShader(type); gl.shaderSource(s, code); gl.compileShader(s); return s; };
    const prog = gl.createProgram();
    gl.attachShader(prog, make(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, make(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(prog, 'a');
    gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const loc = {};
    const u = (n) => (loc[n] ??= gl.getUniformLocation(prog, n));
    const src = document.createElement('canvas');
    const c = src.getContext('2d');
    const w = { quality: 1, aspect: 1, painted: false };
    w.size = () => {
      const box = canvas.getBoundingClientRect();
      if (!box.width || !box.height) return;
      const s = Math.min(devicePixelRatio || 1, 1.5) * w.quality;
      canvas.width = Math.round(box.width * s);
      canvas.height = Math.round(box.height * s);
      w.aspect = box.width / box.height;
      const k = w.aspect < 1 ? 112 : 64;
      src.width = Math.round(9 * w.aspect * k);
      src.height = 9 * k;
      w.painted = false;
    };
    w.draw = ({ t, plate = 0.18, paint, repaint = true, cam = {}, iron = 1, glow = 1, expo = 1, light = [0, 2], ripple }) => {
      if (repaint || !w.painted) {
        c.setTransform(1, 0, 0, 1, 0, 0);
        c.globalAlpha = 1;
        c.globalCompositeOperation = 'source-over';
        c.fillStyle = '#000';
        c.fillRect(0, 0, src.width, src.height);
        c.globalCompositeOperation = 'lighter';
        paint(c, src.width, src.height);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
        gl.generateMipmap(gl.TEXTURE_2D);
        w.painted = true;
      }
      const cells = (9 * w.aspect) / plate;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(u('uRes'), canvas.width, canvas.height);
      gl.uniform2f(u('uPlane'), 9 * w.aspect, 9);
      gl.uniform1f(u('uCells'), cells);
      gl.uniform1f(u('uTexel'), src.width / cells);
      gl.uniform3f(u('uCam'), cam.x || 0, cam.y || 0, cam.zoom || 1);
      gl.uniform3f(u('uRot'), cam.rx || 0, cam.ry || 0, cam.roll || 0);
      gl.uniform1f(u('uTime'), t);
      gl.uniform1f(u('uIron'), iron);
      gl.uniform1f(u('uGlow'), glow);
      gl.uniform1f(u('uExpo'), expo);
      gl.uniform2f(u('uLight'), light[0], light[1]);
      const r = ripple || { x: 0, y: 0, r: 0, a: 0 };
      gl.uniform4f(u('uRip'), r.x, r.y, r.r, r.a);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    w.size();
    return w;
  }

  const orb = (c, x, y, r, v) => {
    const g = c.createRadialGradient(x, y, 0, x, y, Math.max(1, r));
    g.addColorStop(0, `rgba(255,0,0,${v})`);
    g.addColorStop(0.45, `rgba(255,0,0,${v * 0.72})`);
    g.addColorStop(1, 'rgba(255,0,0,0)');
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  };
  // the weight, as large as the canvas allows; "kg" only where there is room
  const weight = (c, w, h, n, color, cy) => {
    const wide = w > h * 1.1;
    let size = wide ? Math.min(h * 0.54, w * 0.31) : w * 0.5;
    c.textBaseline = 'alphabetic';
    c.textAlign = 'left';
    c.fillStyle = color;
    const set = (s) => { c.font = `800 ${s}px ${FONT}`; if ('letterSpacing' in c) c.letterSpacing = `${-s * 0.03}px`; };
    set(size);
    if (!wide) { size *= Math.min(1, (w * 0.86) / c.measureText('82.5').width); set(size); }
    const a = c.measureText(n).width;
    set(size * 0.42);
    const b = wide ? c.measureText('kg').width + size * 0.1 : 0;
    const x = w / 2 - (a + b) / 2, y = h * cy + size * 0.36;
    if (wide) c.fillText('kg', x + a + size * 0.1, y);
    set(size);
    c.fillText(n, x, y);
  };

  const scenes = {
    hero(w, canvas) {
      const FLIP = 1.5;
      const trail = [];
      const eye = { x: 0, y: 0, tx: 0, ty: 0 };
      const host = canvas.parentElement;
      if (matchMedia('(hover: hover)').matches && !calm) {
        host.addEventListener('pointermove', (e) => {
          const b = canvas.getBoundingClientRect();
          const x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height;
          eye.tx = x - 0.5; eye.ty = y - 0.5;
          const last = trail[trail.length - 1];
          if (!last || Math.hypot((x - last.x) * w.aspect, y - last.y) > 0.018) trail.push({ x, y, v: 1 });
          if (trail.length > 70) trail.shift();
        }, { passive: true });
      }
      let was = true;
      return (t, dt) => {
        const wide = w.aspect > 1.1, cy = wide ? 0.33 : 0.27;
        const hot = t >= FLIP, k = decay(t - FLIP, 0.32);
        eye.x += (eye.tx - eye.x) * Math.min(1, dt * 3);
        eye.y += (eye.ty - eye.y) * Math.min(1, dt * 3);
        for (const p of trail) p.v *= Math.exp(-dt / 0.75);
        while (trail.length && trail[0].v < 0.03) trail.shift();
        const busy = t < FLIP + 3 || trail.length > 0;
        const repaint = busy || was;
        was = busy;
        w.draw({
          t, repaint, plate: wide ? 0.172 : 0.15, iron: 1, glow: 1.1,
          light: [wide ? 7 * Math.sin(t * 0.55 - 1.3) : 5 * Math.sin(t * 0.55 - 1.3), wide ? 3 : 4.4],
          cam: {
            zoom: hot ? mix(0.95, 1.02, out((t - FLIP) / 2.4)) + k * 0.13 : mix(1.9, 1.04, out(t / FLIP)),
            y: 0,
            rx: (hot ? mix(-0.12, 0, out((t - FLIP) / 2.5)) : mix(-0.55, -0.12, out(t / FLIP))) + eye.y * 0.12,
            ry: (hot ? mix(-0.2, 0, out((t - FLIP) / 3)) : mix(0.55, 0.12, out(t / FLIP))) + eye.x * 0.16,
          },
          ripple: { x: 0, y: (0.5 - cy) * 9, r: (t - FLIP) * 15, a: decay(t - FLIP, 0.4) },
          paint: (c, W, H) => {
            if (!hot) weight(c, W, H, '80', `rgb(0,${Math.round(195 * out(t / 0.7))},0)`, cy);
            else weight(c, W, H, '82.5', `rgba(${Math.round(160 + 95 * k)},0,0,${mix(0.3, 1, clamp((t - FLIP) / 0.27))})`, cy);
            for (const p of trail) orb(c, p.x * W, p.y * H, H * 0.105, p.v * 0.3);
          },
        });
      };
    },
    coach(w, canvas) {
      const state = canvas.closest('[data-story]');
      return (t) => {
        const p = Number(state?.dataset.p || 0), flood = clamp((p - 0.6) / 0.12);
        const wide = w.aspect > 1.1, breathe = 1 + 0.05 * Math.sin(t * 5.4);
        w.draw({
          t, plate: wide ? 0.215 : 0.19, iron: 0.5, glow: 1.15, light: [4 * Math.sin(t), 3],
          cam: { zoom: 1.12 + flood * 1.8, rx: 0.1 * Math.sin(t * 0.75), ry: 0.12 * Math.sin(t * 0.9), roll: 0.03 * Math.sin(t * 0.3) },
          ripple: { x: 0, y: 1.2, r: ((t * 3.2) % 14), a: 0.35 * decay((t * 3.2) % 14, 6) },
          paint: (c, W, H) => {
            const u = H / 9, x = W / 2, y = H * 0.37, r = Math.min(2.5 * u, W * 0.3) * breathe;
            orb(c, x, y, r * 2.3, 0.34);
            for (let i = 0; i < 60; i++) {
              const a = (i * Math.PI * 2) / 60;
              const wob = 1 + 0.1 * Math.sin(a * 3 + t * 3.3) + 0.06 * Math.sin(a * 5 - t * 5);
              const lit = 0.3 + 0.34 * Math.pow(0.5 + 0.5 * Math.sin(a - t * 2.7), 2);
              orb(c, x + Math.cos(a) * r * 1.35 * wob, y + Math.sin(a) * r * 1.1 * wob, r * (0.27 + 0.1 * Math.sin(a * 2 + t * 3.7)), Math.min(0.5, lit * 0.6));
            }
            if (flood > 0) { c.fillStyle = `rgba(255,0,0,${flood})`; c.fillRect(0, 0, W, H); }
          },
        });
      };
    },
  };

  function mount(canvas) {
    const w = wall(canvas);
    if (!w) { canvas.closest('[data-wall-host]')?.classList.add('no-wall'); return; }
    const frame = scenes[canvas.dataset.wall](w, canvas);
    const STILL = 9;
    let clock = 0, last = 0, on = false, raf = 0, slow = 0, seen = 0;
    const loop = (now) => {
      raf = requestAnimationFrame(loop);
      const gap = last ? now - last : 16;
      last = now;
      const dt = Math.min(0.05, gap / 1000);
      clock += dt;
      frame(clock, dt);
      canvas.classList.add('on');
      if (gap < 200 && ++seen > 20) {            // give it a moment, then watch the pace
        slow = slow * 0.95 + gap * 0.05;
        if (slow > 24 && w.quality > 0.45) { w.quality *= 0.75; w.size(); slow = 0; seen = 0; }
      }
    };
    const set = (run) => {
      if (run === on) return;
      on = run; last = 0;
      if (run) raf = requestAnimationFrame(loop); else cancelAnimationFrame(raf);
    };
    const still = () => { frame(STILL, 0.016); canvas.classList.add('on'); };
    let width = canvas.clientWidth, height = canvas.clientHeight;
    new ResizeObserver(() => {
      if (canvas.clientWidth === width && canvas.clientHeight === height) return;
      width = canvas.clientWidth; height = canvas.clientHeight;
      w.size();
      if (calm) still();
    }).observe(canvas);
    canvas.addEventListener('webglcontextlost', () => { set(false); canvas.classList.remove('on'); canvas.closest('[data-wall-host]')?.classList.add('no-wall'); });
    if (calm) { still(); return; }
    let near = false;
    const sync = () => set(near && !document.hidden);
    new IntersectionObserver(([e]) => { near = e.isIntersecting; sync(); }).observe(canvas);
    document.addEventListener('visibilitychange', sync);
  }

  window.MGBWall = { wall, orb, weight };
  const start = () => document.querySelectorAll('canvas[data-wall]').forEach(mount);
  // the numbers are drawn with the page font, so wait for it (but never for long)
  Promise.race([document.fonts.load(`800 100px "Inter Tight"`, '82.5kg'), new Promise((r) => setTimeout(r, 1500))]).then(start, start);
})();

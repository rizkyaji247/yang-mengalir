/*
  Mesin fluida 2D "Yang Mengalir".

  Menyelesaikan persamaan Navier-Stokes tak termampatkan 2D dengan metode
  "stable fluids": bawa arus -> gaya luar -> kekentalan (implisit) -> tekanan.
  Ada dua mesin dengan antarmuka yang sama:
    GLFluid  : dihitung kartu grafis lewat WebGL2
    CPUFluid : cadangan kasar di prosesor, dipakai kalau WebGL2 tidak tersedia

  Satuan: tinggi layar = 1, lebar layar = aspect, y mengarah ke atas,
  kecepatan = tinggi layar per detik, visc = kekentalan kinematik.
*/
(function () {
  'use strict';

  const DEFAULTS = {
    open: [0, 0, 0, 0],      // tepi terbuka: kiri, kanan, bawah, atas
    visc: 0,                 // kekentalan
    visc2: null,             // kekentalan di paruh kedua (untuk perbandingan)
    split: 0,                // 0 tidak dibagi, 1 kiri/kanan, 2 atas/bawah
    fade: 0,                 // laju pudar warna per detik
    heatFade: 0,             // laju pudar "panas" per detik
    buoy: [0, 0],            // gaya per satuan panas
    teliti: false,           // simpan kecepatan dalam 32 bit kalau perangkat sanggup
    mati: {},                // suku yang dimatikan: { arus, tekanan, kental, gaya }
    mask: null,              // fungsi (ctx, w, h) yang menggambar benda padat
    grade: {}
  };

  const GRADE = {
    bgA: [0.020, 0.027, 0.038],   // warna latar bawah
    bgB: [0.027, 0.036, 0.050],   // warna latar atas
    expo: 1.4, bloom: 0.55, shade: 0.35, vig: 0.55,
    pres: 0                       // > 0: warnai tekanan (1 / nilai tekanan yang dianggap penuh)
  };

  /* ---------------------------------------------------------------- */
  /*  WebGL2                                                          */
  /* ---------------------------------------------------------------- */

  const VS = `#version 300 es
  precision highp float;
  in vec2 p; uniform vec4 rect; out vec2 uv; out vec2 q;
  void main(){ q=p; uv=rect.xy+p*rect.zw; gl_Position=vec4(uv*2.-1.,0.,1.); }`;

  const HEAD = `#version 300 es
  precision highp float; precision highp sampler2D;
  in vec2 uv; in vec2 q; out vec4 o;
  `;

  // Pembacaan tetangga yang tahu soal dinding dan tepi terbuka.
  const EDGE = `
  uniform sampler2D uMask; uniform vec2 px; uniform vec4 uOpen;
  // 0 = cairan, 1 = dinding, 2 = tepi terbuka
  int kind(vec2 c){
    if(c.x<0.) return uOpen.x>.5?2:1;
    if(c.x>1.) return uOpen.y>.5?2:1;
    if(c.y<0.) return uOpen.z>.5?2:1;
    if(c.y>1.) return uOpen.w>.5?2:1;
    return texture(uMask,c).r>.5?1:0;
  }`;

  const CUBIC = `
  vec4 cubic(sampler2D t, vec2 c){
    vec2 sz=vec2(textureSize(t,0)); vec2 tx=1./sz; vec2 s=c*sz;
    vec2 t1=floor(s-.5)+.5; vec2 f=s-t1;
    vec2 w0=f*(-.5+f*(1.-.5*f)), w1=1.+f*f*(-2.5+1.5*f);
    vec2 w2=f*(.5+f*(2.-1.5*f)), w3=f*f*(-.5+.5*f);
    vec2 w12=w1+w2, a=(t1-1.)*tx, d=(t1+2.)*tx, m=(t1+w2/w12)*tx;
    vec4 r=(texture(t,vec2(a.x,a.y))*w0.x+texture(t,vec2(m.x,a.y))*w12.x+texture(t,vec2(d.x,a.y))*w3.x)*w0.y
          +(texture(t,vec2(a.x,m.y))*w0.x+texture(t,vec2(m.x,m.y))*w12.x+texture(t,vec2(d.x,m.y))*w3.x)*w12.y
          +(texture(t,vec2(a.x,d.y))*w0.x+texture(t,vec2(m.x,d.y))*w12.x+texture(t,vec2(d.x,d.y))*w3.x)*w3.y;
    vec4 A=texture(t,t1*tx),B=texture(t,(t1+vec2(1,0))*tx),C=texture(t,(t1+vec2(0,1))*tx),D=texture(t,(t1+1.)*tx);
    return clamp(r,min(min(A,B),min(C,D)),max(max(A,B),max(C,D)));
  }`;

  const FS = {
    splat: HEAD + `uniform vec4 val; void main(){ float g=exp(-dot(q,q)*4.5); if(dot(q,q)>1.) discard; o=val*g; }`,

    // Menarik kecepatan ke nilai tertentu; dipakai untuk aliran masuk.
    setv: HEAD + `uniform vec4 val; void main(){ vec2 e=smoothstep(1.,.7,abs(q)); o=vec4(val.xy,0.,val.w*e.x*e.y); }`,

    paint: HEAD + `uniform sampler2D uSrc; uniform float gain; void main(){ vec4 c=texture(uSrc,vec2(uv.x,1.-uv.y)); o=vec4(c.rgb*gain,0.); }`,

    copy: HEAD + `uniform sampler2D uSrc; void main(){ o=texture(uSrc,uv); }`,

    advect: HEAD + CUBIC + `
    uniform sampler2D uVel,uSrc,uMask; uniform vec2 asp; uniform float dt; uniform vec2 fade; uniform float isDye;
    void main(){
      if(texture(uMask,uv).r>.5){ o=vec4(0.); return; }
      vec2 v=texture(uVel,uv).xy;
      v=texture(uVel,uv-.5*dt*v/asp).xy;
      vec2 c=uv-dt*v/asp;
      vec4 r=cubic(uSrc,c);
      if(isDye>.5){
        vec2 i=step(vec2(0.),c)*step(c,vec2(1.));
        r*=i.x*i.y; r=max(r,0.); r.rgb*=fade.x; r.a*=fade.y;
      }
      o=r;
    }`,

    buoy: HEAD + `uniform sampler2D uVel,uDye; uniform vec2 b; void main(){ o=vec4(texture(uVel,uv).xy+b*texture(uDye,uv).a,0.,1.); }`,

    // Satu putaran Jacobi untuk (I - visc dt lap) u = u0. Dinding tidak licin.
    visc: HEAD + EDGE + `
    uniform sampler2D uX,uB; uniform float a1,a2; uniform int split;
    vec2 n(vec2 c,vec2 me){ int k=kind(c); return k==0?texture(uX,c).xy:(k==1?-me:me); }
    void main(){
      if(kind(uv)==1){ o=vec4(0.); return; }
      float a=a1; if((split==1&&uv.x>.5)||(split==2&&uv.y<.5)) a=a2;
      vec2 me=texture(uX,uv).xy;
      vec2 s=n(uv-vec2(px.x,0.),me)+n(uv+vec2(px.x,0.),me)+n(uv-vec2(0.,px.y),me)+n(uv+vec2(0.,px.y),me);
      o=vec4((texture(uB,uv).xy+a*s)/(1.+4.*a),0.,1.);
    }`,

    div: HEAD + EDGE + `
    uniform sampler2D uVel;
    float vx(vec2 c,float me){ int k=kind(c); return k==0?texture(uVel,c).x:(k==1?-me:me); }
    float vy(vec2 c,float me){ int k=kind(c); return k==0?texture(uVel,c).y:(k==1?-me:me); }
    void main(){
      vec2 m=texture(uVel,uv).xy;
      float d=vx(uv+vec2(px.x,0.),m.x)-vx(uv-vec2(px.x,0.),m.x)+vy(uv+vec2(0.,px.y),m.y)-vy(uv-vec2(0.,px.y),m.y);
      o=vec4(kind(uv)==1?0.:.5*d,0.,0.,1.);
    }`,

    pres: HEAD + EDGE + `
    uniform sampler2D uP,uDiv;
    float n(vec2 c,float me){ int k=kind(c); return k==0?texture(uP,c).x:(k==1?me:0.); }
    void main(){
      float me=texture(uP,uv).x;
      float s=n(uv-vec2(px.x,0.),me)+n(uv+vec2(px.x,0.),me)+n(uv-vec2(0.,px.y),me)+n(uv+vec2(0.,px.y),me);
      o=vec4((s-texture(uDiv,uv).x)*.25,0.,0.,1.);
    }`,

    grad: HEAD + EDGE + `
    uniform sampler2D uP,uVel;
    float n(vec2 c,float me){ int k=kind(c); return k==0?texture(uP,c).x:(k==1?me:0.); }
    void main(){
      if(kind(uv)==1){ o=vec4(0.); return; }
      float me=texture(uP,uv).x;
      vec2 g=.5*vec2(n(uv+vec2(px.x,0.),me)-n(uv-vec2(px.x,0.),me),n(uv+vec2(0.,px.y),me)-n(uv-vec2(0.,px.y),me));
      o=vec4(texture(uVel,uv).xy-g,0.,1.);
    }`,

    blur: HEAD + `uniform sampler2D uSrc; uniform vec2 d; uniform float expo; uniform float first;
    vec3 g(vec2 c){ vec3 x=texture(uSrc,c).rgb; return first>.5?1.-exp(-x*expo):x; }
    void main(){ o=vec4(g(uv)*.227+(g(uv+d*1.385)+g(uv-d*1.385))*.316+(g(uv+d*3.231)+g(uv-d*3.231))*.0703,1.); }`,

    show: HEAD + `
    uniform sampler2D uDye,uBloom; uniform vec3 bgA,bgB; uniform float expo,bloom,shade,vig; uniform vec2 res; uniform float cell; uniform float seed; uniform sampler2D uPrs; uniform float pres;
    float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233))+seed)*43758.5453); }
    float lum(vec3 c){ return dot(c,vec3(.33)); }
    void main(){
      vec3 c; float line=0.; float blk=0.;
      if(cell>0.){
        // Rata-ratakan isi setiap kotak: beginilah model cuaca "melihat" langit.
        vec2 g=uv*res/cell; vec2 id=floor(g); vec2 f=fract(g); c=vec3(0.);
        for(int j=0;j<4;j++)for(int i=0;i<4;i++) c+=texture(uDye,(id+(vec2(i,j)+.5)/4.)*cell/res).rgb;
        c/=16.; vec2 e=min(f,1.-f)*cell; line=1.-smoothstep(.5,1.4,min(e.x,e.y)); blk=1.;
      } else c=texture(uDye,uv).rgb;
      if(blk<.5&&shade>0.){
        vec2 t=1.3/vec2(textureSize(uDye,0));
        float dx=lum(texture(uDye,uv+vec2(t.x,0.)).rgb)-lum(texture(uDye,uv-vec2(t.x,0.)).rgb);
        float dy=lum(texture(uDye,uv+vec2(0.,t.y)).rgb)-lum(texture(uDye,uv-vec2(0.,t.y)).rgb);
        vec3 nrm=normalize(vec3(dx,dy,.22));
        c*=1.+shade*(dot(nrm,normalize(vec3(-.55,.6,.6)))-.6)*1.6;
      }
      vec3 col=mix(bgA,bgB,uv.y)+1.-exp(-max(c,0.)*expo);
      if(blk<.5) col+=texture(uBloom,uv).rgb*bloom;
      if(pres>0.){
        // Koral = tekanan di atas sekitarnya, biru = di bawahnya.
        float P=clamp(texture(uPrs,uv).x*pres,-1.,1.);
        col+=P>0.?vec3(1.,.34,.20)*P*.80:vec3(.10,.34,1.)*(-P)*.85;
        // Garis samar yang menghubungkan titik-titik bertekanan sama.
        col+=smoothstep(.10,0.,abs(fract(P*7.+.5)-.5))*vec3(.09)*smoothstep(.04,.12,abs(P));
      }
      col+=line*vec3(.10,.13,.16);
      vec2 v=uv-.5; col*=1.-vig*dot(v,v)*1.5;
      col+=(h(uv*res)-.5)/160.;
      o=vec4(col,1.);
    }`,

    probe: HEAD + `uniform sampler2D uSrc; void main(){ o=texture(uSrc,uv); }`
  };

  const Engine = {
    gl: null, canvas: null, prog: {}, ok: false, reason: '',
    level: 0,           // 0 terbaik, naik kalau perangkat kewalahan

    init() {
      if (this.tried) return this.ok;
      this.tried = true;
      if (/[?&]nogl=1/.test(location.search)) { this.reason = 'dimatikan lewat alamat'; return false; }
      const cv = document.createElement('canvas');
      const gl = cv.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
      if (!gl) { this.reason = 'WebGL2 tidak tersedia'; return false; }
      const f = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float');
      if (!f) { this.reason = 'tekstur pecahan tidak didukung'; return false; }
      this.gl = gl; this.canvas = cv;
      cv.addEventListener('webglcontextlost', e => {
        e.preventDefault(); this.ok = false; this.reason = 'kartu grafis terputus';
        window.dispatchEvent(new Event('fluid-lost'));
      });
      try {
        const buf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
        const vs = this.shader(gl.VERTEX_SHADER, VS);
        for (const k in FS) this.prog[k] = this.program(vs, FS[k]);
        gl.enableVertexAttribArray(0);
        gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
        this.fmt = {
          r: this.format(gl.R16F, gl.RED), rg: this.format(gl.RG16F, gl.RG), rgba: this.format(gl.RGBA16F, gl.RGBA)
        };
        if (!this.fmt.rgba) throw new Error('RGBA16F tidak bisa digambar');
        this.fmt.rg = this.fmt.rg || this.fmt.rgba;
        this.fmt.r = this.fmt.r || this.fmt.rgba;
        // Angka 16 bit selalu terpotong sedikit, dan lama-lama arusnya ikut melambat.
        // Untuk adegan yang angkanya diukur, pakai 32 bit kalau tersedia.
        if (gl.getExtension('EXT_color_buffer_float') && gl.getExtension('OES_texture_float_linear')) {
          const a = this.format(gl.RG32F, gl.RG, gl.FLOAT), b = this.format(gl.R32F, gl.RED, gl.FLOAT);
          if (a && b) this.halus = { rg: a, r: b };
        }
        this.ok = true;
      } catch (err) { this.reason = String(err.message || err); this.ok = false; }
      return this.ok;
    },

    shader(type, src) {
      const gl = this.gl, s = gl.createShader(type);
      gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    },

    program(vs, src) {
      const gl = this.gl, p = gl.createProgram();
      gl.attachShader(p, vs); gl.attachShader(p, this.shader(gl.FRAGMENT_SHADER, src));
      gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); }
      return { p, u };
    },

    format(internal, format, type) {
      const t = this.tex(4, 4, { internal, format, type }, true);
      const gl = this.gl, good = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
      gl.deleteTexture(t.t); gl.deleteFramebuffer(t.f);
      return good ? { internal, format, type } : null;
    },

    tex(w, h, fmt, linear) {
      const gl = this.gl, t = gl.createTexture(), f = gl.createFramebuffer();
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t);
      const fl = linear ? gl.LINEAR : gl.NEAREST;
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, fl);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, fl);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, fmt.internal, w, h, 0, fmt.format, fmt.type || gl.HALF_FLOAT, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, f);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      return { t, f, w, h };
    }
  };

  class GLFluid {
    constructor(aspect, opts) {
      this.kind = 'gl';
      this.aspect = aspect;
      this.time = 0;
      const lv = Engine.level;
      const small = Math.min(innerWidth, innerHeight) < 600;
      const cells = (small ? [34000, 24000, 15000] : [62000, 40000, 24000])[lv];
      this.iters = [38, 30, 22][lv];
      this.sh = Math.round(Math.sqrt(cells / aspect));
      this.sw = Math.round(this.sh * aspect);
      const dyePx = (small ? [420000, 260000, 150000] : [900000, 520000, 280000])[lv];
      this.dh = Math.round(Math.sqrt(dyePx / aspect));
      this.dw = Math.round(this.dh * aspect);
      const E = Engine, dbl = (w, h, f) => ({ a: E.tex(w, h, f, true), b: E.tex(w, h, f, true) });
      const h = (opts && opts.teliti && E.halus) || E.fmt;
      this.vel = dbl(this.sw, this.sh, h.rg);
      this.prs = dbl(this.sw, this.sh, h.r);
      this.dvg = E.tex(this.sw, this.sh, h.r, false);
      this.rhs = E.tex(this.sw, this.sh, h.rg, false);
      this.dye = dbl(this.dw, this.dh, E.fmt.rgba);
      const bh = Math.round(this.dh / 5);
      this.blm = dbl(Math.round(bh * aspect), bh, E.fmt.rgba);
      const gl = E.gl;
      this.maskTex = gl.createTexture();
      this.set(opts || {});
    }

    set(opts) {
      this.o = Object.assign({}, DEFAULTS, opts);
      this.g = Object.assign({}, GRADE, this.o.grade);
      const gl = Engine.gl, cv = document.createElement('canvas');
      cv.width = this.sw; cv.height = this.sh;
      const c = cv.getContext('2d', { willReadFrequently: true });
      c.fillStyle = '#000'; c.fillRect(0, 0, this.sw, this.sh);
      if (this.o.mask) { c.fillStyle = c.strokeStyle = '#fff'; this.o.mask(c, this.sw, this.sh); }
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.maskTex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      for (const k of ['MIN', 'MAG']) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_' + k + '_FILTER'], gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    }

    clear() {
      const gl = Engine.gl; gl.clearColor(0, 0, 0, 0);
      for (const d of [this.vel, this.prs, this.dye]) for (const t of [d.a, d.b]) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, t.f); gl.viewport(0, 0, t.w, t.h); gl.clear(gl.COLOR_BUFFER_BIT);
      }
      this.time = 0;
    }

    use(name, target, rect) {
      const gl = Engine.gl, p = Engine.prog[name];
      gl.useProgram(p.p);
      gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.f : null);
      if (target) gl.viewport(0, 0, target.w, target.h);
      const r = rect || [0.5, 0.5, 0.5, 0.5];
      gl.uniform4f(p.u.rect, r[0], r[1], r[2], r[3]);
      return p.u;
    }
    bind(loc, tex, unit) {
      const gl = Engine.gl; gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, tex.t || tex); gl.uniform1i(loc, unit);
    }
    quad() { Engine.gl.drawArrays(Engine.gl.TRIANGLE_STRIP, 0, 4); }
    edge(u, unit) {
      const o = this.o.open;
      this.bind(u.uMask, this.maskTex, unit);
      Engine.gl.uniform2f(u.px, 1 / this.sw, 1 / this.sh);
      Engine.gl.uniform4f(u.uOpen, o[0], o[1], o[2], o[3]);
    }
    swap(d) { const t = d.a; d.a = d.b; d.b = t; }

    // Dorongan berbentuk gumpalan lembut di (x, y) berjari-jari r.
    push(x, y, vx, vy, r) {
      const gl = Engine.gl;
      const u = this.use('splat', this.vel.a, [x / this.aspect, y, r / this.aspect, r]);
      gl.uniform4f(u.val, vx, vy, 0, 0);
      gl.enable(gl.BLEND); gl.blendEquation(gl.FUNC_ADD); gl.blendFunc(gl.ONE, gl.ONE);
      this.quad(); gl.disable(gl.BLEND);
    }
    // Menahan kecepatan di sebuah kotak, misalnya di tempat aliran masuk.
    hold(x, y, hx, hy, vx, vy, k) {
      const gl = Engine.gl;
      const u = this.use('setv', this.vel.a, [x / this.aspect, y, hx / this.aspect, hy]);
      gl.uniform4f(u.val, vx, vy, 0, k);
      gl.enable(gl.BLEND); gl.blendEquation(gl.FUNC_ADD); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      this.quad(); gl.disable(gl.BLEND);
    }
    // Menambah zat warna. max = true menjaga sumber tetap sama terangnya.
    ink(x, y, r, c, heat, max) {
      const gl = Engine.gl;
      const u = this.use('splat', this.dye.a, [x / this.aspect, y, r / this.aspect, r]);
      gl.uniform4f(u.val, c[0], c[1], c[2], heat || 0);
      gl.enable(gl.BLEND); gl.blendEquation(max ? gl.MAX : gl.FUNC_ADD); gl.blendFunc(gl.ONE, gl.ONE);
      this.quad(); gl.blendEquation(gl.FUNC_ADD); gl.disable(gl.BLEND);
    }
    // Melukis pola awal zat warna memakai canvas 2D biasa.
    paint(fn, gain) {
      const gl = Engine.gl, cv = document.createElement('canvas');
      cv.width = this.dw; cv.height = this.dh;
      const c = cv.getContext('2d'); c.fillStyle = '#000'; c.fillRect(0, 0, cv.width, cv.height);
      fn(c, cv.width, cv.height);
      const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const u = this.use('paint', this.dye.a); this.bind(u.uSrc, t, 0);
      gl.uniform1f(u.gain, gain || 1); this.quad(); gl.deleteTexture(t);
    }

    step(dt) {
      const gl = Engine.gl, o = this.o, asp = this.aspect; let u;
      this.time += dt;
      // 1. Terbawa arus: kecepatan membawa dirinya sendiri.
      if (!o.mati.arus) {
        u = this.use('advect', this.vel.b);
        this.bind(u.uVel, this.vel.a, 0); this.bind(u.uSrc, this.vel.a, 1); this.bind(u.uMask, this.maskTex, 2);
        gl.uniform2f(u.asp, asp, 1); gl.uniform1f(u.dt, dt); gl.uniform2f(u.fade, 1, 1); gl.uniform1f(u.isDye, 0);
        this.quad(); this.swap(this.vel);
      }
      // 2. Gaya luar: gaya apung dari "panas".
      if (!o.mati.gaya && (o.buoy[0] || o.buoy[1])) {
        u = this.use('buoy', this.vel.b);
        this.bind(u.uVel, this.vel.a, 0); this.bind(u.uDye, this.dye.a, 1);
        gl.uniform2f(u.b, o.buoy[0] * dt, o.buoy[1] * dt); this.quad(); this.swap(this.vel);
      }
      // 3. Kekentalan: persamaan difusi yang diselesaikan secara implisit.
      const k = dt * this.sh * this.sh, a1 = o.visc * k, a2 = (o.visc2 == null ? o.visc : o.visc2) * k;
      const am = o.mati.kental ? 0 : Math.max(a1, a2);
      if (am > 1e-4) {
        u = this.use('copy', this.rhs); this.bind(u.uSrc, this.vel.a, 0); this.quad();
        const n = Math.min(44, Math.max(4, Math.ceil(6 + am * 9)));
        for (let i = 0; i < n; i++) {
          u = this.use('visc', this.vel.b);
          this.bind(u.uX, this.vel.a, 0); this.bind(u.uB, this.rhs, 1); this.edge(u, 2);
          gl.uniform1f(u.a1, a1); gl.uniform1f(u.a2, a2); gl.uniform1i(u.split, o.split);
          this.quad(); this.swap(this.vel);
        }
      }
      // 4. Tekanan: memastikan tidak ada fluida yang hilang atau muncul.
      if (!o.mati.tekanan) {
        u = this.use('div', this.dvg); this.bind(u.uVel, this.vel.a, 0); this.edge(u, 1); this.quad();
        for (let i = 0; i < this.iters; i++) {
          u = this.use('pres', this.prs.b);
          this.bind(u.uP, this.prs.a, 0); this.bind(u.uDiv, this.dvg, 1); this.edge(u, 2);
          this.quad(); this.swap(this.prs);
        }
        u = this.use('grad', this.vel.b);
        this.bind(u.uP, this.prs.a, 0); this.bind(u.uVel, this.vel.a, 1); this.edge(u, 2);
        this.quad(); this.swap(this.vel);
      }
      // 5. Zat warna ikut hanyut.
      u = this.use('advect', this.dye.b);
      this.bind(u.uVel, this.vel.a, 0); this.bind(u.uSrc, this.dye.a, 1); this.bind(u.uMask, this.maskTex, 2);
      gl.uniform2f(u.asp, asp, 1); gl.uniform1f(u.dt, dt);
      gl.uniform2f(u.fade, Math.exp(-o.fade * dt), Math.exp(-o.heatFade * dt)); gl.uniform1f(u.isDye, 1);
      this.quad(); this.swap(this.dye);
    }

    draw(ctx, W, H, cellPx) {
      const gl = Engine.gl, cv = Engine.canvas, g = this.g; let u;
      if (g.bloom > 0 && !cellPx) {
        const b = this.blm;
        for (let i = 0; i < 3; i++) {
          u = this.use('blur', b.b); this.bind(u.uSrc, i ? b.a : this.dye.a, 0);
          gl.uniform1f(u.first, i ? 0 : 1); gl.uniform1f(u.expo, g.expo);
          gl.uniform2f(u.d, (1 + i) / b.a.w, 0); this.quad(); this.swap(b);
          u = this.use('blur', b.b); this.bind(u.uSrc, b.a, 0); gl.uniform1f(u.first, 0);
          gl.uniform2f(u.d, 0, (1 + i) / b.a.h); this.quad(); this.swap(b);
        }
      }
      if (cv.width < W || cv.height < H) { cv.width = Math.max(cv.width, W); cv.height = Math.max(cv.height, H); }
      u = this.use('show', null); gl.viewport(0, 0, W, H);
      this.bind(u.uDye, this.dye.a, 0); this.bind(u.uBloom, this.blm.a, 1);
      gl.uniform3fv(u.bgA, g.bgA); gl.uniform3fv(u.bgB, g.bgB);
      gl.uniform1f(u.expo, g.expo); gl.uniform1f(u.bloom, g.bloom); gl.uniform1f(u.shade, g.shade);
      gl.uniform1f(u.vig, g.vig); gl.uniform2f(u.res, W, H); gl.uniform1f(u.cell, cellPx || 0);
      this.bind(u.uPrs, this.prs.a, 2); gl.uniform1f(u.pres, g.pres * 60 / this.sh);
      gl.uniform1f(u.seed, (this.time * 7.3) % 10);
      this.quad();
      ctx.drawImage(cv, 0, cv.height - H, W, H, 0, 0, W, H);
    }

    // Mengintip kecepatan di nx x ny titik: [vx, vy, ...], baris pertama di bawah.
    probe(nx, ny) {
      const gl = Engine.gl;
      if (!this.prb || this.prb.w !== nx || this.prb.h !== ny) {
        if (this.prb) { gl.deleteTexture(this.prb.t); gl.deleteFramebuffer(this.prb.f); }
        this.prb = Engine.tex(nx, ny, Engine.fmt.rgba, false);
      }
      const u = this.use('probe', this.prb); this.bind(u.uSrc, this.vel.a, 0); this.quad();
      const raw = new Float32Array(nx * ny * 4), out = new Float32Array(nx * ny * 2);
      gl.readPixels(0, 0, nx, ny, gl.RGBA, gl.FLOAT, raw);
      for (let i = 0; i < nx * ny; i++) { out[i * 2] = raw[i * 4]; out[i * 2 + 1] = raw[i * 4 + 1]; }
      return out;
    }

    // Kecepatan di satu titik saja; jauh lebih murah daripada probe().
    peek(x, y) {
      const gl = Engine.gl, d = this.vel.a, buf = this.pk || (this.pk = new Float32Array(4));
      const i = Math.min(d.w - 1, Math.max(0, Math.floor(x / this.aspect * d.w))), j = Math.min(d.h - 1, Math.max(0, Math.floor(y * d.h)));
      gl.bindFramebuffer(gl.FRAMEBUFFER, d.f); gl.readPixels(i, j, 1, 1, gl.RGBA, gl.FLOAT, buf);
      return buf;
    }

    dispose() {
      const gl = Engine.gl, all = [this.vel.a, this.vel.b, this.prs.a, this.prs.b, this.dye.a, this.dye.b, this.blm.a, this.blm.b, this.dvg, this.rhs];
      if (this.prb) all.push(this.prb);
      for (const t of all) { gl.deleteTexture(t.t); gl.deleteFramebuffer(t.f); }
      gl.deleteTexture(this.maskTex);
    }
  }

  /* ---------------------------------------------------------------- */
  /*  Cadangan di prosesor                                            */
  /* ---------------------------------------------------------------- */

  class CPUFluid {
    constructor(aspect, opts) {
      this.kind = 'cpu'; this.aspect = aspect; this.time = 0;
      this.sh = Math.round(Math.sqrt(8200 / aspect)); this.sw = Math.round(this.sh * aspect);
      const n = this.n = (this.sw + 2) * (this.sh + 2), F = () => new Float32Array(n);
      this.u = F(); this.v = F(); this.u0 = F(); this.v0 = F(); this.p = F(); this.d = F();
      this.c = [F(), F(), F(), F()]; this.c0 = F(); this.m = new Uint8Array(n);
      this.cv = document.createElement('canvas'); this.cv.width = this.sw; this.cv.height = this.sh;
      this.cx = this.cv.getContext('2d'); this.img = this.cx.createImageData(this.sw, this.sh);
      this.set(opts || {});
    }
    id(i, j) { return i + j * (this.sw + 2); }
    set(opts) {
      this.o = Object.assign({}, DEFAULTS, opts); this.g = Object.assign({}, GRADE, this.o.grade);
      this.m.fill(0);
      const { sw, sh } = this, op = this.o.open;
      for (let i = 0; i < sw + 2; i++) { this.m[this.id(i, 0)] = op[2] ? 2 : 1; this.m[this.id(i, sh + 1)] = op[3] ? 2 : 1; }
      for (let j = 0; j < sh + 2; j++) { this.m[this.id(0, j)] = op[0] ? 2 : 1; this.m[this.id(sw + 1, j)] = op[1] ? 2 : 1; }
      if (this.o.mask) {
        const px = this.raster(this.o.mask, true);
        for (let j = 0; j < sh; j++) for (let i = 0; i < sw; i++) if (px[(i + (sh - 1 - j) * sw) * 4] > 127) this.m[this.id(i + 1, j + 1)] = 1;
      }
    }
    raster(fn, white) {
      const cv = document.createElement('canvas'); cv.width = this.sw; cv.height = this.sh;
      const c = cv.getContext('2d', { willReadFrequently: true });
      c.fillStyle = '#000'; c.fillRect(0, 0, this.sw, this.sh);
      if (white) c.fillStyle = c.strokeStyle = '#fff';
      fn(c, this.sw, this.sh);
      return c.getImageData(0, 0, this.sw, this.sh).data;
    }
    clear() { for (const a of [this.u, this.v, this.p, ...this.c]) a.fill(0); this.time = 0; }
    each(x, y, hx, hy, fn) {
      const s = this.sh;
      const i0 = Math.max(1, Math.floor((x - hx) * s) + 1), i1 = Math.min(this.sw, Math.ceil((x + hx) * s) + 1);
      const j0 = Math.max(1, Math.floor((y - hy) * s) + 1), j1 = Math.min(this.sh, Math.ceil((y + hy) * s) + 1);
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) fn(this.id(i, j), ((i - 0.5) / s - x) / hx, ((j - 0.5) / s - y) / hy);
    }
    push(x, y, vx, vy, r) {
      r = Math.max(r, 1.6 / this.sh);
      this.each(x, y, r, r, (k, a, b) => { const g = Math.exp(-(a * a + b * b) * 4.5); this.u[k] += vx * g; this.v[k] += vy * g; });
    }
    hold(x, y, hx, hy, vx, vy, w) {
      hx = Math.max(hx, 1.2 / this.sh);
      this.each(x, y, hx, hy, k => { this.u[k] += (vx - this.u[k]) * w; this.v[k] += (vy - this.v[k]) * w; });
    }
    ink(x, y, r, c, heat, max) {
      // Titik yang lebih kecil daripada satu kotak dilebarkan, lalu diredupkan sebanding.
      const lebar = Math.max(r, 1.5 / this.sh), redup = max ? Math.sqrt(r / lebar) : r / lebar; r = lebar;
      c = [c[0] * redup, c[1] * redup, c[2] * redup];
      this.each(x, y, r, r, (k, a, b) => {
        const g = Math.exp(-(a * a + b * b) * 4.5);
        for (let q = 0; q < 4; q++) { const val = (q < 3 ? c[q] : heat || 0) * g; this.c[q][k] = max ? Math.max(this.c[q][k], val) : this.c[q][k] + val; }
      });
    }
    paint(fn, gain) {
      const px = this.raster(fn), { sw, sh } = this; gain = (gain || 1) / 255;
      for (let j = 0; j < sh; j++) for (let i = 0; i < sw; i++) for (let q = 0; q < 3; q++)
        this.c[q][this.id(i + 1, j + 1)] = px[(i + (sh - 1 - j) * sw) * 4 + q] * gain;
    }
    ghosts(a, mode) { // 0: skalar, 1: kecepatan x, 2: kecepatan y, 3: tekanan
      const { sw, sh, m } = this, W = sw + 2;
      const f = (g, n, normal) => { a[g] = m[g] === 2 ? (mode === 3 ? 0 : a[n]) : (mode === 3 || mode === 0 ? a[n] : (normal ? -a[n] : a[n])); };
      for (let i = 1; i <= sw; i++) { f(i, i + W, mode === 2); f(i + (sh + 1) * W, i + sh * W, mode === 2); }
      for (let j = 1; j <= sh; j++) { f(j * W, 1 + j * W, mode === 1); f(sw + 1 + j * W, sw + j * W, mode === 1); }
    }
    advect(dst, src, u, v, dt, mul, scalar) {
      const { sw, sh, m } = this, W = sw + 2, s = dt * sh;
      for (let j = 1; j <= sh; j++) for (let i = 1; i <= sw; i++) {
        const k = i + j * W; if (m[k] === 1) { dst[k] = 0; continue; }
        let x = i - s * u[k], y = j - s * v[k];
        if (scalar && (x < 0.5 || y < 0.5 || x > sw + 0.5 || y > sh + 0.5)) { dst[k] = 0; continue; }
        x = Math.min(sw + 0.5, Math.max(0.5, x)); y = Math.min(sh + 0.5, Math.max(0.5, y));
        const a = x | 0, b = y | 0, fx = x - a, fy = y - b, q = a + b * W;
        dst[k] = mul * ((1 - fy) * ((1 - fx) * src[q] + fx * src[q + 1]) + fy * ((1 - fx) * src[q + W] + fx * src[q + W + 1]));
      }
    }
    step(dt) {
      const { sw, sh, m, o } = this, W = sw + 2; let t; this.time += dt;
      this.ghosts(this.u, 1); this.ghosts(this.v, 2);
      if (!o.mati.arus) {
        this.advect(this.u0, this.u, this.u, this.v, dt, 1); this.advect(this.v0, this.v, this.u, this.v, dt, 1);
        t = this.u; this.u = this.u0; this.u0 = t; t = this.v; this.v = this.v0; this.v0 = t;
      }
      const h = this.c[3];
      if (!o.mati.gaya && (o.buoy[0] || o.buoy[1])) for (let k = 0; k < this.n; k++) { this.u[k] += dt * o.buoy[0] * h[k]; this.v[k] += dt * o.buoy[1] * h[k]; }
      const q = dt * sh * sh, a1 = o.visc * q, a2 = (o.visc2 == null ? o.visc : o.visc2) * q;
      if (!o.mati.kental && Math.max(a1, a2) > 1e-4) {
        for (const [x, b, mode] of [[this.u, this.u0, 1], [this.v, this.v0, 2]]) {
          b.set(x);
          for (let it = 0; it < 14; it++) {
            this.ghosts(x, mode);
            for (let j = 1; j <= sh; j++) for (let i = 1; i <= sw; i++) {
              const k = i + j * W; if (m[k] === 1) { x[k] = 0; continue; }
              const a = (o.split === 1 && i > sw / 2) || (o.split === 2 && j < sh / 2) ? a2 : a1;
              x[k] = (b[k] + a * (x[k - 1] + x[k + 1] + x[k - W] + x[k + W])) / (1 + 4 * a);
            }
          }
        }
      }
      this.ghosts(this.u, 1); this.ghosts(this.v, 2);
      const { u, v, p, d } = this;
      const at = (a, n, me) => (m[n] === 1 ? -me : a[n]);
      for (let j = 1; j <= sh; j++) for (let i = 1; i <= sw; i++) {
        const k = i + j * W;
        d[k] = m[k] === 1 ? 0 : 0.5 * (at(u, k + 1, u[k]) - at(u, k - 1, u[k]) + at(v, k + W, v[k]) - at(v, k - W, v[k]));
      }
      const pr = (n, me) => (m[n] === 1 ? me : m[n] === 2 ? 0 : p[n]);
      if (!o.mati.tekanan) for (let it = 0; it < 22; it++) for (let j = 1; j <= sh; j++) for (let i = 1; i <= sw; i++) {
        const k = i + j * W; if (m[k] === 1) continue; const me = p[k];
        p[k] = me + 1.6 * ((pr(k - 1, me) + pr(k + 1, me) + pr(k - W, me) + pr(k + W, me) - d[k]) * 0.25 - me);
      }
      if (!o.mati.tekanan) for (let j = 1; j <= sh; j++) for (let i = 1; i <= sw; i++) {
        const k = i + j * W; if (m[k] === 1) { u[k] = v[k] = 0; continue; } const me = p[k];
        u[k] -= 0.5 * (pr(k + 1, me) - pr(k - 1, me)); v[k] -= 0.5 * (pr(k + W, me) - pr(k - W, me));
      }
      for (let c = 0; c < 4; c++) {
        this.ghosts(this.c[c], 0);
        this.advect(this.c0, this.c[c], u, v, dt, Math.exp(-(c < 3 ? o.fade : o.heatFade) * dt), true);
        t = this.c[c]; this.c[c] = this.c0; this.c0 = t;
      }
    }
    draw(ctx, W, H, cellPx) {
      const { sw, sh, g } = this, d = this.img.data;
      for (let j = 0; j < sh; j++) for (let i = 0; i < sw; i++) {
        const k = this.id(i + 1, j + 1), o = (i + (sh - 1 - j) * sw) * 4, f = j / sh;
        for (let q = 0; q < 3; q++) d[o + q] = 255 * (g.bgA[q] * (1 - f) + g.bgB[q] * f + 1 - Math.exp(-this.c[q][k] * g.expo * 1.3));
        if (g.pres) { const P = Math.max(-1, Math.min(1, this.p[k] * g.pres * 60 / sh)); d[o] += 255 * (P > 0 ? 0.8 * P : -0.08 * P); d[o + 1] += 255 * 0.28 * Math.abs(P); d[o + 2] += 255 * (P > 0 ? 0.16 * P : -0.85 * P); }
        d[o + 3] = 255;
      }
      this.cx.putImageData(this.img, 0, 0);
      ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
      if (cellPx) {
        const nx = Math.ceil(W / cellPx), ny = Math.ceil(H / cellPx);
        const t = this.small || (this.small = document.createElement('canvas')); t.width = nx; t.height = ny;
        const tc = t.getContext('2d'); tc.drawImage(this.cv, 0, 0, sw * nx * cellPx / W, sh * ny * cellPx / H, 0, 0, nx, ny);
        ctx.imageSmoothingEnabled = false; ctx.drawImage(t, 0, H - ny * cellPx, nx * cellPx, ny * cellPx);
        ctx.imageSmoothingEnabled = true; ctx.fillStyle = 'rgba(150,180,200,.18)';
        for (let x = 0; x < W; x += cellPx) ctx.fillRect(x, 0, 1, H);
        for (let y = H; y > 0; y -= cellPx) ctx.fillRect(0, y, W, 1);
      } else ctx.drawImage(this.cv, 0, 0, W, H);
    }
    probe(nx, ny) {
      const out = new Float32Array(nx * ny * 2);
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        const k = this.id(1 + Math.floor((i + 0.5) / nx * this.sw), 1 + Math.floor((j + 0.5) / ny * this.sh));
        out[(i + j * nx) * 2] = this.u[k]; out[(i + j * nx) * 2 + 1] = this.v[k];
      }
      return out;
    }
    peek(x, y) {
      const k = this.id(1 + Math.min(this.sw - 1, Math.max(0, Math.floor(x * this.sh))), 1 + Math.min(this.sh - 1, Math.max(0, Math.floor(y * this.sh))));
      return [this.u[k], this.v[k]];
    }
    dispose() {}
  }

  window.Fluid = {
    Engine,
    create(aspect, opts) { return Engine.init() ? new GLFluid(aspect, opts) : new CPUFluid(aspect, opts); }
  };
})();

/* Velaris — fundo animado em WebGL (ruído simplex, mistura de cores, vinheta e granulação).
   Versão em JavaScript puro do componente React "Velaris" (mesmo shader), para este site estático.

   Uso no HTML:
     <section data-velaris> … </section>
   Opções (atributos opcionais):
     data-velaris-speed="2"   velocidade da animação
     data-velaris-grain="0.3" intensidade da granulação
   O elemento ganha um <canvas> de fundo; o conteúdo continua por cima.

   Paleta padrão tirada da imagem de referência (preto quente → marrom → laranja queimado). */
(() => {
  const PALETA = {
    bg: '#070000',
    colors: ['#653719', '#a45428', '#38210f', '#cd7240']
  };

  const VERT = `
attribute vec2 position;
varying vec2 vUv;
void main() {
  vUv = position * 0.5 + 0.5;
  gl_Position = vec4(position, 0.0, 1.0);
}`;

  const FRAG = `
precision highp float;
varying vec2 vUv;

uniform vec2  u_resolution;
uniform float u_time;
uniform float u_grain;
uniform vec3  u_colors[4];
uniform vec3  u_bg;

vec3 permute(vec3 x) { return mod(((x*34.0)+1.0)*x, 289.0); }

float snoise(vec2 v){
  const vec4 C = vec4(0.211324865405187, 0.366025403784439,
           -0.577350269189626, 0.024390243902439);
  vec2 i  = floor(v + dot(v, C.yy) );
  vec2 x0 = v -   i + dot(i, C.xx);
  vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec4 x12 = x0.xyxy + C.xxzz;
  x12.xy -= i1;
  i = mod(i, 289.0);
  vec3 p = permute( permute( i.y + vec3(0.0, i1.y, 1.0 ))
  + i.x + vec3(0.0, i1.x, 1.0 ));
  vec3 m = max(0.5 - vec3(dot(x0,x0), dot(x12.xy,x12.xy),
    dot(x12.zw,x12.zw)), 0.0);
  m = m*m ;
  m = m*m ;
  vec3 x = 2.0 * fract(p * C.www) - 1.0;
  vec3 h = abs(x) - 0.5;
  vec3 ox = floor(x + 0.5);
  vec3 a0 = x - ox;
  m *= 1.79284291400159 - 0.85373472095314 * ( a0*a0 + h*h );
  vec3 g;
  g.x  = a0.x  * x0.x  + h.x  * x0.y;
  g.yz = a0.yz * x12.xz + h.yz * x12.yw;
  return 130.0 * dot(m, g);
}

void main() {
  vec2 uv = vUv;
  float ratio = u_resolution.x / u_resolution.y;
  vec2 p = uv - 0.5;
  p.x *= ratio;

  float t = u_time * 0.1;

  float n1 = snoise(p * 0.4 + vec2(t * 0.2, -t * 0.3));
  float n2 = snoise(p * 0.55 + vec2(-t * 0.15, t * 0.25) + n1 * 0.25);
  float n3 = snoise(p * 0.75 + vec2(t * 0.1, -t * 0.2) + n2 * 0.2);

  vec3 col = u_bg;

  float dist = length(p) * 1.5;
  float vignette = 1.0 - smoothstep(0.3, 1.2, dist);

  col = mix(col, u_colors[0], smoothstep(-0.2, 0.5, n1) * 0.85);
  col = mix(col, u_colors[1], smoothstep(-0.1, 0.6, n2) * 0.7);
  col = mix(col, u_colors[2], smoothstep(-0.3, 0.4, n3) * 0.6);
  col = mix(col, u_colors[3], smoothstep(0.0, 0.7, n1 * n2) * 0.5);

  float glow = smoothstep(0.8, 0.0, dist) * 0.3;
  col += u_colors[1] * glow;

  col = mix(col * 0.2, col, vignette);

  float grain = fract(sin(dot(uv, vec2(12.9898, 78.233))) * 43758.5453 + u_time);
  col += (grain - 0.5) * u_grain * 0.1;

  gl_FragColor = vec4(col, 1.0);
}`;

  const hexToRgb = hex => {
    const h = hex.replace('#', '');
    return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
  };

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  function mount(el, opts = {}) {
    const bg = opts.bg || PALETA.bg;
    const colors = (opts.colors || PALETA.colors).slice(0, 4);
    const speed = opts.speed ?? 2.0;
    const grain = opts.grain ?? 0.3;

    // fundo de reserva (sem WebGL ou antes do primeiro quadro): o mesmo degradê, em CSS
    el.classList.add('velaris');
    el.style.setProperty('--velaris-bg', bg);
    el.style.setProperty('--velaris-c1', colors[1]);
    el.style.setProperty('--velaris-c3', colors[3]);

    const canvas = document.createElement('canvas');
    canvas.className = 'velaris__canvas';
    canvas.setAttribute('aria-hidden', 'true');
    const gl = canvas.getContext('webgl', { antialias: false, premultipliedAlpha: false });
    if (!gl) return null;

    const shader = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn('Velaris:', gl.getShaderInfoLog(s)); return null; }
      return s;
    };
    const vs = shader(gl.VERTEX_SHADER, VERT), fs = shader(gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return null;
    const program = gl.createProgram();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
    gl.useProgram(program);

    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const pos = gl.getAttribLocation(program, 'position');
    gl.enableVertexAttribArray(pos);
    gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0);

    const loc = n => gl.getUniformLocation(program, n);
    const u = { res: loc('u_resolution'), time: loc('u_time'), grain: loc('u_grain'), colors: loc('u_colors'), bg: loc('u_bg') };
    // cores e granulação não mudam: envia uma vez só
    gl.uniform1f(u.grain, grain);
    gl.uniform3f(u.bg, ...hexToRgb(bg));
    gl.uniform3fv(u.colors, new Float32Array(colors.flatMap(hexToRgb)));

    el.prepend(canvas);

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(el.clientWidth * dpr));
      canvas.height = Math.max(1, Math.round(el.clientHeight * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(u.res, canvas.width, canvas.height);
      if (!running) draw(lastT);
    };

    let raf = 0, running = false, visible = false, lastT = 0;
    const draw = t => {
      lastT = t;
      gl.uniform1f(u.time, t * 0.001 * speed);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    const loop = t => { draw(t); raf = requestAnimationFrame(loop); };
    const start = () => { if (running || reduce.matches) return; running = true; raf = requestAnimationFrame(loop); };
    const stop = () => { running = false; cancelAnimationFrame(raf); };
    const sync = () => {
      if (visible && !document.hidden && !reduce.matches) start(); else stop();
      // movimento reduzido: um quadro parado, sem animação
      if (reduce.matches) draw(8000);
    };

    new ResizeObserver(resize).observe(el);
    resize();
    draw(8000);
    canvas.classList.add('is-ready');

    // só anima quando a seção está na tela e a aba está visível
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; sync(); }, { rootMargin: '100px' }).observe(el);
    document.addEventListener('visibilitychange', sync);
    reduce.addEventListener ? reduce.addEventListener('change', sync) : reduce.addListener(sync);
    return { start, stop };
  }

  window.NPVelaris = { mount, PALETA };
  document.querySelectorAll('[data-velaris]').forEach(el => mount(el, {
    speed: el.dataset.velarisSpeed ? +el.dataset.velarisSpeed : undefined,
    grain: el.dataset.velarisGrain ? +el.dataset.velarisGrain : undefined
  }));
})();

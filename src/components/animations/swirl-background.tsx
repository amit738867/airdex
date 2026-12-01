'use client';

import React, { useEffect, useRef } from 'react';

interface SwirlBackgroundProps {
  className?: string;
  speed?: number;
}

export function SwirlBackground({ className = "", speed = 0.00022 }: SwirlBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext('webgl', { antialias: false, powerPreference: 'high-performance' });
    if (!gl) return;

    // Fullscreen quad vertex shader
    const vsSource = `
      attribute vec2 a_pos;
      void main() {
        gl_Position = vec4(a_pos, 0.0, 1.0);
      }
    `;

    // High performance procedural Soft Swirl Blend Fragment Shader
    // Colors: Subtle pastel peach/coral, soft sky mist, and airy cream silk
    const fsSource = `
      precision highp float;
      uniform vec2 u_resolution;
      uniform float u_time;
      uniform vec2 u_mouse;

      // Simplex-style smooth noise
      vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
      vec2 mod289(vec2 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
      vec3 permute(vec3 x) { return mod289(((x*34.0)+1.0)*x); }

      float snoise(vec2 v) {
        const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
        vec2 i  = floor(v + dot(v, C.yy));
        vec2 x0 = v - i + dot(i, C.xx);
        vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
        vec4 x12 = x0.xyxy + C.xxzz;
        x12.xy -= i1;
        i = mod289(i);
        vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
        vec3 m = max(0.5 - vec3(dot(x0,x0), dot(x12.xy,x12.xy), dot(x12.zw,x12.zw)), 0.0);
        m = m*m;
        m = m*m;
        vec3 x = 2.0 * fract(p * C.www) - 1.0;
        vec3 h = abs(x) - 0.5;
        vec3 ox = floor(x + 0.5);
        vec3 a0 = x - ox;
        m *= 1.79284291400159 - 0.85373472095314 * (a0*a0 + h*h);
        vec3 g;
        g.x = a0.x * x0.x + h.x * x0.y;
        g.yz = a0.yz * x12.xz + h.yz * x12.yw;
        return 130.0 * dot(m, g);
      }

      void main() {
        vec2 st = (gl_FragCoord.xy - 0.5 * u_resolution.xy) / min(u_resolution.x, u_resolution.y);

        // Radial coordinates for gentle spiral swirl motion
        float r = length(st);
        float a = atan(st.y, st.x);

        // Slow, elegant fluid twist
        float twist = 2.6;
        float angle = a + twist / (r + 0.35) - u_time * 0.22;

        vec2 p = vec2(cos(angle), sin(angle)) * r;

        // Smooth domain warping
        float q1 = snoise(p * 1.8 + vec2(u_time * 0.08, -u_time * 0.05));
        float q2 = snoise(p * 2.2 - vec2(u_time * 0.06, u_time * 0.09));
        vec2 warped = p + vec2(q1, q2) * 0.35;

        float n = snoise(warped * 2.6 + vec2(0.0, u_time * 0.04));
        float highlight = snoise(warped * 4.2 - u_time * 0.1);

        // Very Light, Airy, Soft Pastel Palette:
        // Soft Light Peach/Coral: #f7a89e
        // Warm Cream Silk / Alabaster: #fcf6f4
        // Light Pastel Sky Blue: #89bfe8
        // Soft Ice Azure: #bce1f7
        // Pure Whispering Silk: #fffbfa
        vec3 colSoftCoral = vec3(0.97, 0.76, 0.72);
        vec3 colWarmCream  = vec3(0.99, 0.96, 0.95);
        vec3 colSoftBlue   = vec3(0.68, 0.82, 0.94);
        vec3 colIceCyan    = vec3(0.82, 0.92, 0.98);
        vec3 colSilkWhite  = vec3(1.00, 0.98, 0.98);

        // Gentle blending transitions
        float t1 = smoothstep(-0.5, 0.5, n);
        float blueMask = smoothstep(0.55, 0.08, r) * smoothstep(-0.3, 0.4, q2);

        vec3 base = mix(colSoftCoral, colWarmCream, t1);
        base = mix(base, colSilkWhite, smoothstep(0.1, 0.7, n));
        vec3 blueFold = mix(colSoftBlue, colIceCyan, highlight * 0.5 + 0.5);

        vec3 finalCol = mix(base, blueFold, blueMask * 0.65);

        // Soft, luminous silk gleam
        float sheen = pow(max(0.0, highlight), 2.5) * 0.22;
        finalCol += sheen * vec3(1.0, 0.99, 0.98);

        gl_FragColor = vec4(finalCol, 1.0);
      }
    `;

    function createShader(gl: WebGLRenderingContext, type: number, source: string) {
      const shader = gl.createShader(type);
      if (!shader) return null;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        gl.deleteShader(shader);
        return null;
      }
      return shader;
    }

    const vs = createShader(gl, gl.VERTEX_SHADER, vsSource);
    const fs = createShader(gl, gl.FRAGMENT_SHADER, fsSource);
    if (!vs || !fs) return;

    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    gl.useProgram(program);

    const posBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
      -1, -1,
       1, -1,
      -1,  1,
      -1,  1,
       1, -1,
       1,  1,
    ]), gl.STATIC_DRAW);

    const aPos = gl.getAttribLocation(program, 'a_pos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const uRes = gl.getUniformLocation(program, 'u_resolution');
    const uTime = gl.getUniformLocation(program, 'u_time');

    const startTime = performance.now();

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.floor(window.innerWidth * dpr);
      const h = Math.floor(window.innerHeight * dpr);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
    };
    window.addEventListener('resize', resize);
    resize();

    const render = () => {
      const elapsed = (performance.now() - startTime) * speed;
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, elapsed);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      animRef.current = requestAnimationFrame(render);
    };
    render();

    return () => {
      window.removeEventListener('resize', resize);
      cancelAnimationFrame(animRef.current);
    };
  }, [speed]);

  return (
    <canvas
      ref={canvasRef}
      className={`fixed inset-0 w-full h-full pointer-events-none -z-10 ${className}`}
    />
  );
}


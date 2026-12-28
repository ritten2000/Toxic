import { Data3DTexture, LinearFilter, MathUtils, NormalBlending, RedFormat, RepeatWrapping, ShaderMaterial, type Color, type IUniform, type Vector3 } from 'three';

export interface SmokeUniforms {
  [name: string]: IUniform;
  uTime: IUniform<number>;
  /** Light of the sky and of the sun, and the direction towards the sun. */
  uLight: IUniform<Color>;
  uSun: IUniform<Color>;
  uSunward: IUniform<Vector3>;
  /** Samples through each puff. */
  uSteps: IUniform<number>;
}

/** Tileable billows: inverted cellular noise in two sizes, 0 is a gap and 1 the heart of a billow. */
function billows(): Data3DTexture {
  const size = 32;
  const data = new Uint8Array(size ** 3);
  let seed = 4711;
  const random = (): number => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const octave = (cells: number): ((x: number, y: number, z: number) => number) => {
    const points = Float32Array.from({ length: cells ** 3 * 3 }, random);
    const wrap = (i: number): number => (i + cells) % cells;
    return (x, y, z) => {
      const [ix, iy, iz] = [Math.floor(x * cells), Math.floor(y * cells), Math.floor(z * cells)];
      let best = 2;
      for (let a = -1; a <= 1; a++) {
        for (let b = -1; b <= 1; b++) {
          for (let c = -1; c <= 1; c++) {
            const o = (wrap(iz + c) * cells * cells + wrap(iy + b) * cells + wrap(ix + a)) * 3;
            const dx = ix + a + points[o]! - x * cells;
            const dy = iy + b + points[o + 1]! - y * cells;
            const dz = iz + c + points[o + 2]! - z * cells;
            best = Math.min(best, dx * dx + dy * dy + dz * dz);
          }
        }
      }
      return 1 - Math.min(1, Math.sqrt(best));
    };
  };
  const coarse = octave(4);
  const fine = octave(9);
  for (let z = 0, o = 0; z < size; z++) {
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++, o++) {
        const [u, v, w] = [(x + 0.5) / size, (y + 0.5) / size, (z + 0.5) / size];
        data[o] = 255 * MathUtils.clamp(coarse(u, v, w) * 0.72 + fine(u, v, w) * 0.42, 0, 1);
      }
    }
  }
  const t = new Data3DTexture(data, size, size, size);
  t.format = RedFormat;
  t.unpackAlignment = 1;
  t.minFilter = t.magFilter = LinearFilter;
  t.wrapS = t.wrapT = t.wrapR = RepeatWrapping;
  t.needsUpdate = true;
  return t;
}

/**
 * Smoke with real volume. Every particle is a ball of billowing density; the fragment shader walks through it along the view
 * ray, adding up light from the sky and from the sun, which fades the deeper it has to come through the smoke. The records
 * are those of ParticlePool: the growth field is metres per square root of a second.
 */
export function volumeSmokeMaterial(uniforms: SmokeUniforms, common: string): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: { ...uniforms, uBillows: { value: billows() } },
    transparent: true, depthWrite: false, blending: NormalBlending,
    vertexShader: /* glsl */ `
      ${common}
      varying vec3 vWorld;
      flat varying vec4 vBall;   // centre and radius
      flat varying vec4 vTint;   // colour and density
      flat varying vec4 vFlow;   // offset in the noise, height of the ground
      void main() {
        float age = uTime - iSpawn.w;
        float k = age / iMotion.w;
        vWorld = vec3(0.0);
        vBall = vTint = vFlow = vec4(0.0);
        if (k < 0.0 || k >= 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
        float seed = fract(iSpawn.w * 43.7 + iSpawn.x * 3.1);
        const float DRAG = 1.7;
        float travel = (1.0 - exp(-DRAG * age)) / DRAG;
        float run = length(iMotion.xz) * travel;
        float radius = iShape.x + iShape.y * sqrt(age);
        vec3 c = iSpawn.xyz + iMotion.xyz * travel;
        // Warm smoke rises slowly and drifts with the wind.
        c.y += iShape.w * run + 0.22 * age;
        c.xz += vec2(1.9, 1.1) * age * age / (1.8 + age);
        float ground = iShape.z + iShape.w * run;
        c.y = max(c.y, ground + radius * 0.45);
        vec4 view = viewMatrix * vec4(c, 1.0);
        float near = smoothstep(radius * 0.9 + 0.3, radius * 2.0 + 1.6, -view.z);
        // The same smoke in a bigger ball is thinner.
        float thin = min(1.0, 1.6 * iShape.x / radius + 0.34);
        vTint = vec4(iLook.rgb, iLook.a * near * smoothstep(0.0, 0.06, k) * (1.0 - k) * (1.0 - k * 0.5) * thin);
        if (vTint.a < 0.004) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
        vBall = vec4(c, radius);
        vFlow = vec4(seed * 7.0, seed * 3.0 - age * 0.09, seed * 11.0, ground);
        // Seen in perspective a ball is a little wider than its radius.
        float reach = length(view.xyz);
        // Square to the line of sight, also at the edge of the screen, where a flat card would cut the ball.
        vec3 sight = view.xyz / reach;
        vec3 across = normalize(cross(sight, vec3(0.0, 1.0, 0.0)));
        view.xyz += (across * position.x + cross(across, sight) * position.y) * radius * min(1.6, reach / sqrt(max(reach * reach - radius * radius, 0.01)));
        // Drawn on the near side of the ball, or the road would cut the front half off in a straight line.
        view.xyz *= max(reach - radius, reach * 0.3) / reach;
        vWorld = (inverse(viewMatrix) * view).xyz;
        gl_Position = projectionMatrix * view;
      }`,
    fragmentShader: /* glsl */ `
      precision highp sampler3D;
      uniform sampler3D uBillows;
      uniform vec3 uLight, uSun, uSunward;
      uniform float uSteps;
      varying vec3 vWorld;
      flat varying vec4 vBall, vTint, vFlow;
      void main() {
        vec3 dir = normalize(vWorld - cameraPosition);
        vec3 from = cameraPosition - vBall.xyz;
        float b = dot(from, dir);
        float h = b * b - dot(from, from) + vBall.w * vBall.w;
        if (h <= 0.0) discard;
        h = sqrt(h);
        float enter = max(0.0, -b - h);
        float len = (-b + h - enter) / uSteps;
        // A different start per pixel turns bands into fine grain.
        float dither = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
        float unit = len / vBall.w;
        float clear = 1.0;
        vec3 sum = vec3(0.0);
        // Smoke in front of the sun glows at its thin edges.
        float glow = 0.75 + 1.6 * pow(max(dot(dir, uSunward), 0.0), 6.0);
        for (int i = 0; i < 16; i++) {
          if (float(i) >= uSteps || clear < 0.03) break;
          vec3 p = from + dir * (enter + (float(i) + dither) * len);
          vec3 q = p / vBall.w;
          float body = 1.0 - dot(q, q);
          float n = texture(uBillows, q * 0.36 + vFlow.xyz).r;
          float density = smoothstep(0.12, 0.72, body * 1.1 + n * 1.25 - 0.74);
          // Soft where it meets the road.
          density *= smoothstep(-0.03, 0.35, p.y + vBall.y - vFlow.w);
          if (density < 0.01) continue;
          float take = 1.0 - exp(-density * vTint.a * unit * 8.0);
          // Depth of smoke between this point and the sun, from its place in the ball.
          float side = dot(q, uSunward);
          float toSun = sqrt(max(0.0, side * side + body)) - side;
          float lit = exp(-toSun * (0.5 + 2.2 * vTint.a) * (0.45 + 0.9 * density));
          vec3 light = uLight * (0.62 + 0.38 * smoothstep(-0.9, 0.7, q.y)) + uSun * lit * glow;
          sum += clear * take * light;
          clear *= 1.0 - take;
        }
        float a = 1.0 - clear;
        if (a < 0.004) discard;
        gl_FragColor = vec4(vTint.rgb * sum / a, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

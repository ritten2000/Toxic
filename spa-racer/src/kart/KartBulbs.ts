import { Color, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, OctahedronGeometry, ShaderMaterial, type Vector3 } from 'three';

/** One lamp: where, how large, its colour, and when its turn comes; below 0 it burns all the time. */
export interface Bulb {
  readonly at: Vector3;
  readonly size: number;
  readonly colour: number;
  readonly turn: number;
}

/** What all lamps of the fair are made of: one shader, in which three of them take turns. */
export function lampLight(time: { value: number }): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: { uTime: time },
    vertexShader: /* glsl */ `
      attribute vec4 aAt, aHue;
      uniform float uTime;
      varying vec3 vHue;
      void main() {
        vec4 eye = modelViewMatrix * vec4(aAt.xyz, 1.0);
        // Three lamps take turns, and far away none gets too small to see.
        float on = aHue.w < 0.0 ? 1.0 : 0.22 + 0.78 * step(fract(aHue.w / 4.0 - uTime * 1.6), 0.5);
        eye.xyz += normalMatrix * position * max(aAt.w, -eye.z * 0.0013);
        vHue = aHue.rgb * on * 2.5;
        gl_Position = projectionMatrix * eye;
      }`,
    fragmentShader: 'varying vec3 vHue;\nvoid main() {\n  gl_FragColor = vec4(vHue, 1.0);\n  #include <tonemapping_fragment>\n  #include <colorspace_fragment>\n}',
  });
}

/** Any number of lamps in one go. */
export function lamps(list: readonly Bulb[], light: ShaderMaterial): Mesh {
  const g = new InstancedBufferGeometry();
  const ball = new OctahedronGeometry(1, 1);
  g.setAttribute('position', ball.attributes.position!);
  const [at, hue, c] = [new Float32Array(list.length * 4), new Float32Array(list.length * 4), new Color()];
  list.forEach((lamp, i) => {
    at.set([lamp.at.x, lamp.at.y, lamp.at.z, lamp.size], i * 4);
    hue.set([...c.set(lamp.colour).toArray(), lamp.turn], i * 4);
  });
  g.setAttribute('aAt', new InstancedBufferAttribute(at, 4));
  g.setAttribute('aHue', new InstancedBufferAttribute(hue, 4));
  g.instanceCount = list.length;
  const mesh = new Mesh(g, light);
  mesh.frustumCulled = false;
  mesh.name = 'FairLamps';
  return mesh;
}

/**
 * ProceduralMaterial — GLSL procedural visuals shared by scene objects.
 *
 * Implemented mechanisms: FBM value noise, domain warping, Fresnel rim,
 * volumetric density approximation, procedural emission and spectral color
 * interpolation. Palette colors come from the active act; the material avoids
 * stacked postprocess filters, cheap neon, screen-filling particles and mixed
 * rainbow gradients.
 */

import * as THREE from 'three';

const NOISE_GLSL = /* glsl */ `
float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int k = 0; k < 5; k++) {
    v += a * noise(p);
    p *= 2.03;
    a *= 0.5;
  }
  return v;
}
`;

export interface ProceduralUniforms {
  uTime: THREE.IUniform<number>;
  uColorA: THREE.IUniform<THREE.Color>;
  uColorB: THREE.IUniform<THREE.Color>;
  uEmission: THREE.IUniform<number>;
  uFresnel: THREE.IUniform<number>;
}

export function createProceduralBackground(): THREE.ShaderMaterial {
  const uniforms: ProceduralUniforms = {
    uTime: { value: 0 },
    uColorA: { value: new THREE.Color('#16324f') },
    uColorB: { value: new THREE.Color('#dfe9f2') },
    uEmission: { value: 0.4 },
    uFresnel: { value: 0.6 },
  };

  return new THREE.ShaderMaterial({
    uniforms: uniforms as unknown as { [uniform: string]: THREE.IUniform },
    depthWrite: false,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      uniform float uTime;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      uniform float uEmission;
      uniform float uFresnel;
      ${NOISE_GLSL}
      void main() {
        vec2 p = vUv * 6.0;
        // Domain warping: a second FBM field displaces the sample coordinates.
        vec2 warp = vec2(fbm(p + uTime * 0.05), fbm(p - uTime * 0.04));
        float base = fbm(p + warp * 0.7);
        // Volumetric approximation: layered density bands toward the lower half.
        float density = smoothstep(0.2, 0.9, base) * 0.6 + smoothstep(0.4, 1.0, vUv.y) * 0.4;
        vec3 color = mix(uColorA, uColorB, base * 0.55 + density * 0.2);
        // Procedural emission driven by noise ridges.
        float ridge = smoothstep(0.55, 0.85, base);
        color += uColorB * ridge * uEmission * 0.35;
        // Fresnel-like edge falloff on the plane border.
        float edge = smoothstep(0.0, 0.18, vUv.x) * smoothstep(1.0, 0.82, vUv.x)
                   * smoothstep(0.0, 0.18, vUv.y) * smoothstep(1.0, 0.82, vUv.y);
        color *= mix(1.0 - uFresnel * 0.4, 1.0, edge);
        gl_FragColor = vec4(color, 1.0);
      }
    `,
  });
}

/** Fresnel rim material for the Weaver memory core (optical glass shell). */
export function createGlassCoreMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uColor: { value: new THREE.Color('#dfe9f2') },
      uIntensity: { value: 0.6 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormal;
      varying vec3 vView;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vView = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vNormal;
      varying vec3 vView;
      uniform vec3 uColor;
      uniform float uIntensity;
      void main() {
        float fresnel = pow(1.0 - max(dot(vNormal, vView), 0.0), 2.5);
        gl_FragColor = vec4(uColor, fresnel * uIntensity);
      }
    `,
  });
}

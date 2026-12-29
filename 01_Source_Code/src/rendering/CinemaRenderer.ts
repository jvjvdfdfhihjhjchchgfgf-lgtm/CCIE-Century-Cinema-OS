/**
 * CinemaRenderer — Three.js WebGL2 scene graph for the causal cinema.
 *
 * Owns the single renderer and camera (arbitration: no other module writes the
 * camera directly). Scene objects: background procedural nebula, matter bodies,
 * energy nodes, life flocks, causal energy threads and the abstract Weaver
 * memory core. If WebGL2 is unavailable a graceful fallback message is shown.
 */

import * as THREE from 'three';
import type { Simulator } from '../core/Simulator';
import { createProceduralBackground, createGlassCoreMaterial } from './ProceduralMaterial';
import { buildActGroup } from '../scenes/ActScenes';
import { PALETTES, type PaletteId } from '../config/defaults';

const MAX_POINTS = 1200;
const MAX_THREADS = 128;

export class CinemaRenderer {
  private container: HTMLDivElement;
  private renderer: THREE.WebGLRenderer | null = null;
  private scene: THREE.Scene | null = null;
  private camera: THREE.PerspectiveCamera | null = null;
  private background: THREE.Mesh | null = null;
  private bgMaterial: THREE.ShaderMaterial | null = null;
  private matter: THREE.Points | null = null;
  private energy: THREE.Points | null = null;
  private life: THREE.Points | null = null;
  private threads: THREE.LineSegments | null = null;
  private weaver: THREE.Group | null = null;
  private coreMaterial: THREE.ShaderMaterial | null = null;
  private actGroup: THREE.Group | null = null;
  private currentAct = -1;
  private fallbackShown = false;

  constructor(container: HTMLElement) {
    this.container = container as HTMLDivElement;
  }

  init(sim: Simulator): void {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) {
      this.showFallback();
      return;
    }

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, context: gl });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, sim.config.pixelRatio));
    this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#04050a');
    this.camera = new THREE.PerspectiveCamera(55, this.container.clientWidth / this.container.clientHeight, 0.1, 200);
    this.camera.position.set(0, 2, 10);

    this.bgMaterial = createProceduralBackground();
    this.background = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), this.bgMaterial);
    this.background.position.z = -18;
    this.scene.add(this.background);

    this.matter = this.makePoints(0x9aa7c7, 0.06);
    this.energy = this.makePoints(0xc98f3a, 0.09);
    this.life = this.makePoints(0x7fc9a8, 0.07);
    this.scene.add(this.matter, this.energy, this.life);

    const threadGeo = new THREE.BufferGeometry();
    threadGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MAX_THREADS * 6), 3));
    this.threads = new THREE.LineSegments(
      threadGeo,
      new THREE.LineBasicMaterial({ color: 0x6a5fb8, transparent: true, opacity: 0.5 }),
    );
    this.scene.add(this.threads);

    this.weaver = new THREE.Group();
    this.coreMaterial = createGlassCoreMaterial();
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.55, 32, 24), this.coreMaterial);
    const fibers = this.makeFibers();
    this.weaver.add(core, fibers);
    this.scene.add(this.weaver);

    this.actGroup = buildActGroup(sim.state.narrative.actIndex);
    this.currentAct = sim.state.narrative.actIndex;
    this.scene.add(this.actGroup);

    this.resize();
  }

  private makePoints(color: number, size: number): THREE.Points {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MAX_POINTS * 3), 3));
    const mat = new THREE.PointsMaterial({ color, size, transparent: true, opacity: 0.85, sizeAttenuation: true });
    return new THREE.Points(geo, mat);
  }

  private makeFibers(): THREE.LineSegments {
    const positions: number[] = [];
    for (let i = 0; i < 40; i++) {
      const a = new THREE.Vector3().randomDirection().multiplyScalar(0.55);
      const b = new THREE.Vector3().randomDirection().multiplyScalar(0.8);
      positions.push(a.x, a.y, a.z, b.x, b.y, b.z);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(positions), 3));
    return new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0xc9a24a, transparent: true, opacity: 0.7 }));
  }

  render(sim: Simulator): void {
    if (!this.renderer || !this.scene || !this.camera) return;
    const { state } = sim;

    if (this.bgMaterial) {
      this.bgMaterial.uniforms.uTime.value = sim.clock.realTime;
      const palette = PALETTES[`${'ABCDEF'[state.narrative.actIndex]}` as PaletteId];
      (this.bgMaterial.uniforms.uColorA.value as THREE.Color).set(palette.primary);
      (this.bgMaterial.uniforms.uColorB.value as THREE.Color).set(palette.accent);
    }

    this.fillPoints(this.matter, state.matter.bodies.map((b) => b.position));
    this.fillPoints(this.energy, state.energy.nodes.map((n) => n.position));
    this.fillPoints(this.life, state.life.organisms.filter((o) => o.alive).map((o) => o.position));
    this.updateThreads(sim);

    if (this.scene && this.actGroup && this.currentAct !== state.narrative.actIndex) {
      this.scene.remove(this.actGroup);
      this.actGroup = buildActGroup(state.narrative.actIndex);
      this.scene.add(this.actGroup);
      this.currentAct = state.narrative.actIndex;
    }

    if (this.weaver && this.coreMaterial) {
      this.weaver.position.copy(state.character.position);
      const tension = state.emotion.tension;
      this.coreMaterial.uniforms.uIntensity.value = 0.35 + tension * 0.5;
      this.weaver.rotation.y += 0.002;
    }

    const target = new THREE.Vector3(state.camera.target.x, state.camera.target.y, state.camera.target.z);
    this.camera.position.lerp(new THREE.Vector3(state.camera.position.x, state.camera.position.y, state.camera.position.z), 0.08);
    this.camera.lookAt(target);

    this.renderer.render(this.scene, this.camera);
  }

  private fillPoints(points: THREE.Points | null, positions: { x: number; y: number; z: number }[]): void {
    if (!points) return;
    const attr = points.geometry.getAttribute('position') as THREE.BufferAttribute;
    const count = Math.min(positions.length, MAX_POINTS);
    for (let i = 0; i < count; i++) {
      attr.setXYZ(i, positions[i].x, positions[i].y, positions[i].z);
    }
    attr.needsUpdate = true;
    points.geometry.setDrawRange(0, count);
  }

  private updateThreads(sim: Simulator): void {
    if (!this.threads) return;
    const attr = this.threads.geometry.getAttribute('position') as THREE.BufferAttribute;
    const nodes = sim.state.energy.nodes;
    let seg = 0;
    for (let i = 0; i < nodes.length && seg < MAX_THREADS; i++) {
      for (let j = i + 1; j < nodes.length && seg < MAX_THREADS; j++) {
        const a = nodes[i].position;
        const b = nodes[j].position;
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const dz = a.z - b.z;
        if (Math.sqrt(dx * dx + dy * dy + dz * dz) <= nodes[i].reach) {
          attr.setXYZ(seg * 2, a.x, a.y, a.z);
          attr.setXYZ(seg * 2 + 1, b.x, b.y, b.z);
          seg++;
        }
      }
    }
    attr.needsUpdate = true;
    this.threads.geometry.setDrawRange(0, seg);
  }

  resize(): void {
    if (!this.renderer || !this.camera) return;
    this.camera.aspect = this.container.clientWidth / this.container.clientHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
  }

  dispose(): void {
    this.renderer?.dispose();
    this.scene?.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Points || obj instanceof THREE.LineSegments) {
        obj.geometry.dispose();
      }
    });
  }

  private showFallback(): void {
    this.fallbackShown = true;
    const note = document.createElement('div');
    note.style.cssText = 'position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#8a8574;font-family:monospace;letter-spacing:.15em;';
    note.textContent = 'WebGL2 unavailable — simulation logic runs without the visual scene.';
    this.container.appendChild(note);
  }

  get webglFallbackShown(): boolean {
    return this.fallbackShown;
  }
}

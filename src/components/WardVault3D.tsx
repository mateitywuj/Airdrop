import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

interface WardVault3DProps {
  className?: string;
}

/**
 * Generates a subtle procedural brushed-metal canvas texture so PBR gold surfaces
 * exhibit authentic anisotropic micro-grain reflections instead of flat yellow.
 */
function createBrushedMetalTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, size, size);
    for (let y = 0; y < size; y++) {
      const alpha = 0.04 + Math.random() * 0.14;
      const shade = Math.random() > 0.5 ? 255 : 0;
      ctx.fillStyle = `rgba(${shade},${shade},${shade},${alpha.toFixed(3)})`;
      ctx.fillRect(0, y, size, 1);
    }
    // Fine subtle directional scratches
    for (let i = 0; i < 420; i++) {
      const y = Math.random() * size;
      const x = Math.random() * size;
      const w = 18 + Math.random() * 72;
      const bright = Math.random() > 0.45 ? 220 : 40;
      ctx.fillStyle = `rgba(${bright},${bright},${bright},0.06)`;
      ctx.fillRect(x, y, w, 1);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

/**
 * Creates a soft radial glow texture for subtle drifting champagne-gold dust motes.
 */
function createParticleSprite(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(255, 240, 190, 1)');
    grad.addColorStop(0.28, 'rgba(212, 175, 55, 0.72)');
    grad.addColorStop(0.65, 'rgba(212, 175, 55, 0.12)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds the beveled hexagonal shield shape representing the WARD luxury vault crest.
 */
function createShieldShape(scale = 1): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(0, 1.32 * scale);
  s.lineTo(1.06 * scale, 0.72 * scale);
  s.lineTo(0.92 * scale, -0.58 * scale);
  s.lineTo(0, -1.32 * scale);
  s.lineTo(-0.92 * scale, -0.58 * scale);
  s.lineTo(-1.06 * scale, 0.72 * scale);
  s.closePath();
  return s;
}

/**
 * Builds the chamfered metallic 'W' monogram chevron extruded inside the vault emblem.
 */
function createWMonogramShape(): THREE.Shape {
  const w = new THREE.Shape();
  w.moveTo(-0.56, 0.36);
  w.lineTo(-0.36, 0.36);
  w.lineTo(-0.18, -0.22);
  w.lineTo(-0.04, 0.18);
  w.lineTo(0.04, 0.18);
  w.lineTo(0.18, -0.22);
  w.lineTo(0.36, 0.36);
  w.lineTo(0.56, 0.36);
  w.lineTo(0.28, -0.44);
  w.lineTo(0.10, -0.44);
  w.lineTo(0, -0.10);
  w.lineTo(-0.10, -0.44);
  w.lineTo(-0.28, -0.44);
  w.closePath();
  return w;
}

function detectSoftwareGl(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function WardVault3D({ className = '' }: WardVault3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 320);

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 60);
    camera.position.set(0, 0.15, 7.2);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.domElement.setAttribute('aria-hidden', 'true');
    container.appendChild(renderer.domElement);

    // Studio environment map for realistic gold & smoked-glass specular reflections
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmrem.dispose();

    // Procedural brushed metal textures
    const brushedTex = createBrushedMetalTexture();
    const particleTex = createParticleSprite();

    // Disposables registry
    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];

    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      geometries.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T): T => {
      materials.push(m);
      return m;
    };

    // PBR Materials
    const brushedGoldMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#d8b343'),
        metalness: 0.96,
        roughness: 0.2,
        roughnessMap: brushedTex,
        bumpMap: brushedTex,
        bumpScale: 0.008,
        clearcoat: 0.35,
        clearcoatRoughness: 0.16,
        envMapIntensity: 1.9,
      })
    );

    const champagneGoldMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#f0d88b'),
        metalness: 0.98,
        roughness: 0.12,
        clearcoat: 0.6,
        clearcoatRoughness: 0.08,
        envMapIntensity: 2.2,
      })
    );

    const antiqueBronzeMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color('#8f6c1b'),
        metalness: 0.92,
        roughness: 0.34,
        roughnessMap: brushedTex,
        envMapIntensity: 1.4,
      })
    );

    const obsidianSatinMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#121216'),
        metalness: 0.72,
        roughness: 0.32,
        clearcoat: 0.85,
        clearcoatRoughness: 0.14,
        envMapIntensity: 1.35,
      })
    );

    const smokedGlassMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#1b1a16'),
        metalness: 0.12,
        roughness: 0.08,
        transparent: true,
        opacity: isSoftwareGl ? 0.56 : 0.42,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
        envMapIntensity: 2.0,
      })
    );

    const darkTitaniumMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color('#232329'),
        metalness: 0.86,
        roughness: 0.36,
        envMapIntensity: 1.25,
      })
    );

    // Master assembly group
    const vaultRoot = new THREE.Group();
    scene.add(vaultRoot);

    // 1. Central Emblem Assembly (multi-part beveled metallic shield + obsidian inlay + 'W' monogram)
    const emblemGroup = new THREE.Group();
    vaultRoot.add(emblemGroup);

    // Outer beveled gold bezel frame
    const outerFrameShape = createShieldShape(1.0);
    const outerHole = new THREE.Path();
    const innerPts = createShieldShape(0.84).getPoints(12);
    outerHole.setFromPoints(innerPts);
    outerFrameShape.holes.push(outerHole);

    const frameGeo = trackGeo(
      new THREE.ExtrudeGeometry(outerFrameShape, {
        depth: 0.18,
        bevelEnabled: true,
        bevelThickness: 0.045,
        bevelSize: 0.04,
        bevelSegments: 4,
      })
    );
    frameGeo.center();
    const outerFrame = new THREE.Mesh(frameGeo, brushedGoldMat);
    emblemGroup.add(outerFrame);

    // Satin obsidian inner shield plate
    const plateGeo = trackGeo(
      new THREE.ExtrudeGeometry(createShieldShape(0.86), {
        depth: 0.14,
        bevelEnabled: true,
        bevelThickness: 0.025,
        bevelSize: 0.02,
        bevelSegments: 3,
      })
    );
    plateGeo.center();
    const innerPlate = new THREE.Mesh(plateGeo, obsidianSatinMat);
    emblemGroup.add(innerPlate);

    // Inner recessed champagne hairline trim ring
    const hairlineShape = createShieldShape(0.76);
    const hairlineHole = new THREE.Path();
    hairlineHole.setFromPoints(createShieldShape(0.73).getPoints(12));
    hairlineShape.holes.push(hairlineHole);
    const hairlineGeo = trackGeo(
      new THREE.ExtrudeGeometry(hairlineShape, {
        depth: 0.19,
        bevelEnabled: true,
        bevelThickness: 0.01,
        bevelSize: 0.008,
        bevelSegments: 2,
      })
    );
    hairlineGeo.center();
    const hairlineMesh = new THREE.Mesh(hairlineGeo, antiqueBronzeMat);
    emblemGroup.add(hairlineMesh);

    // Extruded metallic 'W' monogram on both front and back faces
    const wGeo = trackGeo(
      new THREE.ExtrudeGeometry(createWMonogramShape(), {
        depth: 0.25,
        bevelEnabled: true,
        bevelThickness: 0.022,
        bevelSize: 0.018,
        bevelSegments: 3,
      })
    );
    wGeo.center();
    const wMesh = new THREE.Mesh(wGeo, champagneGoldMat);
    wMesh.position.y = 0.06;
    emblemGroup.add(wMesh);

    // Small faceted diamond finial sitting cleanly above the monogram
    const gemGeo = trackGeo(new THREE.OctahedronGeometry(0.11, 0));
    const gemMesh = new THREE.Mesh(gemGeo, champagneGoldMat);
    gemMesh.position.set(0, 0.72, 0.11);
    gemMesh.scale.set(0.85, 1.25, 0.55);
    emblemGroup.add(gemMesh);

    const gemBack = new THREE.Mesh(gemGeo, champagneGoldMat);
    gemBack.position.set(0, 0.72, -0.11);
    gemBack.scale.set(0.85, 1.25, 0.55);
    emblemGroup.add(gemBack);

    // 2. Faceted smoked-glass protective halo prism behind/around the shield
    const glassPrismGeo = trackGeo(new THREE.OctahedronGeometry(1.62, 0));
    const glassPrism = new THREE.Mesh(glassPrismGeo, smokedGlassMat);
    glassPrism.scale.set(1.0, 1.08, 0.65);
    vaultRoot.add(glassPrism);

    const glassEdgeGeo = trackGeo(new THREE.EdgesGeometry(glassPrismGeo));
    const glassEdgeMat = trackMat(
      new THREE.LineBasicMaterial({
        color: '#e6c968',
        transparent: true,
        opacity: 0.28,
      })
    );
    const glassWire = new THREE.LineSegments(glassEdgeGeo, glassEdgeMat);
    glassPrism.add(glassWire);

    // 3. Concentric Horological Gimbal Rings
    const outerRingGroup = new THREE.Group();
    outerRingGroup.rotation.set(0.32, 0.25, 0);
    vaultRoot.add(outerRingGroup);

    const mainTorusGeo = trackGeo(new THREE.TorusGeometry(2.15, 0.032, 20, 112));
    const mainTorus = new THREE.Mesh(mainTorusGeo, brushedGoldMat);
    outerRingGroup.add(mainTorus);

    // Instanced horological milled tick marks around the outer gimbal ring
    const tickCount = 36;
    const tickGeo = trackGeo(new THREE.BoxGeometry(0.025, 0.11, 0.04));
    const ticks = new THREE.InstancedMesh(tickGeo, champagneGoldMat, tickCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < tickCount; i++) {
      const angle = (i / tickCount) * Math.PI * 2;
      const isCardinal = i % 9 === 0;
      const r = 2.15;
      dummy.position.set(Math.cos(angle) * r, Math.sin(angle) * r, 0);
      dummy.rotation.set(0, 0, angle + Math.PI / 2);
      dummy.scale.set(isCardinal ? 1.8 : 1, isCardinal ? 1.6 : 0.85, isCardinal ? 1.5 : 1);
      dummy.updateMatrix();
      ticks.setMatrixAt(i, dummy.matrix);
    }
    ticks.instanceMatrix.needsUpdate = true;
    outerRingGroup.add(ticks);

    // Secondary titanium-graphite counter-rotating ring
    const midRingGroup = new THREE.Group();
    midRingGroup.rotation.set(-0.55, 0.48, 0.18);
    vaultRoot.add(midRingGroup);

    const midTorusGeo = trackGeo(new THREE.TorusGeometry(1.88, 0.046, 18, 96));
    const midTorus = new THREE.Mesh(midTorusGeo, darkTitaniumMat);
    midRingGroup.add(midTorus);

    // 4 floating gold node clasps around the mid ring
    const claspGeo = trackGeo(new THREE.CylinderGeometry(0.075, 0.075, 0.12, 8));
    for (let i = 0; i < 4; i++) {
      const angle = (i / 4) * Math.PI * 2;
      const clasp = new THREE.Mesh(claspGeo, champagneGoldMat);
      clasp.position.set(Math.cos(angle) * 1.88, Math.sin(angle) * 1.88, 0);
      clasp.rotation.z = angle;
      midRingGroup.add(clasp);
    }

    // Inner delicate champagne accent orbit
    const innerRingGroup = new THREE.Group();
    innerRingGroup.rotation.set(1.12, 0.1, 0.4);
    vaultRoot.add(innerRingGroup);

    const innerTorusGeo = trackGeo(new THREE.TorusGeometry(2.42, 0.014, 12, 120));
    const innerTorus = new THREE.Mesh(innerTorusGeo, antiqueBronzeMat);
    innerRingGroup.add(innerTorus);

    // Orbiting gold micro-sphere satellites
    const satGeo = trackGeo(new THREE.SphereGeometry(0.055, 16, 16));
    for (let i = 0; i < 2; i++) {
      const angle = i * Math.PI + 0.6;
      const sat = new THREE.Mesh(satGeo, champagneGoldMat);
      sat.position.set(Math.cos(angle) * 2.42, Math.sin(angle) * 2.42, 0);
      innerRingGroup.add(sat);
    }

    // 4. Atmospheric Drifting Champagne-Gold Dust Field
    const particleCount = 68;
    const positions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      const radius = 2.1 + Math.random() * 2.8;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta) * 0.82;
      positions[i * 3 + 2] = radius * Math.cos(phi) * 0.65;
    }
    const particleGeo = trackGeo(new THREE.BufferGeometry());
    particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const particleMat = trackMat(
      new THREE.PointsMaterial({
        size: 0.16,
        map: particleTex,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    // Studio Lighting Rig
    const hemi = new THREE.HemisphereLight(0xfef3c7, 0x09090b, 0.55);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff1c9, 2.8);
    keyLight.position.set(4.5, 5.2, 5.5);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xd4af37, 2.2);
    rimLight.position.set(-4.8, 1.5, -3.5);
    scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight(0xe2e8f0, 0.75);
    fillLight.position.set(-3.0, -3.5, 4.0);
    scene.add(fillLight);

    const specularPoint = new THREE.PointLight(0xf7e6b0, 3.4, 10, 2);
    specularPoint.position.set(2.2, 1.8, 3.2);
    scene.add(specularPoint);

    // Smooth Pointer Parallax
    let targetRotX = 0;
    let targetRotY = 0;
    let pointerActive = false;

    const handlePointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      targetRotY = THREE.MathUtils.clamp(nx * 0.42, -0.45, 0.45);
      targetRotX = THREE.MathUtils.clamp(ny * 0.24, -0.26, 0.26);
      pointerActive = true;
    };

    const handlePointerLeave = () => {
      targetRotX = 0;
      targetRotY = 0;
      pointerActive = false;
    };

    container.addEventListener('pointermove', handlePointerMove, { passive: true });
    container.addEventListener('pointerleave', handlePointerLeave, { passive: true });

    // Responsive ResizeObserver
    const handleResize = () => {
      if (!container) return;
      const w = Math.max(container.clientWidth, 260);
      const h = Math.max(container.clientHeight, 260);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      renderer.render(scene, camera);
    };
    const ro = new ResizeObserver(handleResize);
    ro.observe(container);

    // Animation loop paced properly on software WebGL
    let disposed = false;
    let frameId = 0;
    const startTime = performance.now();

    const updateScene = (elapsedSec: number) => {
      if (!prefersReducedMotion) {
        // Gentle orbital motion & floating breath
        vaultRoot.position.y = Math.sin(elapsedSec * 0.65) * 0.11;
        emblemGroup.rotation.y = Math.sin(elapsedSec * 0.42) * 0.28 + (pointerActive ? 0 : 0.1);
        emblemGroup.rotation.x = Math.cos(elapsedSec * 0.36) * 0.06;

        glassPrism.rotation.y = elapsedSec * 0.14;
        glassPrism.rotation.x = elapsedSec * 0.07;

        outerRingGroup.rotation.z = elapsedSec * 0.16;
        outerRingGroup.rotation.x = 0.32 + Math.sin(elapsedSec * 0.25) * 0.08;

        midRingGroup.rotation.z = -elapsedSec * 0.22;
        midRingGroup.rotation.y = 0.48 + Math.cos(elapsedSec * 0.3) * 0.12;

        innerRingGroup.rotation.z = elapsedSec * 0.28;

        particles.rotation.y = elapsedSec * 0.04;
        particles.rotation.x = Math.sin(elapsedSec * 0.12) * 0.06;

        // Traveling warm gold light reflection sweep across the metallic shield
        specularPoint.position.x = Math.sin(elapsedSec * 0.55) * 3.1;
        specularPoint.position.y = Math.cos(elapsedSec * 0.4) * 2.1;
      }

      // Smooth damped pointer tilt
      vaultRoot.rotation.y += (targetRotY - vaultRoot.rotation.y) * 0.06;
      vaultRoot.rotation.x += (targetRotX - vaultRoot.rotation.x) * 0.06;
    };

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (gl && typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 6);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 85);
          }
        };
        frameId = window.setTimeout(poll, 6);
      } else {
        frameId = window.setTimeout(cb, 90);
      }
    };

    const tick = () => {
      if (disposed) return;
      const elapsedSec = (performance.now() - startTime) * 0.001;
      updateScene(elapsedSec);
      renderer.render(scene, camera);
      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    // Draw initial frame cleanly
    updateScene(0);
    renderer.render(scene, camera);
    if (!prefersReducedMotion) {
      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      container.removeEventListener('pointermove', handlePointerMove);
      container.removeEventListener('pointerleave', handlePointerLeave);

      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      brushedTex.dispose();
      particleTex.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className={`relative w-full h-full select-none touch-pan-y ${className}`}
      aria-hidden="true"
    />
  );
}

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

interface LoginBlueScene3DProps {
  containerRef: React.RefObject<HTMLDivElement | null>;
}

interface BookInstanceState {
  baseX: number;
  baseY: number;
  baseZ: number;
  rotSpeedX: number;
  rotSpeedY: number;
  rotSpeedZ: number;
  phase: number;
  baseScale: number;
  hoverAmount: number;
  curX: number;
  curY: number;
  curZ: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  curScale: number;
  baseColor: THREE.Color;
  highlightColor: THREE.Color;
}

const _mat4 = new THREE.Matrix4();
const _pos = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _scale = new THREE.Vector3();
const _color = new THREE.Color();
const _pageBaseColor = new THREE.Color(0xf4f7ff);
const _pageHoverColor = new THREE.Color(0xffffff);
const _mouseWorld = new THREE.Vector3();
const _rayOrigin = new THREE.Vector3();
const _rayDir = new THREE.Vector3();
const _planeZ0 = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
const _ray = new THREE.Ray();

/**
 * Creates a U-shaped hardcover shell (front cover, rounded spine, back cover)
 * aligned around (0, 0, 0) so the fore-edge opens at +X.
 */
function createBookCoverGeometry(
  width: number,
  height: number,
  thickness: number,
  coverThick = 0.024
): THREE.ExtrudeGeometry {
  const halfW = width / 2;
  const halfT = thickness / 2;
  const innerHalfT = Math.max(0.015, halfT - coverThick);
  const spineInnerX = -halfW + coverThick * 1.15;

  const shape = new THREE.Shape();
  // Start at top-right outer corner, go to spine, curve around spine, go to bottom-right
  shape.moveTo(halfW, halfT);
  shape.lineTo(-halfW + halfT * 0.6, halfT);
  shape.quadraticCurveTo(-halfW - coverThick * 0.45, halfT, -halfW - coverThick * 0.45, 0);
  shape.quadraticCurveTo(-halfW - coverThick * 0.45, -halfT, -halfW + halfT * 0.6, -halfT);
  shape.lineTo(halfW, -halfT);
  // Step up into bottom cover inner surface
  shape.lineTo(halfW, -innerHalfT);
  shape.lineTo(spineInnerX + innerHalfT * 0.4, -innerHalfT);
  shape.quadraticCurveTo(spineInnerX, -innerHalfT, spineInnerX, 0);
  shape.quadraticCurveTo(spineInnerX, innerHalfT, spineInnerX + innerHalfT * 0.4, innerHalfT);
  shape.lineTo(halfW, innerHalfT);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
    curveSegments: 6,
  });
  geo.translate(0, 0, -height / 2);
  return geo;
}

/**
 * Creates the recessed page block fitting inside createBookCoverGeometry().
 */
function createBookPagesGeometry(
  width: number,
  height: number,
  thickness: number,
  coverThick = 0.024
): THREE.ExtrudeGeometry {
  const halfW = width / 2;
  const innerHalfT = Math.max(0.015, thickness / 2 - coverThick);
  const spineInnerX = -halfW + coverThick * 1.1;
  const foreEdgeX = halfW - 0.026;
  const pageHeight = height - 0.044;

  const shape = new THREE.Shape();
  shape.moveTo(foreEdgeX, innerHalfT);
  shape.lineTo(spineInnerX + innerHalfT * 0.3, innerHalfT);
  shape.quadraticCurveTo(spineInnerX - 0.01, 0, spineInnerX + innerHalfT * 0.3, -innerHalfT);
  shape.lineTo(foreEdgeX, -innerHalfT);
  // Slight subtle inward curve on fore-edge of pages
  shape.quadraticCurveTo(foreEdgeX - 0.014, 0, foreEdgeX, innerHalfT);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: pageHeight,
    bevelEnabled: false,
    curveSegments: 5,
  });
  geo.translate(0, 0, -pageHeight / 2);
  return geo;
}

/**
 * Creates one half of an open curved page block (for the composite Hero Open Book).
 */
function createOpenPageHalfGeometry(
  pageWidth: number,
  pageHeight: number,
  pageThickness: number,
  mirrorX = false
): THREE.ExtrudeGeometry {
  const dir = mirrorX ? -1 : 1;
  const shape = new THREE.Shape();
  // Cross-section from spine (x=0) out to fore-edge (x=dir*pageWidth)
  shape.moveTo(0, 0);
  shape.quadraticCurveTo(dir * pageWidth * 0.45, 0.14, dir * pageWidth, 0.03);
  shape.lineTo(dir * pageWidth, 0.03 + pageThickness);
  shape.quadraticCurveTo(dir * pageWidth * 0.45, 0.14 + pageThickness, 0, pageThickness * 0.65);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: pageHeight,
    bevelEnabled: false,
    curveSegments: 10,
  });
  geo.translate(0, 0, -pageHeight / 2);
  return geo;
}

export function LoginBlueScene3D({ containerRef }: LoginBlueScene3DProps) {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mountEl = mountRef.current;
    const hostEl = containerRef.current ?? mountEl;
    if (!mountEl || !hostEl) return;

    // Probe WebGL2 support & software renderer
    let isSoftwareGl = false;
    try {
      const probeCanvas = document.createElement('canvas');
      const gl = probeCanvas.getContext('webgl2');
      if (!gl) return; // Fallback silently to CSS gradient backdrop
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    } catch {
      return;
    }

    const initialWidth = Math.max(1, mountEl.clientWidth);
    const initialHeight = Math.max(1, mountEl.clientHeight);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.14;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(initialWidth, initialHeight);
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    mountEl.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    // Studio environment map for satin hardcover & specular highlights
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(42, initialWidth / initialHeight, 0.1, 60);
    camera.position.set(0, 0, 9.5);

    // Warm/cool studio lighting rig matching palette
    const hemiLight = new THREE.HemisphereLight(0xcfdeff, 0x1a3269, 0.9);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfce8e8, 2.05);
    keyLight.position.set(5, 6, 7);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x3b5fb1, 1.55);
    rimLight.position.set(-6, -3, 4);
    scene.add(rimLight);

    const accentPoint = new THREE.PointLight(0xe42d35, 1.45, 14, 2);
    accentPoint.position.set(3.5, -2.2, 3.2);
    scene.add(accentPoint);

    // --- 1. Composite 3D Hero Open Book + Orbital Ring (right side) ---
    const heroGroup = new THREE.Group();
    heroGroup.position.set(2.35, 0.1, -0.35);
    scene.add(heroGroup);

    const openBookGroup = new THREE.Group();
    openBookGroup.rotation.set(0.42, -0.38, -0.14);
    heroGroup.add(openBookGroup);

    // Hardcover Boards (left & right) + Spine
    const coverBoardGeo = new THREE.BoxGeometry(1.12, 0.045, 1.48);
    const heroCoverMat = new THREE.MeshStandardMaterial({
      color: 0x3b5fb1,
      metalness: 0.45,
      roughness: 0.34,
    });
    const leftBoard = new THREE.Mesh(coverBoardGeo, heroCoverMat);
    leftBoard.position.set(-0.56, -0.02, 0);
    leftBoard.rotation.z = -0.16;
    openBookGroup.add(leftBoard);

    const rightBoard = new THREE.Mesh(coverBoardGeo, heroCoverMat);
    rightBoard.position.set(0.56, -0.02, 0);
    rightBoard.rotation.z = 0.16;
    openBookGroup.add(rightBoard);

    const heroSpineGeo = new THREE.CylinderGeometry(0.085, 0.085, 1.48, 16, 1, false, 0, Math.PI);
    heroSpineGeo.rotateX(Math.PI / 2);
    heroSpineGeo.rotateZ(Math.PI);
    const heroSpineMat = new THREE.MeshStandardMaterial({
      color: 0x1e3978,
      metalness: 0.55,
      roughness: 0.28,
    });
    const heroSpine = new THREE.Mesh(heroSpineGeo, heroSpineMat);
    heroSpine.position.set(0, -0.09, 0);
    openBookGroup.add(heroSpine);

    // Curved Left & Right Paper Page Blocks (matte paper roughness contrast)
    const leftPagesGeo = createOpenPageHalfGeometry(1.03, 1.38, 0.16, true);
    const rightPagesGeo = createOpenPageHalfGeometry(1.03, 1.38, 0.16, false);
    const heroPagesMat = new THREE.MeshStandardMaterial({
      color: 0xf7f9ff,
      metalness: 0.02,
      roughness: 0.86,
      side: THREE.DoubleSide,
    });
    const leftPages = new THREE.Mesh(leftPagesGeo, heroPagesMat);
    leftPages.position.set(-0.02, 0.02, 0);
    leftPages.rotation.z = -0.11;
    openBookGroup.add(leftPages);

    const rightPages = new THREE.Mesh(rightPagesGeo, heroPagesMat);
    rightPages.position.set(0.02, 0.02, 0);
    rightPages.rotation.z = 0.11;
    openBookGroup.add(rightPages);

    // Fluttering Turning Page Sheet
    const turnPageGeo = createOpenPageHalfGeometry(1.0, 1.36, 0.012, false);
    const turnPageMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      metalness: 0.0,
      roughness: 0.82,
      side: THREE.DoubleSide,
    });
    const turningPage = new THREE.Mesh(turnPageGeo, turnPageMat);
    turningPage.position.set(0.01, 0.13, 0);
    openBookGroup.add(turningPage);

    // Terracotta Bookmark Ribbon peeking at bottom edge
    const ribbonGeo = new THREE.BoxGeometry(0.11, 0.018, 0.42);
    const ribbonMat = new THREE.MeshStandardMaterial({
      color: 0xe42d35,
      metalness: 0.15,
      roughness: 0.52,
      emissive: 0x3b080a,
      emissiveIntensity: 0.3,
    });
    const bookmarkRibbon = new THREE.Mesh(ribbonGeo, ribbonMat);
    bookmarkRibbon.position.set(0.18, -0.02, 0.8);
    bookmarkRibbon.rotation.set(0.24, 0.12, 0.08);
    openBookGroup.add(bookmarkRibbon);

    // Subtle Ice-Blue Orbital Halo framing the Hero Open Book
    const outerRingGeo = new THREE.TorusGeometry(1.58, 0.042, 16, 64);
    const outerRingMat = new THREE.MeshStandardMaterial({
      color: 0xcfdeff,
      metalness: 0.45,
      roughness: 0.42,
      transparent: true,
      opacity: 0.72,
    });
    const outerRing = new THREE.Mesh(outerRingGeo, outerRingMat);
    outerRing.rotation.set(0.8, 0.25, 0);
    heroGroup.add(outerRing);

    // --- 2. InstancedMesh Field of 32 Interactive Floating 3D Hardcover Books ---
    const bookW = 0.44;
    const bookH = 0.58;
    const bookT = 0.14;
    const coverGeo = createBookCoverGeometry(bookW, bookH, bookT);
    const pagesGeo = createBookPagesGeometry(bookW, bookH, bookT);

    const coverMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      metalness: 0.42,
      roughness: 0.34,
    });
    const pagesMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      metalness: 0.02,
      roughness: 0.88,
    });

    const instanceCount = 32;
    const instancedCovers = new THREE.InstancedMesh(coverGeo, coverMat, instanceCount);
    const instancedPages = new THREE.InstancedMesh(pagesGeo, pagesMat, instanceCount);
    instancedCovers.frustumCulled = false;
    instancedPages.frustumCulled = false;
    scene.add(instancedCovers);
    scene.add(instancedPages);

    const paletteBase = [
      new THREE.Color(0x3b5fb1),
      new THREE.Color(0x264790),
      new THREE.Color(0x5278cc),
      new THREE.Color(0xcfdeff),
      new THREE.Color(0x3b5fb1),
    ];
    const paletteHighlight = [
      new THREE.Color(0xcfdeff),
      new THREE.Color(0xfce8e8),
      new THREE.Color(0xe42d35),
    ];

    const books: BookInstanceState[] = [];
    for (let i = 0; i < instanceCount; i++) {
      const angle = (i / instanceCount) * Math.PI * 2 + (i % 3) * 0.45;
      const spreadX = ((i * 1.6180339) % 1) * 10.8 - 4.9;
      const spreadY = (((i * 2.7182818) % 1) - 0.5) * 6.4;
      const baseZ = -2.8 + ((i % 5) * 0.55);

      const baseColor = paletteBase[i % paletteBase.length].clone();
      const highlightColor =
        i % 6 === 0 ? paletteHighlight[2].clone() : paletteHighlight[i % 2].clone();

      const scaleBase = 0.58 + ((i * 0.31) % 0.62);
      books.push({
        baseX: spreadX,
        baseY: spreadY,
        baseZ,
        rotSpeedX: (0.18 + (i % 4) * 0.06) * (i % 2 === 0 ? 1 : -1),
        rotSpeedY: (0.24 + (i % 5) * 0.06) * (i % 3 === 0 ? -1 : 1),
        rotSpeedZ: (0.1 + (i % 3) * 0.05) * (i % 2 === 0 ? -1 : 1),
        phase: angle,
        baseScale: scaleBase,
        hoverAmount: 0,
        curX: spreadX,
        curY: spreadY,
        curZ: baseZ,
        rotX: angle * 0.6,
        rotY: angle,
        rotZ: (i % 4) * 0.35 - 0.5,
        curScale: scaleBase,
        baseColor,
        highlightColor,
      });

      instancedCovers.setColorAt(i, baseColor);
      instancedPages.setColorAt(i, _pageBaseColor);
    }
    if (instancedCovers.instanceColor) instancedCovers.instanceColor.needsUpdate = true;
    if (instancedPages.instanceColor) instancedPages.instanceColor.needsUpdate = true;
    instancedCovers.computeBoundingSphere();
    instancedPages.computeBoundingSphere();

    // Pointer state (normalized -1..1 relative to hostEl)
    const pointer = {
      active: false,
      ndcX: 0,
      ndcY: 0,
      smoothX: 0,
      smoothY: 0,
      hoverStrength: 0,
    };

    const handlePointerMove = (e: PointerEvent) => {
      const rect = hostEl.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      pointer.ndcX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.ndcY = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      pointer.active = true;
    };

    const handlePointerLeave = () => {
      pointer.active = false;
    };

    hostEl.addEventListener('pointermove', handlePointerMove, { passive: true });
    hostEl.addEventListener('pointerleave', handlePointerLeave, { passive: true });

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(1, Math.round(entry.contentRect.width));
        const h = Math.max(1, Math.round(entry.contentRect.height));
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    resizeObserver.observe(mountEl);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;

      const delta = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();

      const targetX = pointer.active ? pointer.ndcX : 0;
      const targetY = pointer.active ? pointer.ndcY : 0;
      pointer.smoothX = THREE.MathUtils.damp(pointer.smoothX, targetX, 5.5, delta);
      pointer.smoothY = THREE.MathUtils.damp(pointer.smoothY, targetY, 5.5, delta);
      pointer.hoverStrength = THREE.MathUtils.damp(
        pointer.hoverStrength,
        pointer.active ? 1 : 0,
        4.5,
        delta
      );

      // Smooth 3D camera parallax
      camera.position.x = THREE.MathUtils.damp(camera.position.x, pointer.smoothX * 1.15, 4.5, delta);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, pointer.smoothY * 0.78, 4.5, delta);
      camera.lookAt(pointer.smoothX * 0.25, pointer.smoothY * 0.15, 0);

      // Project cursor into world z=0 plane without allocations
      _rayOrigin.copy(camera.position);
      _rayDir.set(pointer.smoothX, pointer.smoothY, 0.5).unproject(camera).sub(_rayOrigin).normalize();
      _ray.set(_rayOrigin, _rayDir);
      _ray.intersectPlane(_planeZ0, _mouseWorld);

      // Animate Hero Open Book cluster
      heroGroup.position.x = THREE.MathUtils.damp(
        heroGroup.position.x,
        2.35 + pointer.smoothX * 0.55,
        4,
        delta
      );
      heroGroup.position.y = THREE.MathUtils.damp(
        heroGroup.position.y,
        0.1 + Math.sin(elapsed * 0.95) * 0.15 + pointer.smoothY * 0.45,
        4,
        delta
      );

      openBookGroup.rotation.y = THREE.MathUtils.damp(
        openBookGroup.rotation.y,
        -0.38 + pointer.smoothX * 0.6 + Math.sin(elapsed * 0.55) * 0.14,
        4,
        delta
      );
      openBookGroup.rotation.x = THREE.MathUtils.damp(
        openBookGroup.rotation.x,
        0.42 - pointer.smoothY * 0.45 + Math.cos(elapsed * 0.65) * 0.08,
        4,
        delta
      );
      // Gentle page-turning flutter (accelerated subtly on hover)
      turningPage.rotation.z =
        0.85 + Math.sin(elapsed * (1.7 + pointer.hoverStrength * 0.8)) * 0.68;

      outerRing.rotation.z += delta * (0.24 + pointer.hoverStrength * 0.25);
      outerRing.rotation.y = THREE.MathUtils.damp(
        outerRing.rotation.y,
        0.25 + pointer.smoothX * 0.45,
        4,
        delta
      );

      // Move accent point light gently with cursor
      accentPoint.position.x = THREE.MathUtils.damp(
        accentPoint.position.x,
        pointer.active ? _mouseWorld.x : 3.2,
        5,
        delta
      );
      accentPoint.position.y = THREE.MathUtils.damp(
        accentPoint.position.y,
        pointer.active ? _mouseWorld.y : -1.8,
        5,
        delta
      );

      // Animate instanced floating 3D books with magnetic hover interaction
      for (let i = 0; i < instanceCount; i++) {
        const b = books[i];
        const floatX = b.baseX + Math.cos(elapsed * 0.42 + b.phase) * 0.18;
        const floatY = b.baseY + Math.sin(elapsed * 0.58 + b.phase) * 0.22;

        const dx = floatX - _mouseWorld.x;
        const dy = floatY - _mouseWorld.y;
        const distSq = dx * dx + dy * dy;
        const radius = 2.75;

        let targetHover = 0;
        let pushX = 0;
        let pushY = 0;

        if (pointer.hoverStrength > 0.01 && distSq < radius * radius) {
          const dist = Math.sqrt(distSq) || 0.001;
          const falloff = 1 - dist / radius;
          targetHover = falloff * falloff * pointer.hoverStrength;
          pushX = (dx / dist) * falloff * 0.54 * pointer.hoverStrength;
          pushY = (dy / dist) * falloff * 0.54 * pointer.hoverStrength;
        }

        b.hoverAmount = THREE.MathUtils.damp(b.hoverAmount, targetHover, 7.5, delta);

        b.curX = THREE.MathUtils.damp(b.curX, floatX + pushX, 6.5, delta);
        b.curY = THREE.MathUtils.damp(b.curY, floatY + pushY, 6.5, delta);
        b.curZ = THREE.MathUtils.damp(b.curZ, b.baseZ + b.hoverAmount * 1.5, 6.5, delta);

        const spinBoost = 1 + b.hoverAmount * 3.5;
        b.rotX += delta * b.rotSpeedX * spinBoost;
        b.rotY += delta * b.rotSpeedY * spinBoost;
        b.rotZ += delta * b.rotSpeedZ * spinBoost;

        b.curScale = THREE.MathUtils.damp(
          b.curScale,
          b.baseScale * (1 + b.hoverAmount * 0.42),
          7,
          delta
        );

        _pos.set(b.curX, b.curY, b.curZ);
        _euler.set(b.rotX, b.rotY, b.rotZ);
        _quat.setFromEuler(_euler);
        _scale.setScalar(b.curScale);
        _mat4.compose(_pos, _quat, _scale);

        instancedCovers.setMatrixAt(i, _mat4);
        instancedPages.setMatrixAt(i, _mat4);

        _color.copy(b.baseColor).lerp(b.highlightColor, b.hoverAmount * 0.9);
        instancedCovers.setColorAt(i, _color);

        _color.copy(_pageBaseColor).lerp(_pageHoverColor, b.hoverAmount);
        instancedPages.setColorAt(i, _color);
      }

      instancedCovers.instanceMatrix.needsUpdate = true;
      instancedPages.instanceMatrix.needsUpdate = true;
      if (instancedCovers.instanceColor) instancedCovers.instanceColor.needsUpdate = true;
      if (instancedPages.instanceColor) instancedPages.instanceColor.needsUpdate = true;

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      hostEl.removeEventListener('pointermove', handlePointerMove);
      hostEl.removeEventListener('pointerleave', handlePointerLeave);

      coverBoardGeo.dispose();
      heroCoverMat.dispose();
      heroSpineGeo.dispose();
      heroSpineMat.dispose();
      leftPagesGeo.dispose();
      rightPagesGeo.dispose();
      heroPagesMat.dispose();
      turnPageGeo.dispose();
      turnPageMat.dispose();
      ribbonGeo.dispose();
      ribbonMat.dispose();
      outerRingGeo.dispose();
      outerRingMat.dispose();
      coverGeo.dispose();
      coverMat.dispose();
      pagesGeo.dispose();
      pagesMat.dispose();
      envTexture.dispose();

      renderer.dispose();
      if (renderer.domElement.parentNode === mountEl) {
        mountEl.removeChild(renderer.domElement);
      }
    };
  }, [containerRef]);

  return (
    <div
      ref={mountRef}
      className="pointer-events-none absolute inset-0 z-0"
      aria-hidden="true"
    />
  );
}

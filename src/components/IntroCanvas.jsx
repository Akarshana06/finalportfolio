import { Canvas, useFrame, useThree } from '@react-three/fiber';
import gsap from 'gsap';
import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { makeBeamTexture } from '../lib/textures.js';
import GothicBook from './GothicBook.jsx';

function Dust({ count = 420 }) {
  const points = useRef(null);
  const geometry = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const speeds = new Float32Array(count);
    for (let i = 0; i < count; i += 1) {
      positions[i * 3] = (Math.random() - 0.5) * 10;
      positions[i * 3 + 1] = Math.random() * 8 - 2;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 8;
      speeds[i] = 0.08 + Math.random() * 0.22;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.userData.speeds = speeds;
    return geo;
  }, [count]);

  useFrame((_, delta) => {
    const attr = geometry.getAttribute('position');
    const speeds = geometry.userData.speeds;
    for (let i = 0; i < count; i += 1) {
      attr.array[i * 3 + 1] += speeds[i] * delta;
      if (attr.array[i * 3 + 1] > 6.2) attr.array[i * 3 + 1] = -2;
    }
    attr.needsUpdate = true;
    if (points.current) points.current.rotation.y += delta * 0.015;
  });

  return (
    <points ref={points} geometry={geometry}>
      <pointsMaterial
        size={0.018}
        color="#f0ddb0"
        transparent
        opacity={0.42}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

function GodRay({ beamRef, glowRef }) {
  const beamMap = useMemo(() => makeBeamTexture(), []);
  return (
    <group>
      <mesh ref={beamRef} position={[0, 3.2, 0]} scale={[0.12, 0.001, 0.12]}>
        <coneGeometry args={[1.55, 9.4, 40, 1, true]} />
        <meshBasicMaterial
          color="#f6e7b8"
          transparent
          opacity={0}
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
      <mesh ref={glowRef} position={[0, 4.8, 0]} scale={[0.15, 0.15, 0.15]}>
        <planeGeometry args={[7, 7]} />
        <meshBasicMaterial
          map={beamMap}
          transparent
          opacity={0}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

function Plinth() {
  return (
    <group position={[0, -1.78, 0.05]}>
      <mesh receiveShadow castShadow>
        <cylinderGeometry args={[1.62, 1.78, 0.1, 48]} />
        <meshStandardMaterial color="#14110d" roughness={0.95} metalness={0.04} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.052, 0]} receiveShadow>
        <circleGeometry args={[5.2, 48]} />
        <meshStandardMaterial color="#070605" roughness={1} />
      </mesh>
    </group>
  );
}

function Lights({ spotRef, keyRef }) {
  return (
    <>
      <hemisphereLight args={['#e8c98a', '#100804', 0.35]} />
      <ambientLight intensity={0.08} color="#3a2a1c" />
      <spotLight
        ref={spotRef}
        position={[0.4, 7.4, 2.4]}
        angle={0.38}
        penumbra={0.9}
        intensity={0}
        color="#ffe6a8"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-bias={-0.00015}
        distance={24}
        decay={1.6}
      />
      <directionalLight
        ref={keyRef}
        position={[-4.2, 5.2, 6.5]}
        intensity={0}
        color="#ffd4a0"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />
      <pointLight position={[3.4, 1.4, 2.6]} intensity={1.8} color="#b77832" distance={12} decay={2} />
      <pointLight position={[-2.8, -0.4, 3.2]} intensity={0.55} color="#6a4a28" distance={10} decay={2} />
    </>
  );
}

function Cinematic({ phase, onReady, onOpened, onBookClick }) {
  const { camera } = useThree();
  const bookRoot = useRef(null);
  const coverPivot = useRef(null);
  const beamRef = useRef(null);
  const glowRef = useRef(null);
  const spotRef = useRef(null);
  const keyRef = useRef(null);
  const introTl = useRef(null);
  const opened = useRef(false);
  const readyOnce = useRef(false);
  const openProxy = useRef({ v: 0 });

  useFrame(() => {
    camera.lookAt(0, 0.12, 0);
  });

  useEffect(() => {
    camera.position.set(0, 1.6, 11.5);
    camera.lookAt(0, 0.15, 0);
    const ctx = { beamOp: 0, glowOp: 0 };
    const markReady = () => {
      if (readyOnce.current) return;
      readyOnce.current = true;
      onReady();
    };

    const tl = gsap.timeline({ onComplete: markReady });
    introTl.current = tl;
    tl.to(camera.position, { z: 7.6, y: 0.62, x: 0.15, duration: 2.5, ease: 'power2.inOut' }, 0);
    tl.to(beamRef.current.scale, { x: 1, y: 1, z: 1, duration: 1.65, ease: 'power3.inOut' }, 0.5);
    tl.to(ctx, {
      beamOp: 0.16,
      glowOp: 0.82,
      duration: 1.45,
      ease: 'power2.out',
      onUpdate: () => {
        if (beamRef.current) beamRef.current.material.opacity = ctx.beamOp;
        if (glowRef.current) glowRef.current.material.opacity = ctx.glowOp;
      },
    }, 0.5);
    tl.to(spotRef.current, { intensity: 58, duration: 1.5, ease: 'power2.out' }, 0.65);
    tl.to(keyRef.current, { intensity: 1.65, duration: 1.6, ease: 'power2.out' }, 1.05);
    tl.to(bookRoot.current.position, { y: 0.04, duration: 1.85, ease: 'power4.out' }, 1.55);
    tl.to(bookRoot.current.scale, { x: 1, y: 1, z: 1, duration: 1.9, ease: 'power3.out' }, 1.55);
    tl.to(bookRoot.current.rotation, { x: -0.16, y: -0.34, z: 0.02, duration: 2.05, ease: 'power2.out' }, 1.55);
    tl.to(bookRoot.current.position, { y: -0.16, duration: 0.48, ease: 'power2.inOut' }, 3.35);

    return () => tl.kill();
  }, [camera, onReady]);

  useEffect(() => {
    if (phase !== 'idle' || !introTl.current) return;
    if (introTl.current.progress() < 1) introTl.current.progress(1);
    if (bookRoot.current) {
      bookRoot.current.userData.baseY = -0.16;
      bookRoot.current.userData.restRot = { x: -0.16, y: -0.34, z: 0.02 };
    }
  }, [phase]);

  useEffect(() => {
    if (phase !== 'opening' || !coverPivot.current || opened.current) return undefined;
    opened.current = true;
    if (bookRoot.current) {
      bookRoot.current.userData.baseY = -0.16;
      bookRoot.current.userData.restRot = { x: -0.08, y: 0.1, z: 0 };
    }
    const tl = gsap.timeline({ onComplete: onOpened });
    tl.to(bookRoot.current.rotation, { y: 0.1, x: -0.08, z: 0, duration: 1.35, ease: 'power2.inOut' }, 0);
    tl.to(camera.position, { z: 6.1, x: 0.55, y: 0.18, duration: 2.1, ease: 'power3.inOut' }, 0);
    tl.to(coverPivot.current.rotation, { y: -2.38, duration: 2.25, ease: 'power3.inOut' }, 0.12);
    tl.to(openProxy.current, { v: 1, duration: 2.25, ease: 'power3.inOut' }, 0.18);
    tl.to(spotRef.current, { intensity: 36, duration: 1.3 }, 0.2);
    return () => tl.kill();
  }, [phase, camera, onOpened]);

  useEffect(() => {
    if (phase !== 'contents' && phase !== 'chapter') return undefined;
    const tl = gsap.timeline();
    tl.to(camera.position, { z: 8.4, x: -1.6, y: 0.55, duration: 1.2, ease: 'power2.inOut' });
    tl.to(bookRoot.current.position, { x: 1.55, y: -0.28, duration: 1.2, ease: 'power2.inOut' }, 0);
    tl.to(bookRoot.current.scale, { x: 0.62, y: 0.62, z: 0.62, duration: 1.2 }, 0);
    if (bookRoot.current) {
      bookRoot.current.userData.baseY = -0.28;
      bookRoot.current.userData.restRot = {
        x: bookRoot.current.rotation.x,
        y: bookRoot.current.rotation.y,
        z: bookRoot.current.rotation.z,
      };
    }
    return () => tl.kill();
  }, [phase, camera]);

  return (
    <>
      <Lights spotRef={spotRef} keyRef={keyRef} />
      <GodRay beamRef={beamRef} glowRef={glowRef} />
      <Dust />
      <Plinth />
      <GothicBook
        bookRoot={bookRoot}
        coverPivot={coverPivot}
        onBookClick={onBookClick}
        interactive={phase === 'idle'}
        openRef={openProxy}
      />
      <fog attach="fog" args={['#050403', 10, 22]} />
    </>
  );
}

export default function IntroCanvas({ phase, onReady, onOpened, onBookClick }) {
  const [fontsReady, setFontsReady] = useState(false);

  useEffect(() => {
    const fallback = window.setTimeout(() => setFontsReady(true), 1600);
    document.fonts.ready.then(() => {
      window.clearTimeout(fallback);
      setFontsReady(true);
    });
    return () => window.clearTimeout(fallback);
  }, []);

  if (!fontsReady) return <div className="void-canvas void-wait" />;

  return (
    <Canvas
      className="void-canvas"
      shadows
      dpr={[1, 1.75]}
      gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}
      camera={{ fov: 34, near: 0.1, far: 60, position: [0, 1.6, 11.5] }}
      onCreated={({ gl, scene }) => {
        gl.setClearColor('#050403');
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.08;
        gl.outputColorSpace = THREE.SRGBColorSpace;
        gl.shadowMap.enabled = true;
        gl.shadowMap.type = THREE.PCFSoftShadowMap;
        const pmrem = new THREE.PMREMGenerator(gl);
        scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.05).texture;
        scene.environmentIntensity = 0.32;
      }}
    >
      <Cinematic phase={phase} onReady={onReady} onOpened={onOpened} onBookClick={onBookClick} />
    </Canvas>
  );
}

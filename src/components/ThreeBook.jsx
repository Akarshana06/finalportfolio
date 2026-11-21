import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import {
  makeCoverMaps,
  makeEndpaperTexture,
  makeHeadbandTexture,
  makeLeatherMaps,
  makePageEdgeTexture,
  makePageTexture,
} from '../lib/textures.js';

const W = 2.36;
const H = 3.32;
const COVER = 0.08;
const PAGE_W = 2.16;
const PAGE_H = 3.14;
const PAGE_T = 0.36;
const LEAF_W = 2.12;
const LEAF_H = 3.1;

function makeLeafGeometry() {
  const geo = new THREE.PlaneGeometry(LEAF_W, LEAF_H, 40, 8);
  geo.userData.rest = new Float32Array(geo.attributes.position.array);
  return geo;
}

function deformLeaf(geo, curl) {
  const pos = geo.attributes.position;
  const rest = geo.userData.rest;
  for (let i = 0; i < pos.count; i += 1) {
    const x = rest[i * 3];
    const y = rest[i * 3 + 1];
    const u = (x + LEAF_W / 2) / LEAF_W;
    const angle = u * curl;
    const r = u * LEAF_W;
    pos.setXYZ(
      i,
      -LEAF_W / 2 + Math.cos(angle) * r,
      y + Math.sin(u * Math.PI) * curl * 0.012,
      Math.sin(angle) * r,
    );
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
}

function BrassCorner({ x, y, flipX, flipY }) {
  return (
    <group position={[x, y, COVER + 0.01]} scale={[flipX, flipY, 1]}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[0.26, 0.05, 0.02]} />
        <meshPhysicalMaterial
          color="#d4af37"
          metalness={0.95}
          roughness={0.22}
          clearcoat={0.5}
        />
      </mesh>
      <mesh position={[-0.105, -0.105, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.05, 0.26, 0.02]} />
        <meshPhysicalMaterial
          color="#d4af37"
          metalness={0.95}
          roughness={0.22}
          clearcoat={0.5}
        />
      </mesh>
    </group>
  );
}

function TurningLeaves({ openRef, pageMap }) {
  const geos = useMemo(() => Array.from({ length: 7 }, makeLeafGeometry), []);
  const curls = [0.22, 0.38, 0.55, 0.78, 1.05, 1.32, 1.58];

  useFrame(() => {
    const t = openRef?.current?.v ?? 0;
    geos.forEach((geo, i) => {
      const lag = Math.max(0, t - i * 0.035);
      deformLeaf(geo, curls[i] * lag);
    });
  });

  return (
    <group position={[LEAF_W / 2 + 0.09, 0, PAGE_T / 2 - 0.012]}>
      {geos.map((geo, i) => (
        <mesh key={i} geometry={geo} position={[0, 0, -i * 0.007]} castShadow>
          <meshPhysicalMaterial
            map={pageMap}
            roughness={0.92}
            metalness={0}
            side={THREE.DoubleSide}
            color={i % 2 ? '#efe4cc' : '#e7d8b8'}
          />
        </mesh>
      ))}
    </group>
  );
}

export default function ThreeBook({
  coverPivot,
  bookRoot,
  onBookClick,
  interactive,
  openRef,
  onPointerOver,
  onPointerOut,
}) {
  const ribbon = useRef(null);

  const textures = useMemo(() => ({
    cover: makeCoverMaps(),
    leather: makeLeatherMaps(51),
    page: makePageTexture(),
    endpaper: makeEndpaperTexture(),
    edgeX: makePageEdgeTexture('x'),
    edgeY: makePageEdgeTexture('y'),
    headband: makeHeadbandTexture(),
  }), []);

  const coverGeo = useMemo(() => new RoundedBoxGeometry(W, H, COVER, 5, 0.034), []);
  const spineGeo = useMemo(
    () => new THREE.CylinderGeometry(0.255, 0.255, H + 0.02, 36, 1, true, Math.PI * 0.48, Math.PI * 1.04),
    [],
  );

  // Metallic gilded gold page edges
  const pageMats = useMemo(() => [
    new THREE.MeshPhysicalMaterial({
      map: textures.edgeX,
      color: '#e8c45a',
      metalness: 0.92,
      roughness: 0.28,
      clearcoat: 0.35,
    }),
    new THREE.MeshPhysicalMaterial({ color: '#382215', roughness: 0.95 }),
    new THREE.MeshPhysicalMaterial({
      map: textures.edgeY,
      color: '#e8c45a',
      metalness: 0.92,
      roughness: 0.28,
      clearcoat: 0.35,
    }),
    new THREE.MeshPhysicalMaterial({
      map: textures.edgeY,
      color: '#dbb448',
      metalness: 0.92,
      roughness: 0.28,
      clearcoat: 0.35,
    }),
    new THREE.MeshPhysicalMaterial({ map: textures.page, roughness: 0.9, color: '#efe6d2' }),
    new THREE.MeshPhysicalMaterial({ map: textures.page, roughness: 0.9, color: '#e4d5b4' }),
  ], [textures]);

  const leatherMat = useMemo(() => new THREE.MeshPhysicalMaterial({
    map: textures.leather.map,
    bumpMap: textures.leather.bumpMap,
    bumpScale: 0.055,
    color: '#ffffff',
    roughness: 0.52,
    metalness: 0.02,
    clearcoat: 0.26,
    clearcoatRoughness: 0.42,
    sheen: 0.55,
    sheenColor: new THREE.Color('#4a2212'),
    sheenRoughness: 0.6,
  }), [textures]);

  const coverMat = useMemo(() => new THREE.MeshPhysicalMaterial({
    map: textures.cover.map,
    bumpMap: textures.cover.bumpMap,
    bumpScale: 0.065,
    roughnessMap: textures.cover.roughnessMap,
    metalnessMap: textures.cover.metalnessMap,
    color: '#ffffff',
    roughness: 0.46,
    metalness: 0.08,
    clearcoat: 0.36,
    clearcoatRoughness: 0.32,
    sheen: 0.5,
    sheenColor: new THREE.Color('#5a2815'),
  }), [textures]);

  useFrame(() => {
    const t = performance.now() * 0.001;
    if (ribbon.current) {
      ribbon.current.rotation.z = Math.sin(t * 1.2) * 0.035;
      ribbon.current.rotation.x = 0.06 + Math.sin(t * 0.9) * 0.015;
    }
  });

  const boardZBack = -PAGE_T / 2 - COVER / 2;
  const bands = [-1.22, -0.61, 0, 0.61, 1.22];

  return (
    <group
      ref={bookRoot}
      position={[0.12, -0.06, 0.20]}
      rotation={[-Math.PI / 2, 0, -0.32]}
      scale={0.92}
    >
      <group position={[-W / 2, 0, 0]}>
        {/* Back Cover: Resting directly on the desk surface */}
        <mesh geometry={coverGeo} position={[W / 2, 0, boardZBack]} material={leatherMat} castShadow receiveShadow />

        {/* Endpaper */}
        <mesh position={[W / 2 + 0.02, 0, -PAGE_T / 2 + 0.004]} receiveShadow>
          <planeGeometry args={[W - 0.12, H - 0.12]} />
          <meshPhysicalMaterial map={textures.endpaper} roughness={0.9} />
        </mesh>

        {/* Gilt Edge Page Block */}
        <mesh position={[PAGE_W / 2 + 0.1, 0, -0.012]} material={pageMats} castShadow receiveShadow>
          <boxGeometry args={[PAGE_W, PAGE_H, PAGE_T - 0.04]} />
        </mesh>

        {/* Turning Leaves for Page Curl */}
        <TurningLeaves openRef={openRef} pageMap={textures.page} />

        {/* Rounded Antique Leather Spine */}
        <mesh geometry={spineGeo} position={[0.02, 0, 0]} material={leatherMat} castShadow receiveShadow />

        {/* 5 Raised Torus Ribs on the Spine with Gold Tooling */}
        {bands.map((y) => (
          <mesh key={y} position={[0.02, y, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
            <torusGeometry args={[0.262, 0.032, 12, 32, Math.PI]} />
            <meshPhysicalMaterial
              map={textures.leather.map}
              bumpMap={textures.leather.bumpMap}
              bumpScale={0.045}
              color="#ffffff"
              roughness={0.48}
              metalness={0.06}
              clearcoat={0.25}
            />
          </mesh>
        ))}

        {/* Headband cloth */}
        {[-1, 1].map((side) => (
          <mesh key={side} position={[0.08, side * (H / 2 - 0.02), 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.09, 0.09, 0.2, 20]} />
            <meshPhysicalMaterial map={textures.headband} roughness={0.7} metalness={0.15} />
          </mesh>
        ))}

        {/* Silk Crimson Bookmark Ribbon Draped over the Fore-edge */}
        <group ref={ribbon} position={[0.55, -H / 2 + 0.02, PAGE_T / 2 - 0.04]}>
          <mesh position={[0, -0.42, 0.02]} rotation={[0.06, 0, 0.03]} castShadow>
            <boxGeometry args={[0.065, 0.95, 0.008]} />
            <meshPhysicalMaterial
              color="#6b141a"
              roughness={0.42}
              sheen={1}
              sheenColor="#d22532"
              clearcoat={0.25}
            />
          </mesh>
        </group>

        {/* Front Cover with Pivot for Opening Animation */}
        <group ref={coverPivot} position={[0.02, 0, PAGE_T / 2]}>
          <mesh
            geometry={coverGeo}
            position={[W / 2 - 0.02, 0, COVER / 2]}
            material={coverMat}
            castShadow
            receiveShadow
            onClick={(e) => {
              e.stopPropagation();
              if (interactive && onBookClick) onBookClick();
            }}
            onPointerOver={(e) => {
              if (!interactive) return;
              e.stopPropagation();
              document.body.style.cursor = 'pointer';
              if (onPointerOver) onPointerOver();
            }}
            onPointerOut={() => {
              document.body.style.cursor = '';
              if (onPointerOut) onPointerOut();
            }}
          />

          <mesh position={[W / 2 - 0.01, 0, 0.003]}>
            <planeGeometry args={[W - 0.14, H - 0.14]} />
            <meshPhysicalMaterial map={textures.endpaper} roughness={0.88} side={THREE.DoubleSide} />
          </mesh>

          {/* 4 Brass Corners with 3D Bevels */}
          <BrassCorner x={0.22} y={H / 2 - 0.18} flipX={1} flipY={1} />
          <BrassCorner x={W - 0.26} y={H / 2 - 0.18} flipX={-1} flipY={1} />
          <BrassCorner x={0.22} y={-(H / 2 - 0.18)} flipX={1} flipY={-1} />
          <BrassCorner x={W - 0.26} y={-(H / 2 - 0.18)} flipX={-1} flipY={-1} />

          {/* Antique Brass Clasp Catch on Front */}
          <mesh position={[W - 0.16, 0.12, COVER + 0.01]} castShadow receiveShadow>
            <boxGeometry args={[0.1, 0.32, 0.04]} />
            <meshPhysicalMaterial color="#d4af37" metalness={0.95} roughness={0.22} clearcoat={0.5} />
          </mesh>
          <mesh position={[W - 0.16, 0.12, COVER + 0.03]} castShadow>
            <cylinderGeometry args={[0.018, 0.018, 0.08, 12]} />
            <meshPhysicalMaterial color="#e6d08a" metalness={1} roughness={0.18} />
          </mesh>
        </group>

        {/* Back Clasp Plate */}
        <mesh position={[W - 0.14, 0.12, -PAGE_T / 2 - COVER - 0.01]} castShadow>
          <boxGeometry args={[0.08, 0.28, 0.03]} />
          <meshPhysicalMaterial color="#d4af37" metalness={0.95} roughness={0.22} />
        </mesh>
      </group>
    </group>
  );
}

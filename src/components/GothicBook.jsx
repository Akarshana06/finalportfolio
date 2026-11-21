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
    pos.setXYZ(i, -LEAF_W / 2 + Math.cos(angle) * r, y + Math.sin(u * Math.PI) * curl * 0.012, Math.sin(angle) * r);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
}

function BrassCorner({ x, y, flipX, flipY }) {
  return (
    <group position={[x, y, COVER + 0.01]} scale={[flipX, flipY, 1]}>
      <mesh castShadow>
        <boxGeometry args={[0.22, 0.045, 0.018]} />
        <meshPhysicalMaterial color="#c4a056" metalness={0.92} roughness={0.28} clearcoat={0.35} />
      </mesh>
      <mesh position={[-0.087, -0.087, 0]} castShadow>
        <boxGeometry args={[0.045, 0.22, 0.018]} />
        <meshPhysicalMaterial color="#c4a056" metalness={0.92} roughness={0.28} clearcoat={0.35} />
      </mesh>
    </group>
  );
}

function TurningLeaves({ openRef, pageMap }) {
  const geos = useMemo(() => Array.from({ length: 7 }, makeLeafGeometry), []);
  const curls = [0.22, 0.38, 0.55, 0.78, 1.05, 1.32, 1.58];

  useFrame(() => {
    const t = openRef.current?.v ?? 0;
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

export default function GothicBook({ coverPivot, bookRoot, onBookClick, interactive, openRef }) {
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

  const pageMats = useMemo(() => [
    new THREE.MeshPhysicalMaterial({ map: textures.edgeX, roughness: 0.88, color: '#e2d2b0' }),
    new THREE.MeshPhysicalMaterial({ color: '#6a5134', roughness: 0.95 }),
    new THREE.MeshPhysicalMaterial({ map: textures.edgeY, roughness: 0.88, color: '#e2d2b0' }),
    new THREE.MeshPhysicalMaterial({ map: textures.edgeY, roughness: 0.88, color: '#d9c7a2' }),
    new THREE.MeshPhysicalMaterial({ map: textures.page, roughness: 0.9, color: '#efe6d2' }),
    new THREE.MeshPhysicalMaterial({ map: textures.page, roughness: 0.9, color: '#e4d5b4' }),
  ], [textures]);

  const leatherMat = useMemo(() => new THREE.MeshPhysicalMaterial({
    map: textures.leather.map,
    bumpMap: textures.leather.bumpMap,
    bumpScale: 0.055,
    color: '#c4a882',
    roughness: 0.58,
    metalness: 0.03,
    clearcoat: 0.18,
    clearcoatRoughness: 0.52,
    sheen: 0.55,
    sheenColor: new THREE.Color('#7a4a28'),
    sheenRoughness: 0.62,
  }), [textures]);

  const coverMat = useMemo(() => new THREE.MeshPhysicalMaterial({
    map: textures.cover.map,
    bumpMap: textures.cover.bumpMap,
    bumpScale: 0.05,
    roughnessMap: textures.cover.roughnessMap,
    color: '#e8d4b0',
    roughness: 0.52,
    metalness: 0.08,
    clearcoat: 0.28,
    clearcoatRoughness: 0.4,
    sheen: 0.45,
    sheenColor: new THREE.Color('#8d5a30'),
    sheenRoughness: 0.55,
  }), [textures]);

  useFrame(() => {
    const t = performance.now() * 0.001;
    if (ribbon.current) {
      ribbon.current.rotation.z = Math.sin(t * 1.4) * 0.08;
      ribbon.current.rotation.x = 0.12 + Math.sin(t * 1.1) * 0.04;
    }
    if (!bookRoot.current || !interactive) return;
    const base = bookRoot.current.userData.baseY ?? -0.16;
    const rest = bookRoot.current.userData.restRot || { x: -0.16, y: -0.34, z: 0.02 };
    bookRoot.current.position.y = base + Math.sin(t * 0.7) * 0.008;
    bookRoot.current.rotation.x = rest.x + Math.sin(t * 0.32) * 0.01;
    bookRoot.current.rotation.y = rest.y + Math.sin(t * 0.27) * 0.016;
    bookRoot.current.rotation.z = rest.z + Math.sin(t * 0.4) * 0.006;
  });

  const boardZBack = -PAGE_T / 2 - COVER / 2;
  const bands = [-1.22, -0.61, 0, 0.61, 1.22];

  return (
    <group ref={bookRoot} position={[0, -3.6, 0]} rotation={[-0.48, -0.58, 0.1]} scale={0.18}>
      <group position={[-W / 2, 0, 0]}>
      <mesh geometry={coverGeo} position={[W / 2, 0, boardZBack]} material={leatherMat} castShadow receiveShadow />
      <mesh position={[W / 2 + 0.02, 0, -PAGE_T / 2 + 0.004]} receiveShadow>
        <planeGeometry args={[W - 0.12, H - 0.12]} />
        <meshPhysicalMaterial map={textures.endpaper} roughness={0.9} />
      </mesh>

      <mesh position={[PAGE_W / 2 + 0.1, 0, -0.012]} material={pageMats} castShadow receiveShadow>
        <boxGeometry args={[PAGE_W, PAGE_H, PAGE_T - 0.04]} />
      </mesh>

      <TurningLeaves openRef={openRef} pageMap={textures.page} />

      <mesh geometry={spineGeo} position={[0.02, 0, 0]} material={leatherMat} castShadow />

      {bands.map((y) => (
        <mesh key={y} position={[0.02, y, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <torusGeometry args={[0.262, 0.03, 10, 28, Math.PI]} />
          <meshPhysicalMaterial
            map={textures.leather.map}
            bumpMap={textures.leather.bumpMap}
            bumpScale={0.04}
            color="#b08960"
            roughness={0.5}
            metalness={0.06}
            clearcoat={0.2}
          />
        </mesh>
      ))}

      {[-1, 1].map((side) => (
        <mesh key={side} position={[0.08, side * (H / 2 - 0.02), 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.09, 0.09, 0.2, 20]} />
          <meshPhysicalMaterial map={textures.headband} roughness={0.7} metalness={0.15} />
        </mesh>
      ))}

      <group ref={ribbon} position={[0.55, H / 2 - 0.02, PAGE_T / 2 - 0.04]}>
        <mesh position={[0, -0.42, 0.02]} rotation={[0.08, 0, 0.04]} castShadow>
          <boxGeometry args={[0.055, 0.85, 0.006]} />
          <meshPhysicalMaterial color="#6b1c22" roughness={0.55} sheen={1} sheenColor="#a33" />
        </mesh>
      </group>

      <group ref={coverPivot} position={[0.02, 0, PAGE_T / 2]}>
        <mesh
          geometry={coverGeo}
          position={[W / 2 - 0.02, 0, COVER / 2]}
          material={coverMat}
          castShadow
          receiveShadow
          onClick={(event) => {
            event.stopPropagation();
            if (interactive) onBookClick();
          }}
          onPointerOver={(event) => {
            if (!interactive) return;
            event.stopPropagation();
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={() => {
            document.body.style.cursor = '';
          }}
        />
        <mesh position={[W / 2 - 0.01, 0, 0.003]}>
          <planeGeometry args={[W - 0.14, H - 0.14]} />
          <meshPhysicalMaterial map={textures.endpaper} roughness={0.88} side={THREE.DoubleSide} />
        </mesh>
        <BrassCorner x={0.22} y={H / 2 - 0.18} flipX={1} flipY={1} />
        <BrassCorner x={W - 0.26} y={H / 2 - 0.18} flipX={-1} flipY={1} />
        <BrassCorner x={0.22} y={-(H / 2 - 0.18)} flipX={1} flipY={-1} />
        <BrassCorner x={W - 0.26} y={-(H / 2 - 0.18)} flipX={-1} flipY={-1} />
        <mesh position={[W - 0.16, 0.12, COVER + 0.01]} castShadow>
          <boxGeometry args={[0.1, 0.32, 0.04]} />
          <meshPhysicalMaterial color="#c9a44a" metalness={0.95} roughness={0.22} clearcoat={0.5} />
        </mesh>
        <mesh position={[W - 0.16, 0.12, COVER + 0.03]} rotation={[0, 0, 0]} castShadow>
          <cylinderGeometry args={[0.018, 0.018, 0.08, 12]} />
          <meshPhysicalMaterial color="#e6d08a" metalness={1} roughness={0.18} />
        </mesh>
      </group>

      <mesh position={[W - 0.14, 0.12, -PAGE_T / 2 - COVER - 0.01]} castShadow>
        <boxGeometry args={[0.08, 0.28, 0.03]} />
        <meshPhysicalMaterial color="#c9a44a" metalness={0.95} roughness={0.22} />
      </mesh>
      </group>
    </group>
  );
}

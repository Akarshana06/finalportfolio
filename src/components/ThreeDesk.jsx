import { useMemo } from 'react';
import * as THREE from 'three';

function makeContactShadowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  // Realistic contact shadow: dense core right under the book spine/edges,
  // smoothly feathering out into an ambient occlusion penumbra
  const g = ctx.createRadialGradient(256, 256, 20, 256, 256, 240);
  g.addColorStop(0, 'rgba(0, 0, 0, 0.98)');
  g.addColorStop(0.2, 'rgba(5, 3, 2, 0.88)');
  g.addColorStop(0.5, 'rgba(12, 8, 4, 0.50)');
  g.addColorStop(0.75, 'rgba(15, 10, 5, 0.16)');
  g.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function makeSpotlightSheenTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  // Soft specular reflection pool where the overhead spotlight illuminates the polished wood
  const g = ctx.createRadialGradient(256, 256, 15, 256, 256, 240);
  g.addColorStop(0, 'rgba(255, 250, 242, 0.38)');
  g.addColorStop(0.28, 'rgba(240, 225, 200, 0.20)');
  g.addColorStop(0.65, 'rgba(200, 170, 130, 0.06)');
  g.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export default function ThreeDesk({ isOpen }) {
  const shadowMap = useMemo(() => makeContactShadowTexture(), []);
  const sheenMap = useMemo(() => makeSpotlightSheenTexture(), []);

  // Desk top surface elevation in world coordinates
  const deskY = -0.32;

  return (
    <group position={[0, deskY, 0]}>
      {/* 1. Dynamic Three.js Shadow Catcher:
          Receives real-time 3D shadows cast by the antique book, pages, and clasp
          onto the authentic photographic desk surface without blocking the wood grain */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[18, 12]} />
        <shadowMaterial transparent opacity={0.68} />
      </mesh>

      {/* 2. Realistic Ambient Occlusion Contact Shadow Directly Under the Book */}
      <mesh
        rotation={[-Math.PI / 2, 0, -0.32]}
        position={[isOpen ? 0.22 : 0.12, 0.002, 0.20]}
        scale={[isOpen ? 5.8 : 3.6, 4.4, 1]}
      >
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial
          map={shadowMap}
          transparent
          opacity={0.92}
          depthWrite={false}
          blending={THREE.NormalBlending}
        />
      </mesh>

      {/* 3. Soft Specular Sheen Pool where the White Spotlight strikes the French-polished mahogany */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0.15, 0.001, 0.25]}
        scale={[5.4, 4.2, 1]}
      >
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial
          map={sheenMap}
          transparent
          opacity={0.34}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
    </group>
  );
}

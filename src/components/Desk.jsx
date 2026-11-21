import { useMemo } from 'react';
import * as THREE from 'three';
import { makeDeskRoughnessTexture, makeDeskTexture } from '../lib/textures.js';

function makeContactShadowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  const g = ctx.createRadialGradient(256, 256, 40, 256, 256, 250);
  g.addColorStop(0, 'rgba(0, 0, 0, 0.95)');
  g.addColorStop(0.35, 'rgba(0, 0, 0, 0.7)');
  g.addColorStop(0.7, 'rgba(0, 0, 0, 0.25)');
  g.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export default function Desk({ isOpen }) {
  const deskMap = useMemo(() => makeDeskTexture(), []);
  const roughMap = useMemo(() => makeDeskRoughnessTexture(), []);
  const shadowMap = useMemo(() => makeContactShadowTexture(), []);

  return (
    <group position={[0, 0, 0]}>
      {/* Real Walnut Table Surface */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.005, 0]} receiveShadow>
        <planeGeometry args={[28, 28, 1, 1]} />
        <meshStandardMaterial
          map={deskMap}
          roughnessMap={roughMap}
          roughness={0.62}
          metalness={0.04}
          color="#caa580"
        />
      </mesh>

      {/* Realistic Contact Shadow Under Book */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[isOpen ? 0 : 0.05, 0.001, 0]}
        scale={[isOpen ? 6.2 : 3.6, 4.8, 1]}
      >
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial
          map={shadowMap}
          transparent
          opacity={0.82}
          depthWrite={false}
        />
      </mesh>

      {/* Deep Room Floor / Vignette Below Desk */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.06, 0]}>
        <planeGeometry args={[40, 40]} />
        <meshBasicMaterial color="#040302" />
      </mesh>
    </group>
  );
}

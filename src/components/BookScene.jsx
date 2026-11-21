import { useEffect, useRef } from 'react';
import * as THREE from 'three';

const BOOK_WIDTH = 3.54;
const BOOK_DEPTH = 4.56;
const PAGE_WIDTH = 3.3;
const PAGE_DEPTH = 4.3;
const COVER_THICKNESS = 0.12;
const COVER_HINGE_X = -BOOK_WIDTH / 2;
const OPEN_ANGLE = Math.PI * 0.94;

function seededNoise(seed) {
  let value = seed;
  return () => {
    value = (value * 16807) % 2147483647;
    return (value - 1) / 2147483646;
  };
}

function makeCanvasTexture(canvas, color = true) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function makeLeatherTextures() {
  const width = 1024;
  const height = 1320;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  const random = seededNoise(1407);

  const leather = context.createLinearGradient(0, 0, width, height);
  leather.addColorStop(0, '#5a4430');
  leather.addColorStop(0.27, '#403020');
  leather.addColorStop(0.64, '#33271d');
  leather.addColorStop(1, '#56432c');
  context.fillStyle = leather;
  context.fillRect(0, 0, width, height);

  const vignette = context.createRadialGradient(width * 0.53, height * 0.44, 60, width * 0.5, height * 0.5, height * 0.78);
  vignette.addColorStop(0, 'rgba(139, 106, 62, .15)');
  vignette.addColorStop(1, 'rgba(12, 9, 6, .42)');
  context.fillStyle = vignette;
  context.fillRect(0, 0, width, height);

  for (let index = 0; index < 26000; index += 1) {
    const alpha = random() * 0.14;
    context.fillStyle = random() > 0.48 ? `rgba(230, 207, 164, ${alpha})` : `rgba(8, 6, 4, ${alpha})`;
    const x = random() * width;
    const y = random() * height;
    context.beginPath();
    context.ellipse(x, y, random() * 3.2 + 0.25, random() * 1.8 + 0.2, random() * Math.PI, 0, Math.PI * 2);
    context.fill();
  }

  const foil = context.createLinearGradient(100, 200, 890, 1120);
  foil.addColorStop(0, '#816743');
  foil.addColorStop(0.45, '#d1b77f');
  foil.addColorStop(1, '#80633d');
  context.strokeStyle = foil;
  context.lineWidth = 4;
  context.strokeRect(53, 48, width - 106, height - 96);
  context.globalAlpha = 0.63;
  context.lineWidth = 1.5;
  context.strokeRect(68, 63, width - 136, height - 126);
  context.globalAlpha = 1;

  const drawCorner = (x, y, flipX, flipY) => {
    context.save();
    context.translate(x, y);
    context.scale(flipX, flipY);
    context.strokeStyle = 'rgba(197, 166, 111, .82)';
    context.lineWidth = 2.2;
    context.beginPath();
    context.moveTo(0, 83);
    context.bezierCurveTo(5, 34, 30, 5, 83, 0);
    context.bezierCurveTo(50, 10, 43, 30, 59, 37);
    context.bezierCurveTo(77, 43, 92, 23, 76, 17);
    context.bezierCurveTo(65, 13, 61, 26, 69, 29);
    context.moveTo(9, 65);
    context.bezierCurveTo(29, 58, 39, 48, 43, 27);
    context.stroke();
    context.restore();
  };
  drawCorner(88, 84, 1, 1);
  drawCorner(width - 88, 84, -1, 1);
  drawCorner(88, height - 84, 1, -1);
  drawCorner(width - 88, height - 84, -1, -1);

  context.textAlign = 'center';
  context.fillStyle = '#d8c49b';
  context.font = '500 20px "DM Sans", sans-serif';
  context.letterSpacing = '9px';
  context.fillText('A PERSONAL COLLECTION', width / 2, 322);
  context.strokeStyle = 'rgba(210, 184, 132, .8)';
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(width / 2 - 65, 375);
  context.lineTo(width / 2 + 65, 375);
  context.stroke();

  context.fillStyle = '#eadbbd';
  context.font = '400 139px "IM Fell English", Georgia, serif';
  context.letterSpacing = '-4px';
  context.fillText('The Making', width / 2, 535);
  context.fillText('of Things', width / 2, 670);
  context.fillStyle = '#c7a978';
  context.font = 'italic 400 61px "Cormorant Garamond", Georgia, serif';
  context.fillText('a life in chapters', width / 2, 765);

  context.fillStyle = '#d8c49b';
  context.font = '500 17px "DM Sans", sans-serif';
  context.letterSpacing = '5px';
  context.textAlign = 'left';
  context.fillText('AKARSHANA', 94, height - 105);
  context.textAlign = 'right';
  context.fillText('VOL. I  ·  2025', width - 94, height - 105);

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = width;
  bumpCanvas.height = height;
  const bumpContext = bumpCanvas.getContext('2d');
  bumpContext.fillStyle = '#808080';
  bumpContext.fillRect(0, 0, width, height);
  const bumpRandom = seededNoise(2509);
  for (let index = 0; index < 34000; index += 1) {
    const value = Math.floor(95 + bumpRandom() * 70);
    bumpContext.fillStyle = `rgba(${value}, ${value}, ${value}, .13)`;
    bumpContext.fillRect(bumpRandom() * width, bumpRandom() * height, 1.5 + bumpRandom() * 4, 1 + bumpRandom() * 3);
  }

  const inside = document.createElement('canvas');
  inside.width = 512;
  inside.height = 512;
  const insideContext = inside.getContext('2d');
  const endpaper = insideContext.createLinearGradient(0, 0, 512, 512);
  endpaper.addColorStop(0, '#26332c');
  endpaper.addColorStop(0.5, '#17231f');
  endpaper.addColorStop(1, '#394031');
  insideContext.fillStyle = endpaper;
  insideContext.fillRect(0, 0, 512, 512);
  insideContext.strokeStyle = 'rgba(190, 159, 105, .74)';
  insideContext.lineWidth = 3;
  insideContext.strokeRect(28, 28, 456, 456);
  insideContext.lineWidth = 1;
  insideContext.strokeRect(39, 39, 434, 434);
  insideContext.fillStyle = '#c7ae7e';
  insideContext.textAlign = 'center';
  insideContext.font = 'italic 38px "Cormorant Garamond", Georgia, serif';
  insideContext.fillText('Ex libris', 256, 226);
  insideContext.font = '18px "DM Sans", sans-serif';
  insideContext.letterSpacing = '4px';
  insideContext.fillText('AKARSHANA', 256, 276);
  insideContext.font = '25px Georgia, serif';
  insideContext.fillText('✳', 256, 335);

  return {
    cover: makeCanvasTexture(canvas),
    bump: makeCanvasTexture(bumpCanvas, false),
    inside: makeCanvasTexture(inside),
  };
}

function makeTableTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const context = canvas.getContext('2d');
  const wood = context.createLinearGradient(0, 0, 0, canvas.height);
  wood.addColorStop(0, '#171512');
  wood.addColorStop(0.48, '#211d18');
  wood.addColorStop(1, '#12110f');
  context.fillStyle = wood;
  context.fillRect(0, 0, canvas.width, canvas.height);

  const random = seededNoise(391);
  for (let index = 0; index < 380; index += 1) {
    const y = random() * canvas.height;
    const drift = random() * 24;
    context.beginPath();
    context.moveTo(0, y);
    context.bezierCurveTo(canvas.width * 0.28, y - drift, canvas.width * 0.68, y + drift, canvas.width, y - drift * 0.2);
    context.strokeStyle = `rgba(${random() > 0.45 ? '161, 125, 79' : '0, 0, 0'}, ${random() * 0.055})`;
    context.lineWidth = random() * 3 + 0.4;
    context.stroke();
  }
  for (let index = 0; index < 12000; index += 1) {
    const tone = random() > 0.5 ? '190, 170, 137' : '0, 0, 0';
    context.fillStyle = `rgba(${tone}, ${random() * 0.035})`;
    context.fillRect(random() * canvas.width, random() * canvas.height, 1 + random() * 3, 1);
  }
  return makeCanvasTexture(canvas);
}

function addPages(group, pageMaterial) {
  const pageBlock = new THREE.Mesh(
    new THREE.BoxGeometry(PAGE_WIDTH, 0.2, PAGE_DEPTH),
    pageMaterial,
  );
  pageBlock.position.set(0.055, 0.17, 0);
  pageBlock.castShadow = true;
  pageBlock.receiveShadow = true;
  group.add(pageBlock);

  const pageRule = new THREE.MeshStandardMaterial({ color: '#c3b69a', roughness: 0.88 });
  for (let index = 0; index < 18; index += 1) {
    const y = 0.083 + index * 0.0105;
    const line = new THREE.Mesh(
      new THREE.BoxGeometry(PAGE_WIDTH - 0.035, 0.002, PAGE_DEPTH - 0.045),
      pageRule,
    );
    line.position.set(0.055, y, 0);
    group.add(line);
  }
}

export default function BookScene({ onOpen, isOpen }) {
  const containerRef = useRef(null);
  const openRef = useRef(onOpen);
  const stateRef = useRef(isOpen);

  useEffect(() => {
    openRef.current = onOpen;
  }, [onOpen]);

  useEffect(() => {
    stateRef.current = isOpen;
  }, [isOpen]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
    camera.position.set(0, 7.8, 10.6);
    camera.lookAt(0, 0.25, 0);

    const renderer = new THREE.WebGLRenderer({
      alpha: false,
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.setAttribute('aria-label', 'Interactive 3D leather book lying open on a dark writing desk. Click the cover to open it.');
    renderer.domElement.setAttribute('role', 'button');
    renderer.domElement.tabIndex = 0;
    container.appendChild(renderer.domElement);

    scene.background = new THREE.Color('#13120f');
    const tableTexture = makeTableTexture();
    tableTexture.wrapS = THREE.RepeatWrapping;
    tableTexture.wrapT = THREE.RepeatWrapping;
    tableTexture.repeat.set(2.5, 2.5);
    const table = new THREE.Mesh(
      new THREE.PlaneGeometry(100, 100),
      new THREE.MeshStandardMaterial({ map: tableTexture, color: '#b4a187', roughness: 0.9, metalness: 0.02 }),
    );
    table.rotation.x = -Math.PI / 2;
    table.position.y = -0.02;
    table.receiveShadow = true;
    scene.add(table);

    scene.add(new THREE.HemisphereLight(0xdcc9a6, 0x19140e, 1.65));
    const keyLight = new THREE.DirectionalLight(0xffe1b4, 3.2);
    keyLight.position.set(-4.5, 8, 5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.left = -5;
    keyLight.shadow.camera.right = 5;
    keyLight.shadow.camera.top = 7;
    keyLight.shadow.camera.bottom = -5;
    keyLight.shadow.bias = -0.00015;
    keyLight.shadow.normalBias = 0.035;
    keyLight.shadow.radius = 5;
    scene.add(keyLight);

    const warmSoftbox = new THREE.PointLight(0xc19054, 16, 15, 2);
    warmSoftbox.position.set(4, 4.2, -3.2);
    scene.add(warmSoftbox);
    const coolFill = new THREE.PointLight(0x8d9b93, 5.5, 13, 2);
    coolFill.position.set(-4.5, 3.4, 1.8);
    scene.add(coolFill);

    const book = new THREE.Group();
    book.position.y = 0.035;
    book.rotation.y = -0.08;
    scene.add(book);

    const pageMaterial = new THREE.MeshStandardMaterial({
      color: '#e4d7bb',
      roughness: 0.91,
      metalness: 0.015,
    });
    addPages(book, pageMaterial);

    const underBoard = new THREE.Mesh(
      new THREE.BoxGeometry(BOOK_WIDTH, 0.12, BOOK_DEPTH),
      new THREE.MeshStandardMaterial({ color: '#34271b', roughness: 0.82 }),
    );
    underBoard.position.set(0, 0.055, 0);
    underBoard.castShadow = true;
    underBoard.receiveShadow = true;
    book.add(underBoard);

    const spine = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.16, BOOK_DEPTH - 0.1, 24, 1, false),
      new THREE.MeshStandardMaterial({ color: '#302319', roughness: 0.68 }),
    );
    spine.rotation.x = Math.PI / 2;
    spine.position.set(COVER_HINGE_X + 0.005, 0.245, 0);
    spine.castShadow = true;
    book.add(spine);

    const textures = makeLeatherTextures();
    const leather = new THREE.MeshStandardMaterial({
      color: '#c9b083',
      map: textures.cover,
      bumpMap: textures.bump,
      bumpScale: 0.045,
      roughness: 0.59,
      metalness: 0.16,
    });
    const endpaper = new THREE.MeshStandardMaterial({
      color: '#c7b18a',
      map: textures.inside,
      roughness: 0.77,
      metalness: 0.08,
    });
    const edgeLeather = new THREE.MeshStandardMaterial({ color: '#463522', roughness: 0.68 });
    const coverGeometry = new THREE.BoxGeometry(BOOK_WIDTH, COVER_THICKNESS, BOOK_DEPTH, 8, 1, 12);
    const hinge = new THREE.Group();
    hinge.position.set(COVER_HINGE_X, 0.295, 0);
    book.add(hinge);

    const cover = new THREE.Mesh(coverGeometry, [
      edgeLeather,
      edgeLeather,
      leather,
      endpaper,
      edgeLeather,
      edgeLeather,
    ]);
    cover.position.set(BOOK_WIDTH / 2, 0.045, 0);
    cover.castShadow = true;
    cover.receiveShadow = true;
    hinge.add(cover);

    const gold = new THREE.MeshStandardMaterial({ color: '#b99a60', metalness: 0.76, roughness: 0.29 });
    [-1.43, -1.28, 1.28, 1.43].forEach((z) => {
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.018, 0.022), gold);
      band.position.set(COVER_HINGE_X + 0.02, 0.25, z);
      band.castShadow = true;
      book.add(band);
    });

    const bookmark = new THREE.Mesh(
      new THREE.BoxGeometry(0.055, 0.018, 1.7),
      new THREE.MeshStandardMaterial({ color: '#762d25', roughness: 0.72 }),
    );
    bookmark.position.set(0.94, 0.29, 1.2);
    bookmark.rotation.x = -0.08;
    book.add(bookmark);

    const resize = () => {
      const width = Math.max(container.clientWidth, 1);
      const height = Math.max(container.clientHeight, 1);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.position.set(width < 560 ? 0.2 : 0, width < 560 ? 9.1 : 7.8, width < 560 ? 12.4 : 10.6);
      camera.lookAt(0, 0.2, 0);
      camera.updateProjectionMatrix();
      keyLight.shadow.camera.updateProjectionMatrix();
    };
    resize();
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(container);

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const updatePointer = (event) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const overBook = raycaster.intersectObjects([cover, underBoard, pageMaterial], false).length > 0;
      renderer.domElement.style.cursor = overBook ? 'pointer' : 'default';
      return overBook;
    };

    const activate = () => {
      if (!stateRef.current) openRef.current();
    };
    const onPointerMove = (event) => updatePointer(event);
    const onKeyDown = (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        activate();
      }
    };
    const onClick = (event) => {
      if (updatePointer(event)) activate();
    };
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('click', onClick);
    renderer.domElement.addEventListener('keydown', onKeyDown);

    const clock = new THREE.Clock();
    let animationProgress = isOpen ? 1 : 0;
    const frame = () => {
      const elapsed = clock.getElapsedTime();
      const animationTarget = stateRef.current ? 1 : 0;
      const step = Math.min(1, clock.getDelta() / 1.55);
      animationProgress = THREE.MathUtils.damp(animationProgress, animationTarget, 3.2, step);
      if (Math.abs(animationProgress - animationTarget) < 0.001) animationProgress = animationTarget;
      const eased = animationProgress * animationProgress * (3 - 2 * animationProgress);
      hinge.rotation.z = OPEN_ANGLE * eased;

      const breathing = Math.sin(elapsed * 0.42) * 0.003;
      book.position.y = 0.035 + breathing;
      if (!stateRef.current) {
        book.rotation.y = -0.08 + Math.sin(elapsed * 0.24) * 0.018;
        book.rotation.z = Math.sin(elapsed * 0.2) * 0.008;
      } else {
        book.rotation.y += (-0.035 - book.rotation.y) * 0.025;
        book.rotation.z += (0 - book.rotation.z) * 0.025;
      }
      renderer.render(scene, camera);
    };
    renderer.setAnimationLoop(frame);

    return () => {
      renderer.setAnimationLoop(null);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('click', onClick);
      renderer.domElement.removeEventListener('keydown', onKeyDown);
      scene.traverse((object) => {
        if (object.isMesh) {
          object.geometry.dispose();
          if (Array.isArray(object.material)) object.material.forEach((material) => material.dispose());
          else object.material.dispose();
        }
      });
      textures.cover.dispose();
      textures.bump.dispose();
      textures.inside.dispose();
      tableTexture.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return <div className={`book-canvas ${isOpen ? 'book-canvas-open' : ''}`} ref={containerRef} />;
}

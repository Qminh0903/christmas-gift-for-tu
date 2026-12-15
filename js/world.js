// js/world.js
// Thế giới Giáng Sinh 3D ban đêm, cây thông, nhà "NHÀ CỦA TÚ VÀ MINH", lửa trại, đền cổ tích, quà & rương bí mật

import * as THREE from 'three';

function createTextSprite(lines, options = {}) {
  const {
    fontSize = 36,
    fontFamily = 'Quicksand, sans-serif',
    bgColor = 'rgba(12, 20, 36, 0.78)',
    borderColor = 'rgba(255, 215, 115, 0.85)',
    textColor = '#fff8e7',
    paddingX = 28,
    paddingY = 18,
    worldScale = 4.2
  } = options;

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  ctx.font = `700 ${fontSize}px ${fontFamily}`;

  const lineList = Array.isArray(lines) ? lines : [lines];
  let maxWidth = 0;
  for (const line of lineList) {
    const w = ctx.measureText(line.text).width;
    if (w > maxWidth) maxWidth = w;
  }

  const lineHeight = fontSize * 1.32;
  canvas.width = Math.ceil(maxWidth + paddingX * 2);
  canvas.height = Math.ceil(lineList.length * lineHeight + paddingY * 2);

  const r = 22;
  ctx.fillStyle = bgColor;
  ctx.beginPath();
  ctx.roundRect(4, 4, canvas.width - 8, canvas.height - 8, r);
  ctx.fill();

  ctx.lineWidth = 3;
  ctx.strokeStyle = borderColor;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  lineList.forEach((item, idx) => {
    const y = paddingY + idx * lineHeight + lineHeight / 2;
    ctx.font = item.font || `700 ${fontSize}px ${fontFamily}`;
    ctx.fillStyle = item.color || textColor;
    ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
    ctx.shadowBlur = 8;
    ctx.fillText(item.text, canvas.width / 2, y);
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;

  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: true
  });

  const sprite = new THREE.Sprite(material);
  const aspect = canvas.width / canvas.height;
  sprite.scale.set(worldScale * aspect, worldScale, 1);
  return sprite;
}

function createWoodTexture(baseHex = '#6e4327', grainHex = '#4d2d18') {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = grainHex;
  ctx.lineWidth = 2;
  for (let y = 0; y < 256; y += 12) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= 256; x += 32) {
      ctx.lineTo(x, y + Math.sin(x * 0.04 + y) * 3);
    }
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class ChristmasWorld {
  constructor(scene) {
    this.scene = scene;
    this.colliders = [];
    this.treeLights = [];
    this.fireParticles = [];
    this.chestSparkles = [];
    this.giftItems = [];
    this.celebrationBursts = [];

    this.houseDoorPos = new THREE.Vector3(11.5, 0, -9.5);
    this.secretChestPos = new THREE.Vector3(0, 0, 4.4);

    this.secretChestGroup = new THREE.Group();
    this.chestLidPivot = new THREE.Group();
    this.chestPromptSprite = null;
    this.questSignSprite = null;
    this.chestOpened = false;
    this.chestOpeningProgress = 0;

    this.setupLightingAndSky();
    this.setupGroundAndPaths();
    this.setupSnowfall();
    this.setupGrandChristmasTree();
    this.setupCabinHouse();
    this.setupCampfire();
    this.setupWinterShrine();
    this.setupForestTreesAndLights();
    this.setupQuestGifts();
    this.setupSecretGiftBox();
  }

  setupLightingAndSky() {
    this.scene.background = new THREE.Color(0x070e1c);
    this.scene.fog = new THREE.FogExp2(0x0b172c, 0.0135);

    const hemiLight = new THREE.HemisphereLight(0x5b82b8, 0x1e2c42, 0.85);
    this.scene.add(hemiLight);

    const moonLight = new THREE.DirectionalLight(0xc9dfff, 1.15);
    moonLight.position.set(-28, 42, -26);
    moonLight.castShadow = true;
    moonLight.shadow.mapSize.width = 2048;
    moonLight.shadow.mapSize.height = 2048;
    moonLight.shadow.camera.near = 5;
    moonLight.shadow.camera.far = 120;
    const d = 42;
    moonLight.shadow.camera.left = -d;
    moonLight.shadow.camera.right = d;
    moonLight.shadow.camera.top = d;
    moonLight.shadow.camera.bottom = -d;
    moonLight.shadow.bias = -0.0005;
    this.scene.add(moonLight);

    const moonMat = new THREE.MeshBasicMaterial({ color: 0xfff6d6 });
    const moonMesh = new THREE.Mesh(new THREE.SphereGeometry(5.2, 32, 32), moonMat);
    moonMesh.position.set(-48, 46, -68);
    this.scene.add(moonMesh);

    const moonHalo = new THREE.Mesh(
      new THREE.SphereGeometry(6.8, 32, 32),
      new THREE.MeshBasicMaterial({
        color: 0xdbeafe,
        transparent: true,
        opacity: 0.22
      })
    );
    moonHalo.position.copy(moonMesh.position);
    this.scene.add(moonHalo);

    const starCount = 950;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(Math.random() * 0.85 + 0.1);
      const radius = 85 + Math.random() * 25;
      starPositions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      starPositions[i * 3 + 1] = Math.abs(radius * Math.cos(phi)) + 6;
      starPositions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.55,
      transparent: true,
      opacity: 0.9
    });
    this.starsPoints = new THREE.Points(starGeo, starMat);
    this.scene.add(this.starsPoints);
  }

  setupGroundAndPaths() {
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0xeaf4ff,
      roughness: 0.92,
      metalness: 0.02
    });
    const ground = new THREE.Mesh(new THREE.CircleGeometry(95, 64), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.scene.add(ground);

    const pathMat = new THREE.MeshStandardMaterial({
      color: 0xd6e6f7,
      roughness: 0.78,
      metalness: 0.05
    });

    const pathPoints = [
      new THREE.Vector3(0, 0.03, 2),
      new THREE.Vector3(4, 0.03, -2),
      new THREE.Vector3(8, 0.03, -6),
      new THREE.Vector3(11.5, 0.03, -9.5),
      new THREE.Vector3(2, 0.03, -13),
      new THREE.Vector3(-8, 0.03, -18),
      new THREE.Vector3(-15, 0.03, -21)
    ];

    for (let i = 0; i < pathPoints.length - 1; i++) {
      const a = pathPoints[i];
      const b = pathPoints[i + 1];
      const dist = a.distanceTo(b);
      const seg = new THREE.Mesh(new THREE.BoxGeometry(dist + 0.8, 0.06, 2.2), pathMat);
      seg.position.set((a.x + b.x) / 2, 0.02, (a.z + b.z) / 2);
      seg.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x);
      seg.receiveShadow = true;
      this.scene.add(seg);
    }
  }

  setupSnowfall() {
    const createSnowLayer = (count, size, spreadXZ, heightTop, opacity) => {
      const positions = new Float32Array(count * 3);
      const speeds = new Float32Array(count);
      const drifts = new Float32Array(count);

      for (let i = 0; i < count; i++) {
        positions[i * 3] = (Math.random() - 0.5) * spreadXZ;
        positions[i * 3 + 1] = Math.random() * heightTop;
        positions[i * 3 + 2] = (Math.random() - 0.5) * spreadXZ;
        speeds[i] = 1.6 + Math.random() * 2.4;
        drifts[i] = Math.random() * Math.PI * 2;
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const mat = new THREE.PointsMaterial({
        color: 0xffffff,
        size,
        transparent: true,
        opacity,
        depthWrite: false
      });

      const points = new THREE.Points(geo, mat);
      this.scene.add(points);
      return { points, positions, speeds, drifts, spreadXZ, heightTop };
    };

    this.snowNear = createSnowLayer(900, 0.22, 65, 28, 0.9);
    this.snowFar = createSnowLayer(1100, 0.14, 120, 36, 0.55);
  }

  setupGrandChristmasTree() {
    const treeGroup = new THREE.Group();
    treeGroup.position.set(0, 0, 0);
    this.scene.add(treeGroup);
    this.colliders.push({ x: 0, z: 0, radius: 2.3 });

    const trunkMat = new THREE.MeshStandardMaterial({
      map: createWoodTexture('#54331d', '#361f10'),
      roughness: 0.9
    });
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.95, 2.4, 16), trunkMat);
    trunk.position.y = 1.2;
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    treeGroup.add(trunk);

    const foliageMat = new THREE.MeshStandardMaterial({
      color: 0x164a32,
      roughness: 0.82,
      metalness: 0.04
    });

    const snowCapMat = new THREE.MeshStandardMaterial({
      color: 0xf4f9ff,
      roughness: 0.88
    });

    const tiers = [
      { radius: 4.4, height: 3.4, y: 3.2 },
      { radius: 3.55, height: 3.0, y: 5.2 },
      { radius: 2.7, height: 2.6, y: 7.0 },
      { radius: 1.9, height: 2.2, y: 8.6 },
      { radius: 1.15, height: 1.7, y: 9.9 }
    ];

    tiers.forEach((t) => {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(t.radius, t.height, 24), foliageMat);
      cone.position.y = t.y;
      cone.castShadow = true;
      cone.receiveShadow = true;
      treeGroup.add(cone);

      const snowCap = new THREE.Mesh(
        new THREE.ConeGeometry(t.radius * 0.72, t.height * 0.42, 24),
        snowCapMat
      );
      snowCap.position.y = t.y + t.height * 0.31;
      treeGroup.add(snowCap);
    });

    const starMat = new THREE.MeshStandardMaterial({
      color: 0xffd166,
      emissive: 0xffb703,
      emissiveIntensity: 1.3,
      roughness: 0.25,
      metalness: 0.4
    });
    const starCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.75, 0), starMat);
    starCore.position.y = 11.15;
    starCore.scale.set(1, 1.35, 0.45);
    treeGroup.add(starCore);
    this.topStar = starCore;

    const starLight = new THREE.PointLight(0xffd166, 3.2, 24);
    starLight.position.set(0, 11.2, 0.8);
    treeGroup.add(starLight);

    const ornamentColors = [0xff3b5c, 0xffd166, 0x4cc9f0, 0xff9f1c, 0xc77dff];
    const bowMat = new THREE.MeshStandardMaterial({
      color: 0xe63946,
      roughness: 0.4,
      metalness: 0.15
    });

    tiers.forEach((t, tIdx) => {
      const count = 12 - tIdx;
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2 + tIdx * 0.5;
        const r = t.radius * 0.76;
        const x = Math.cos(angle) * r;
        const z = Math.sin(angle) * r;
        const y = t.y - t.height * 0.15 + Math.sin(i * 1.7) * 0.25;

        if (i % 3 === 0) {
          const leftLoop = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.04, 10, 16), bowMat);
          leftLoop.position.set(x, y, z);
          leftLoop.lookAt(x * 2, y, z * 2);
          leftLoop.rotation.z = 0.5;
          treeGroup.add(leftLoop);

          const rightLoop = leftLoop.clone();
          rightLoop.rotation.z = -0.5;
          treeGroup.add(rightLoop);
        } else {
          const col = ornamentColors[(i + tIdx) % ornamentColors.length];
          const bulbMat = new THREE.MeshStandardMaterial({
            color: col,
            emissive: col,
            emissiveIntensity: 0.55,
            roughness: 0.25,
            metalness: 0.5
          });
          const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 14), bulbMat);
          bulb.position.set(x, y, z);
          treeGroup.add(bulb);
          this.treeLights.push({
            mat: bulbMat,
            baseIntensity: 0.55,
            phase: i * 0.8 + tIdx
          });
        }
      }
    });

    const decoBoxes = [
      { x: -2.5, z: 2.2, w: 0.9, h: 0.75, d: 0.9, color: 0xe63946, ribbon: 0xffd166 },
      { x: -1.4, z: 2.9, w: 0.7, h: 0.6, d: 0.7, color: 0x2a9d8f, ribbon: 0xffffff },
      { x: 2.4, z: 2.4, w: 0.95, h: 0.85, d: 0.85, color: 0x3a86ff, ribbon: 0xffd166 },
      { x: 1.5, z: 3.1, w: 0.65, h: 0.55, d: 0.65, color: 0xffbe0b, ribbon: 0xe63946 },
      { x: -2.8, z: -1.6, w: 0.85, h: 0.7, d: 0.85, color: 0x9b5de5, ribbon: 0xffd166 }
    ];

    decoBoxes.forEach((b) => {
      const boxGroup = new THREE.Group();
      boxGroup.position.set(b.x, b.h / 2, b.z);
      boxGroup.rotation.y = (b.x + b.z) * 0.4;

      const boxMesh = new THREE.Mesh(
        new THREE.BoxGeometry(b.w, b.h, b.d),
        new THREE.MeshStandardMaterial({ color: b.color, roughness: 0.45 })
      );
      boxMesh.castShadow = true;
      boxMesh.receiveShadow = true;
      boxGroup.add(boxMesh);

      const ribMat = new THREE.MeshStandardMaterial({ color: b.ribbon, roughness: 0.35 });
      const rib1 = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.04, b.h + 0.03, 0.14), ribMat);
      const rib2 = new THREE.Mesh(new THREE.BoxGeometry(0.14, b.h + 0.03, b.d + 0.04), ribMat);
      boxGroup.add(rib1, rib2);

      treeGroup.add(boxGroup);
    });
  }

  setupCabinHouse() {
    const houseGroup = new THREE.Group();
    houseGroup.position.set(13.5, 0, -12.5);
    houseGroup.rotation.y = -0.65;
    this.scene.add(houseGroup);

    this.colliders.push({ x: 13.5, z: -12.5, radius: 4.2 });

    const wallTex = createWoodTexture('#7c4726', '#4e2a14');
    const wallMat = new THREE.MeshStandardMaterial({
      map: wallTex,
      roughness: 0.85
    });

    const roofMat = new THREE.MeshStandardMaterial({
      color: 0x3b2316,
      roughness: 0.88
    });

    const roofSnowMat = new THREE.MeshStandardMaterial({
      color: 0xf5f9ff,
      roughness: 0.9
    });

    const walls = new THREE.Mesh(new THREE.BoxGeometry(6.4, 3.6, 5.4), wallMat);
    walls.position.y = 1.8;
    walls.castShadow = true;
    walls.receiveShadow = true;
    houseGroup.add(walls);

    const roofGeo = new THREE.ConeGeometry(5.1, 2.8, 4);
    const roof = new THREE.Mesh(roofGeo, roofMat);
    roof.position.y = 4.95;
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(1.15, 1, 1.05);
    roof.castShadow = true;
    houseGroup.add(roof);

    const roofSnow = new THREE.Mesh(new THREE.ConeGeometry(5.22, 2.0, 4), roofSnowMat);
    roofSnow.position.y = 5.38;
    roofSnow.rotation.y = Math.PI / 4;
    roofSnow.scale.set(1.16, 1, 1.06);
    houseGroup.add(roofSnow);

    const doorMat = new THREE.MeshStandardMaterial({
      color: 0x462310,
      roughness: 0.75
    });
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.25, 2.2, 0.2), doorMat);
    door.position.set(0, 1.1, 2.72);
    houseGroup.add(door);

    const winGlowMat = new THREE.MeshStandardMaterial({
      color: 0xffd166,
      emissive: 0xffaa2b,
      emissiveIntensity: 1.45,
      roughness: 0.2
    });

    [-1.9, 1.9].forEach((wx) => {
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.1, 0.18), winGlowMat);
      win.position.set(wx, 1.95, 2.72);
      houseGroup.add(win);
    });

    const warmHouseLight = new THREE.PointLight(0xffb347, 2.6, 14);
    warmHouseLight.position.set(0, 2.2, 3.8);
    houseGroup.add(warmHouseLight);

    const houseSign = createTextSprite(
      [{ text: 'NHÀ CỦA TÚ VÀ MINH', color: '#ffe699', font: '700 38px Quicksand, sans-serif' }],
      {
        bgColor: 'rgba(56, 24, 14, 0.9)',
        borderColor: '#ffd166',
        worldScale: 1.55
      }
    );
    houseSign.position.set(0, 3.65, 2.95);
    houseGroup.add(houseSign);

    this.questSignSprite = createTextSprite(
      [
        { text: 'QUEST', color: '#ffd166', font: '700 44px Quicksand, sans-serif' },
        { text: 'Come closer to start your Christmas adventure!', color: '#e8f4ff', font: '600 24px Quicksand, sans-serif' }
      ],
      {
        bgColor: 'rgba(13, 25, 46, 0.86)',
        borderColor: '#ffd166',
        worldScale: 1.65
      }
    );
    this.questSignSprite.position.set(this.houseDoorPos.x, 4.3, this.houseDoorPos.z);
    this.scene.add(this.questSignSprite);
  }

  setupCampfire() {
    const firePos = new THREE.Vector3(8.6, 0, -9.2);
    this.colliders.push({ x: firePos.x, z: firePos.z, radius: 1.35 });

    const fireGroup = new THREE.Group();
    fireGroup.position.copy(firePos);
    this.scene.add(fireGroup);

    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x4a525d, roughness: 0.9 });
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), stoneMat);
      stone.position.set(Math.cos(a) * 1.05, 0.16, Math.sin(a) * 1.05);
      stone.castShadow = true;
      fireGroup.add(stone);
    }

    const logMat = new THREE.MeshStandardMaterial({ color: 0x3d2211, roughness: 0.92 });
    for (let i = 0; i < 4; i++) {
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 1.35, 8), logMat);
      log.position.y = 0.25;
      log.rotation.z = Math.PI / 2 - 0.22;
      log.rotation.y = (i / 4) * Math.PI;
      log.castShadow = true;
      fireGroup.add(log);
    }

    this.fireLight = new THREE.PointLight(0xff7b29, 3.4, 16);
    this.fireLight.position.set(0, 1.1, 0);
    this.fireLight.castShadow = true;
    fireGroup.add(this.fireLight);

    const flameColors = [0xff5400, 0xff9e00, 0xffd000];
    for (let i = 0; i < 28; i++) {
      const col = flameColors[i % flameColors.length];
      const fMat = new THREE.MeshBasicMaterial({
        color: col,
        transparent: true,
        opacity: 0.9
      });
      const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), fMat);
      flame.position.set(
        (Math.random() - 0.5) * 0.5,
        0.3 + Math.random() * 1.1,
        (Math.random() - 0.5) * 0.5
      );
      fireGroup.add(flame);
      this.fireParticles.push({
        mesh: flame,
        speedY: 1.3 + Math.random() * 1.5,
        phase: Math.random() * Math.PI * 2,
        baseRadius: 0.15 + Math.random() * 0.25
      });
    }
  }

  setupWinterShrine() {
    const shrineGroup = new THREE.Group();
    shrineGroup.position.set(-16.5, 0, -22);
    shrineGroup.rotation.y = 0.55;
    this.scene.add(shrineGroup);
    this.colliders.push({ x: -16.5, z: -22, radius: 3.1 });

    const stoneMat = new THREE.MeshStandardMaterial({
      color: 0xdbe7f5,
      roughness: 0.72,
      metalness: 0.08
    });

    const goldTrimMat = new THREE.MeshStandardMaterial({
      color: 0xffd166,
      emissive: 0xffa600,
      emissiveIntensity: 0.5,
      roughness: 0.3,
      metalness: 0.6
    });

    const base = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 3.1, 0.5, 8), stoneMat);
    base.position.y = 0.25;
    base.receiveShadow = true;
    shrineGroup.add(base);

    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 3.2, 12), stoneMat);
      col.position.set(Math.cos(a) * 2.1, 2.0, Math.sin(a) * 2.1);
      col.castShadow = true;
      shrineGroup.add(col);
    }

    const dome = new THREE.Mesh(new THREE.SphereGeometry(2.5, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), stoneMat);
    dome.position.y = 3.55;
    dome.castShadow = true;
    shrineGroup.add(dome);

    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.5, 16), goldTrimMat);
    spire.position.y = 6.5;
    shrineGroup.add(spire);

    const shrineLight = new THREE.PointLight(0x90e0ef, 2.2, 12);
    shrineLight.position.set(0, 2.2, 0);
    shrineGroup.add(shrineLight);
  }

  setupForestTreesAndLights() {
    const foliageMat = new THREE.MeshStandardMaterial({ color: 0x1b4d3e, roughness: 0.85 });
    const snowMat = new THREE.MeshStandardMaterial({ color: 0xf2f8ff, roughness: 0.9 });
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4a2e1b, roughness: 0.9 });

    const treeSpots = [
      [-9, 6], [-14, 10], [-19, 2], [-22, -9], [-12, -13], [-5, -22],
      [9, 7], [15, 11], [20, 3], [22, -5], [6, -20], [18, -22],
      [-26, 14], [25, 16], [-25, -26], [26, -25]
    ];

    treeSpots.forEach(([x, z], idx) => {
      const scale = 0.85 + (idx % 4) * 0.22;
      const tGroup = new THREE.Group();
      tGroup.position.set(x, 0, z);
      tGroup.scale.setScalar(scale);

      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 1.4, 10), trunkMat);
      trunk.position.y = 0.7;
      trunk.castShadow = true;
      tGroup.add(trunk);

      const c1 = new THREE.Mesh(new THREE.ConeGeometry(1.9, 2.2, 14), foliageMat);
      c1.position.y = 2.2;
      c1.castShadow = true;
      tGroup.add(c1);

      const c2 = new THREE.Mesh(new THREE.ConeGeometry(1.4, 1.9, 14), foliageMat);
      c2.position.y = 3.5;
      c2.castShadow = true;
      tGroup.add(c2);

      const s1 = new THREE.Mesh(new THREE.ConeGeometry(1.45, 1.0, 14), snowMat);
      s1.position.y = 2.75;
      tGroup.add(s1);

      const s2 = new THREE.Mesh(new THREE.ConeGeometry(1.0, 0.85, 14), snowMat);
      s2.position.y = 3.95;
      tGroup.add(s2);

      this.scene.add(tGroup);
      this.colliders.push({ x, z, radius: 1.25 * scale });
    });

    const lampPosts = [
      [4.2, -1.5], [8.2, -5.2], [-6.5, -16.5], [-12.5, -19.5]
    ];
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x262d38, metalness: 0.6, roughness: 0.4 });
    const lanternMat = new THREE.MeshStandardMaterial({
      color: 0xffe599,
      emissive: 0xffb703,
      emissiveIntensity: 1.3
    });

    lampPosts.forEach(([lx, lz]) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 3.2, 10), poleMat);
      post.position.set(lx, 1.6, lz);
      post.castShadow = true;
      this.scene.add(post);

      const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 12), lanternMat);
      lantern.position.set(lx, 3.3, lz);
      this.scene.add(lantern);

      const pLight = new THREE.PointLight(0xffc966, 1.4, 9);
      pLight.position.set(lx, 3.3, lz);
      this.scene.add(pLight);

      this.colliders.push({ x: lx, z: lz, radius: 0.35 });
    });
  }

  setupQuestGifts() {
    const giftCoords = [
      [-6.5, 4.5],
      [-15.5, 6.5],
      [-20.5, -4.5],
      [-14.5, -16.5],
      [-3.5, -17.5],
      [17.5, 7.5],
      [19.5, -3.5],
      [12.5, 15.5]
    ];

    const colors = [0xff4d6d, 0x4cc9f0, 0xffbe0b, 0x72efdd, 0xf72585, 0x43aa8b, 0xf8961e, 0xb5179e];

    giftCoords.forEach(([gx, gz], idx) => {
      const group = new THREE.Group();
      group.position.set(gx, 0.55, gz);

      const boxMat = new THREE.MeshStandardMaterial({
        color: colors[idx % colors.length],
        emissive: colors[idx % colors.length],
        emissiveIntensity: 0.25,
        roughness: 0.35
      });

      const box = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.75, 0.75), boxMat);
      box.castShadow = true;
      group.add(box);

      const ribMat = new THREE.MeshStandardMaterial({
        color: 0xfff3b0,
        emissive: 0xffd166,
        emissiveIntensity: 0.35
      });
      const r1 = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.8, 0.14), ribMat);
      const r2 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.8, 0.8), ribMat);
      group.add(r1, r2);

      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.55, 0.72, 24),
        new THREE.MeshBasicMaterial({
          color: 0xffd166,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.7
        })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = -0.5;
      group.add(ring);

      this.scene.add(group);
      this.giftItems.push({
        id: idx + 1,
        group,
        ring,
        collected: false,
        baseY: 0.55,
        phase: idx * 0.9
      });
    });
  }

  setupSecretGiftBox() {
    this.secretChestGroup.position.copy(this.secretChestPos);
    this.secretChestGroup.visible = false;
    this.scene.add(this.secretChestGroup);

    const redVelvetMat = new THREE.MeshStandardMaterial({
      color: 0xc9182b,
      emissive: 0x590811,
      emissiveIntensity: 0.4,
      roughness: 0.45,
      metalness: 0.1
    });

    const goldRibbonMat = new THREE.MeshStandardMaterial({
      color: 0xffd166,
      emissive: 0xffaa00,
      emissiveIntensity: 0.65,
      roughness: 0.25,
      metalness: 0.65
    });

    const baseBox = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.5, 2.1), redVelvetMat);
    baseBox.position.y = 0.75;
    baseBox.castShadow = true;
    baseBox.receiveShadow = true;
    this.secretChestGroup.add(baseBox);

    const vRib1 = new THREE.Mesh(new THREE.BoxGeometry(2.16, 1.52, 0.32), goldRibbonMat);
    vRib1.position.y = 0.75;
    const vRib2 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.52, 2.16), goldRibbonMat);
    vRib2.position.y = 0.75;
    this.secretChestGroup.add(vRib1, vRib2);

    this.chestLidPivot.position.set(0, 1.5, -1.05);
    this.secretChestGroup.add(this.chestLidPivot);

    const lidMesh = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.36, 2.26), redVelvetMat);
    lidMesh.position.set(0, 0.18, 1.05);
    lidMesh.castShadow = true;
    this.chestLidPivot.add(lidMesh);

    const lidRib1 = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.4, 0.34), goldRibbonMat);
    lidRib1.position.set(0, 0.18, 1.05);
    const lidRib2 = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.4, 2.3), goldRibbonMat);
    lidRib2.position.set(0, 0.18, 1.05);
    this.chestLidPivot.add(lidRib1, lidRib2);

    const bowLoopL = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.1, 12, 20), redVelvetMat);
    bowLoopL.position.set(-0.28, 0.48, 1.05);
    bowLoopL.rotation.set(0.3, 0.4, 0.5);

    const bowLoopR = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.1, 12, 20), redVelvetMat);
    bowLoopR.position.set(0.28, 0.48, 1.05);
    bowLoopR.rotation.set(0.3, -0.4, -0.5);

    const bowKnot = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 14), goldRibbonMat);
    bowKnot.position.set(0, 0.45, 1.05);

    this.chestLidPivot.add(bowLoopL, bowLoopR, bowKnot);

    this.chestGlowLight = new THREE.PointLight(0xffd166, 3.5, 10);
    this.chestGlowLight.position.set(0, 1.4, 0);
    this.secretChestGroup.add(this.chestGlowLight);

    this.chestPromptSprite = createTextSprite(
      [{ text: 'A SPECIAL GIFT FOR YOU', color: '#ffd166', font: '700 34px Quicksand, sans-serif' }],
      {
        bgColor: 'rgba(38, 14, 24, 0.88)',
        borderColor: '#ffd166',
        worldScale: 1.45
      }
    );
    this.chestPromptSprite.position.set(0, 3.05, 0);
    this.secretChestGroup.add(this.chestPromptSprite);

    for (let i = 0; i < 32; i++) {
      const spMat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0xffe89e : 0xff758f,
        transparent: true,
        opacity: 0.9
      });
      const sp = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), spMat);
      sp.position.set(
        (Math.random() - 0.5) * 2.8,
        0.5 + Math.random() * 2.4,
        (Math.random() - 0.5) * 2.8
      );
      this.secretChestGroup.add(sp);
      this.chestSparkles.push({
        mesh: sp,
        speedY: 0.8 + Math.random() * 1.1,
        angle: Math.random() * Math.PI * 2,
        radius: 1.1 + Math.random() * 0.9
      });
    }
  }

  revealSecretChest() {
    this.secretChestGroup.visible = true;
    this.colliders.push({
      x: this.secretChestPos.x,
      z: this.secretChestPos.z,
      radius: 1.45
    });
    this.spawnBurst(this.secretChestPos.clone().add(new THREE.Vector3(0, 1.2, 0)), 45);
  }

  openSecretChest() {
    if (this.chestOpened) return;
    this.chestOpened = true;
    this.chestOpeningProgress = 0.01;
    this.spawnBurst(this.secretChestPos.clone().add(new THREE.Vector3(0, 1.5, 0)), 75);
  }

  spawnBurst(origin, count = 35) {
    const colors = [0xffd166, 0xff4d6d, 0x72efdd, 0xffffff, 0xff9f1c];
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: colors[i % colors.length],
        transparent: true,
        opacity: 1
      });
      const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), mat);
      mesh.position.copy(origin);

      const vel = new THREE.Vector3(
        (Math.random() - 0.5) * 9,
        2.5 + Math.random() * 7.5,
        (Math.random() - 0.5) * 9
      );

      this.scene.add(mesh);
      this.celebrationBursts.push({ mesh, mat, vel, life: 1.4 });
    }
  }

  checkCollision(x, z, entityRadius) {
    if (Math.hypot(x, z) > 42) return true;

    for (const c of this.colliders) {
      const dist = Math.hypot(x - c.x, z - c.z);
      if (dist < c.radius + entityRadius) {
        return true;
      }
    }
    return false;
  }

  update(dt, elapsed) {
    const updateSnow = (layer) => {
      const pos = layer.positions;
      for (let i = 0; i < layer.speeds.length; i++) {
        pos[i * 3 + 1] -= layer.speeds[i] * dt;
        pos[i * 3] += Math.sin(elapsed * 1.2 + layer.drifts[i]) * 0.45 * dt;
        pos[i * 3 + 2] += Math.cos(elapsed * 0.9 + layer.drifts[i]) * 0.35 * dt;

        if (pos[i * 3 + 1] < 0.1) {
          pos[i * 3 + 1] = layer.heightTop;
          pos[i * 3] = (Math.random() - 0.5) * layer.spreadXZ;
          pos[i * 3 + 2] = (Math.random() - 0.5) * layer.spreadXZ;
        }
      }
      layer.points.geometry.attributes.position.needsUpdate = true;
    };
    updateSnow(this.snowNear);
    updateSnow(this.snowFar);

    if (this.topStar) {
      this.topStar.rotation.y = elapsed * 1.1;
    }

    this.treeLights.forEach((item) => {
      const wave = 0.5 + 0.5 * Math.sin(elapsed * 3.2 + item.phase);
      item.mat.emissiveIntensity = item.baseIntensity * (0.55 + wave * 0.95);
    });

    if (this.fireLight) {
      this.fireLight.intensity = 3.1 + Math.sin(elapsed * 14) * 0.45 + Math.cos(elapsed * 9) * 0.25;
    }
    this.fireParticles.forEach((fp) => {
      fp.mesh.position.y += fp.speedY * dt;
      fp.mesh.position.x = Math.cos(elapsed * 7 + fp.phase) * fp.baseRadius;
      fp.mesh.position.z = Math.sin(elapsed * 7 + fp.phase) * fp.baseRadius;
      const scale = Math.max(0.1, 1.15 - (fp.mesh.position.y - 0.3) / 1.4);
      fp.mesh.scale.setScalar(scale);

      if (fp.mesh.position.y > 1.65) {
        fp.mesh.position.y = 0.28;
      }
    });

    this.giftItems.forEach((g) => {
      if (g.collected) return;
      g.group.position.y = g.baseY + Math.sin(elapsed * 2.8 + g.phase) * 0.14;
      g.group.rotation.y = elapsed * 1.4 + g.phase;
      g.ring.rotation.z = -elapsed * 1.8;
    });

    if (this.secretChestGroup.visible) {
      this.chestSparkles.forEach((sp) => {
        sp.mesh.position.y += sp.speedY * dt;
        sp.angle += dt * 1.6;
        sp.mesh.position.x = Math.cos(sp.angle) * sp.radius;
        sp.mesh.position.z = Math.sin(sp.angle) * sp.radius;
        sp.mesh.rotation.y += dt * 3;
        if (sp.mesh.position.y > 3.2) {
          sp.mesh.position.y = 0.4;
        }
      });

      if (this.chestOpened && this.chestOpeningProgress < 1) {
        this.chestOpeningProgress = Math.min(1, this.chestOpeningProgress + dt * 1.15);
        this.chestLidPivot.rotation.x = -this.chestOpeningProgress * (Math.PI * 0.68);
        this.chestGlowLight.intensity = 3.5 + this.chestOpeningProgress * 9;
      }
    }

    for (let i = this.celebrationBursts.length - 1; i >= 0; i--) {
      const b = this.celebrationBursts[i];
      b.life -= dt;
      b.vel.y -= 9.8 * dt;
      b.mesh.position.addScaledVector(b.vel, dt);
      b.mesh.rotation.x += dt * 5;
      b.mesh.rotation.y += dt * 5;
      b.mat.opacity = Math.max(0, b.life / 1.4);

      if (b.life <= 0) {
        this.scene.remove(b.mesh);
        b.mesh.geometry.dispose();
        b.mat.dispose();
        this.celebrationBursts.splice(i, 1);
      }
    }
  }
}
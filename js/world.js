import * as THREE from 'three';
import { FireDragonEntity } from './dragon.js';

function createTextSprite(text, options = {}) {
  const {
    fontSize = 42,
    textColor = '#fff6c3',
    bgColor = 'rgba(10, 22, 48, 0.82)',
    borderColor = 'rgba(255, 210, 110, 0.9)',
    scaleX = 7.5,
    scaleY = 1.9
  } = options;

  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  if (bgColor) {
    ctx.fillStyle = bgColor;
    ctx.beginPath();
    ctx.roundRect(40, 36, canvas.width - 80, canvas.height - 72, 36);
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = borderColor;
    ctx.stroke();
  }

  ctx.font = `800 ${fontSize}px "Be Vietnam Pro", Arial, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = textColor;
  ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 2);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(scaleX, scaleY, 1);
  return sprite;
}

function createGiftWrapTexture(baseColor, stripeColor) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 256, 256);

  ctx.fillStyle = stripeColor;
  for (let i = -256; i < 512; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 14, 0);
    ctx.lineTo(i - 114, 256);
    ctx.lineTo(i - 128, 256);
    ctx.closePath();
    ctx.fill();
  }

  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  for (let s = 0; s < 35; s++) {
    ctx.beginPath();
    ctx.arc(Math.random() * 256, Math.random() * 256, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createLuxuryGiftMesh(size, baseHex, stripeHex, ribbonHex) {
  const giftGroup = new THREE.Group();

  const wrapTex = createGiftWrapTexture(baseHex, stripeHex);
  const boxMat = new THREE.MeshStandardMaterial({
    map: wrapTex,
    roughness: 0.32,
    metalness: 0.12
  });

  const ribbonMat = new THREE.MeshStandardMaterial({
    color: ribbonHex,
    emissive: ribbonHex,
    emissiveIntensity: 0.25,
    roughness: 0.25,
    metalness: 0.45
  });

  const body = new THREE.Mesh(new THREE.BoxGeometry(size, size * 0.86, size), boxMat);
  body.position.y = size * 0.43;
  body.castShadow = true;
  body.receiveShadow = true;
  giftGroup.add(body);

  const lid = new THREE.Mesh(new THREE.BoxGeometry(size * 1.08, size * 0.22, size * 1.08), boxMat);
  lid.position.y = size * 0.92;
  lid.castShadow = true;
  giftGroup.add(lid);

  const r1 = new THREE.Mesh(new THREE.BoxGeometry(size * 1.11, size * 1.06, size * 0.18), ribbonMat);
  r1.position.y = size * 0.53;
  const r2 = new THREE.Mesh(new THREE.BoxGeometry(size * 0.18, size * 1.06, size * 1.11), ribbonMat);
  r2.position.y = size * 0.53;
  giftGroup.add(r1, r2);

  const bowGroup = new THREE.Group();
  bowGroup.position.y = size * 1.06;

  for (let b = 0; b < 4; b++) {
    const loop = new THREE.Mesh(
      new THREE.TorusGeometry(size * 0.17, size * 0.055, 10, 20),
      ribbonMat
    );
    loop.rotation.y = (b * Math.PI) / 2 + Math.PI / 4;
    loop.rotation.x = Math.PI / 3.2;
    loop.position.set(
      Math.cos((b * Math.PI) / 2 + Math.PI / 4) * size * 0.13,
      size * 0.08,
      Math.sin((b * Math.PI) / 2 + Math.PI / 4) * size * 0.13
    );
    bowGroup.add(loop);
  }

  const knot = new THREE.Mesh(new THREE.SphereGeometry(size * 0.09, 12, 12), ribbonMat);
  knot.position.y = size * 0.06;
  bowGroup.add(knot);

  giftGroup.add(bowGroup);
  return giftGroup;
}

export class ChristmasWorld {
  constructor(scene) {
    this.scene = scene;
    this.boundsLimit = 56;
    this.ornamentLights = [];
    this.giftItems = [];
    this.fireballs = [];
    this.snowballProjectiles = [];
    this.sparkles = [];
    this.embers = [];
    this.stringLights = [];
    this.obstacles = [];

    this.housePos = new THREE.Vector3(-18, 0, -10);
    this.treePos = new THREE.Vector3(0, 0, -4);
    this.dragonPos = new THREE.Vector3(24, 0, 22);

    this.fireballTimer = 0;
    this.fireballInterval = 5.0;

    // Đăng ký vùng va chạm cho Nhà & Cây Thông Lớn để rồng không xuyên qua
    this.obstacles.push({ x: this.housePos.x, z: this.housePos.z, radius: 5.4 });
    this.obstacles.push({ x: this.treePos.x, z: this.treePos.z, radius: 4.6 });

    this.buildSkyAndLighting();
    this.buildTerrainAndPaths();
    this.buildGiantChristmasTree();
    this.buildHouseOfTuAndMinh();
    this.buildCampfire();
    this.buildWinterShrineAndForest();
    this.buildSnowParticles();
    this.dragon = new FireDragonEntity(this.scene, this.dragonPos);
    this.buildGiantGiftBox();
    this.buildHiddenGifts();
  }

  buildSkyAndLighting() {
    this.scene.background = new THREE.Color(0x050e24);
    this.scene.fog = new THREE.FogExp2(0x081633, 0.0095);

    const hemiLight = new THREE.HemisphereLight(0x8ab4f8, 0x1e293b, 0.95);
    this.scene.add(hemiLight);

    const moonLight = new THREE.DirectionalLight(0xe0ecff, 1.45);
    moonLight.position.set(28, 46, -32);
    moonLight.castShadow = true;
    moonLight.shadow.mapSize.width = 2048;
    moonLight.shadow.mapSize.height = 2048;
    moonLight.shadow.camera.near = 5;
    moonLight.shadow.camera.far = 145;
    const d = 56;
    moonLight.shadow.camera.left = -d;
    moonLight.shadow.camera.right = d;
    moonLight.shadow.camera.top = d;
    moonLight.shadow.camera.bottom = -d;
    this.scene.add(moonLight);

    const moonGroup = new THREE.Group();
    moonGroup.position.set(46, 54, -78);

    const moonCore = new THREE.Mesh(
      new THREE.SphereGeometry(6.8, 36, 36),
      new THREE.MeshBasicMaterial({ color: 0xfffbeb })
    );
    const moonHalo = new THREE.Mesh(
      new THREE.SphereGeometry(9.2, 32, 32),
      new THREE.MeshBasicMaterial({
        color: 0x93c5fd,
        transparent: true,
        opacity: 0.18
      })
    );
    moonGroup.add(moonCore, moonHalo);
    this.scene.add(moonGroup);

    const starCount = 1800;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      starPositions[i * 3] = (Math.random() - 0.5) * 260;
      starPositions[i * 3 + 1] = 18 + Math.random() * 95;
      starPositions[i * 3 + 2] = (Math.random() - 0.5) * 260;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const stars = new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({ color: 0xffffff, size: 0.85, transparent: true, opacity: 0.92 })
    );
    this.scene.add(stars);
  }

  buildTerrainAndPaths() {
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0xeef7ff,
      roughness: 0.82,
      metalness: 0.03
    });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(170, 170), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.scene.add(ground);

    const pathMat = new THREE.MeshStandardMaterial({
      color: 0xdbeafe,
      roughness: 0.68
    });

    const mainPath = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.06, 50), pathMat);
    mainPath.position.set(0, 0.03, 6);
    mainPath.receiveShadow = true;

    const branchPath = new THREE.Mesh(new THREE.BoxGeometry(22, 0.06, 4.6), pathMat);
    branchPath.position.set(-9, 0.03, -10);
    branchPath.receiveShadow = true;

    this.scene.add(mainPath, branchPath);

    const lampPosts = [
      [-3.5, 16], [3.5, 16], [-3.5, 4], [3.5, 4], [-11, -12.8], [-5, -12.8]
    ];
    const postMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6, roughness: 0.35 });
    const bulbMat = new THREE.MeshStandardMaterial({
      color: 0xfff3b0,
      emissive: 0xffb703,
      emissiveIntensity: 1.4
    });

    lampPosts.forEach(([lx, lz]) => {
      const postGroup = new THREE.Group();
      postGroup.position.set(lx, 0, lz);

      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, 0.25, 12), postMat);
      base.position.y = 0.125;

      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 3.3, 10), postMat);
      pole.position.y = 1.75;
      pole.castShadow = true;

      const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 16), bulbMat);
      lantern.position.y = 3.5;

      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.28, 12), postMat);
      cap.position.y = 3.85;

      postGroup.add(base, pole, lantern, cap);
      this.scene.add(postGroup);
    });
  }

  createPineTree(x, z, scale = 1, isGiant = false) {
    const treeGroup = new THREE.Group();
    treeGroup.position.set(x, 0, z);

    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4b2e1e, roughness: 0.9 });
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45 * scale, 0.68 * scale, 2.5 * scale, 14),
      trunkMat
    );
    trunk.position.y = 1.25 * scale;
    trunk.castShadow = true;
    treeGroup.add(trunk);

    const foliageMat = new THREE.MeshStandardMaterial({
      color: isGiant ? 0x134e2a : 0x166534,
      roughness: 0.76
    });
    const snowCapMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.78
    });

    const tiers = isGiant ? 7 : 4;
    for (let i = 0; i < tiers; i++) {
      const ratio = 1 - i * 0.12;
      const radius = (isGiant ? 5.5 : 2.35) * scale * ratio;
      const height = (isGiant ? 3.1 : 1.95) * scale;
      const yPos = (2.2 + i * (isGiant ? 1.95 : 1.25)) * scale;

      const cone = new THREE.Mesh(new THREE.ConeGeometry(radius, height, 22), foliageMat);
      cone.position.y = yPos;
      cone.castShadow = true;
      cone.receiveShadow = true;
      treeGroup.add(cone);

      const snowCap = new THREE.Mesh(
        new THREE.ConeGeometry(radius * 0.87, height * 0.34, 22),
        snowCapMat
      );
      snowCap.position.y = yPos + height * 0.34;
      treeGroup.add(snowCap);

      if (isGiant) {
        const lightColors = [0xff595e, 0xffca3a, 0x4cc9f0, 0xff85a1, 0x80ed99, 0xf72585];
        const bulbCount = 16;
        for (let b = 0; b < bulbCount; b++) {
          const frac = b / bulbCount;
          const angle = frac * Math.PI * 4 + i;
          const curRadius = radius * (0.92 - frac * 0.35);
          const curY = yPos - height * 0.35 + frac * height * 0.65;
          const c = lightColors[(b + i) % lightColors.length];

          const bulbMat = new THREE.MeshStandardMaterial({
            color: c,
            emissive: c,
            emissiveIntensity: 0.85,
            roughness: 0.2
          });
          const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.16 * scale, 10, 10), bulbMat);
          bulb.position.set(Math.cos(angle) * curRadius, curY, Math.sin(angle) * curRadius);
          treeGroup.add(bulb);
          this.stringLights.push(bulbMat);
        }

        const orbColors = [0xff4d6d, 0xffbe0b, 0x3a86ff, 0x9b5de5, 0x00bbf9];
        for (let o = 0; o < 7; o++) {
          const angle = (o / 7) * Math.PI * 2 + i * 0.65;
          const oc = orbColors[(o + i) % orbColors.length];
          const orbMat = new THREE.MeshStandardMaterial({
            color: oc,
            emissive: oc,
            emissiveIntensity: 0.45,
            metalness: 0.25,
            roughness: 0.22
          });
          const orb = new THREE.Mesh(new THREE.SphereGeometry(0.28 * scale, 14, 14), orbMat);
          orb.position.set(
            Math.cos(angle) * radius * 0.74,
            yPos - height * 0.14,
            Math.sin(angle) * radius * 0.74
          );
          treeGroup.add(orb);
          this.ornamentLights.push(orbMat);
        }
      }
    }

    if (isGiant) {
      const topY = (2.2 + tiers * 1.95 + 1.2) * scale;
      const starGroup = new THREE.Group();
      starGroup.position.y = topY;
      starGroup.name = 'treeStar';

      const starCore = new THREE.Mesh(
        new THREE.OctahedronGeometry(1.25 * scale, 0),
        new THREE.MeshStandardMaterial({
          color: 0xfff3b0,
          emissive: 0xffb703,
          emissiveIntensity: 1.5,
          roughness: 0.15
        })
      );
      const starHalo = new THREE.Mesh(
        new THREE.SphereGeometry(1.85 * scale, 16, 16),
        new THREE.MeshBasicMaterial({
          color: 0xffd166,
          transparent: true,
          opacity: 0.22
        })
      );
      starGroup.add(starCore, starHalo);
      treeGroup.add(starGroup);

      const treeLight = new THREE.PointLight(0xffd166, 2.8, 28);
      treeLight.position.set(0, 6.5 * scale, 2.8 * scale);
      treeGroup.add(treeLight);

      const decorGifts = [
        { x: -2.6, z: 3.4, c: '#c1121f', st: '#fdf0d5', rb: 0xffd166, s: 1.15 },
        { x: -1.1, z: 4.1, c: '#1d3557', st: '#a8dadc', rb: 0xffe66d, s: 0.95 },
        { x: 2.5, z: 3.5, c: '#2a9d8f', st: '#e9c46a', rb: 0xffbe0b, s: 1.2 },
        { x: 1.2, z: 4.2, c: '#9b2226', st: '#ee9b00', rb: 0xfefae0, s: 0.9 }
      ];
      decorGifts.forEach(dg => {
        const g = createLuxuryGiftMesh(dg.s, dg.c, dg.st, dg.rb);
        g.position.set(dg.x * scale, 0, dg.z * scale);
        treeGroup.add(g);
      });
    }

    this.scene.add(treeGroup);
    return treeGroup;
  }

  buildGiantChristmasTree() {
    this.giantTree = this.createPineTree(this.treePos.x, this.treePos.z, 1.18, true);
  }

  buildHouseOfTuAndMinh() {
    const house = new THREE.Group();
    house.position.copy(this.housePos);

    const wallMat = new THREE.MeshStandardMaterial({ color: 0x7c4a2d, roughness: 0.82 });
    const walls = new THREE.Mesh(new THREE.BoxGeometry(7.8, 4.6, 6.6), wallMat);
    walls.position.y = 2.3;
    walls.castShadow = true;
    walls.receiveShadow = true;
    house.add(walls);

    const roofMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.68 });
    const roof = new THREE.Mesh(new THREE.ConeGeometry(6.3, 3.3, 4), roofMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 6.2;
    roof.castShadow = true;
    house.add(roof);

    const roofSnow = new THREE.Mesh(
      new THREE.ConeGeometry(6.45, 1.45, 4),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.8 })
    );
    roofSnow.rotation.y = Math.PI / 4;
    roofSnow.position.y = 7.18;
    house.add(roofSnow);

    const door = new THREE.Mesh(
      new THREE.BoxGeometry(1.45, 2.45, 0.22),
      new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.7 })
    );
    door.position.set(0, 1.225, 3.32);
    house.add(door);

    const winMat = new THREE.MeshStandardMaterial({
      color: 0xfff3b0,
      emissive: 0xffb703,
      emissiveIntensity: 1.35
    });
    const winLeft = new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.35, 0.2), winMat);
    winLeft.position.set(-2.15, 2.4, 3.32);
    const winRight = new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.35, 0.2), winMat);
    winRight.position.set(2.15, 2.4, 3.32);
    house.add(winLeft, winRight);

    const warmLight = new THREE.PointLight(0xffbe3b, 3.0, 22);
    warmLight.position.set(0, 3.2, 5.4);
    house.add(warmLight);

    const ringGeo = new THREE.RingGeometry(2.7, 3.5, 42);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xffd166,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.82
    });
    this.houseGoldenRing = new THREE.Mesh(ringGeo, ringMat);
    this.houseGoldenRing.rotation.x = -Math.PI / 2;
    this.houseGoldenRing.position.set(0, 0.08, 4.2);
    house.add(this.houseGoldenRing);

    const signSprite = createTextSprite('NHÀ CỦA TÚ VÀ MINH', {
      fontSize: 38,
      textColor: '#fff8dc',
      bgColor: 'rgba(120, 25, 25, 0.9)',
      borderColor: '#ffd166',
      scaleX: 7.8,
      scaleY: 1.85
    });
    signSprite.position.set(0, 5.15, 3.6);
    house.add(signSprite);

    this.questFloatingSprite = createTextSprite('QUEST', {
      fontSize: 54,
      textColor: '#ffd166',
      bgColor: 'rgba(15, 32, 64, 0.88)',
      borderColor: '#ffe082',
      scaleX: 4.5,
      scaleY: 1.35
    });
    this.questFloatingSprite.position.set(0, 8.8, 0);
    house.add(this.questFloatingSprite);

    this.scene.add(house);
    this.houseGroup = house;
  }

  buildCampfire() {
    const fireGroup = new THREE.Group();
    fireGroup.position.set(this.housePos.x + 6.2, 0, this.housePos.z + 2.4);

    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.88 });
    for (let s = 0; s < 8; s++) {
      const ang = (s / 8) * Math.PI * 2;
      const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), stoneMat);
      stone.position.set(Math.cos(ang) * 1.15, 0.16, Math.sin(ang) * 1.15);
      stone.castShadow = true;
      fireGroup.add(stone);
    }

    const logMat = new THREE.MeshStandardMaterial({ color: 0x3f2314, roughness: 0.92 });
    for (let i = 0; i < 4; i++) {
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 1.55, 8), logMat);
      log.position.y = 0.24;
      log.rotation.z = Math.PI / 2.4;
      log.rotation.y = (i * Math.PI) / 2;
      log.castShadow = true;
      fireGroup.add(log);
    }

    this.campfireFlames = [];
    const flameColors = [0xff4500, 0xff9500, 0xffd000];
    for (let i = 0; i < 4; i++) {
      const flame = new THREE.Mesh(
        new THREE.ConeGeometry(0.46 - i * 0.07, 1.35 - i * 0.18, 14),
        new THREE.MeshBasicMaterial({ color: flameColors[i % flameColors.length] })
      );
      flame.position.set((i - 1.5) * 0.14, 0.82 + i * 0.12, (i % 2 === 0 ? 0.12 : -0.12));
      fireGroup.add(flame);
      this.campfireFlames.push(flame);
    }

    this.campfireLight = new THREE.PointLight(0xff7b00, 2.9, 18);
    this.campfireLight.position.set(0, 1.7, 0);
    fireGroup.add(this.campfireLight);

    this.scene.add(fireGroup);
    this.campfireWorldPos = fireGroup.position.clone();
  }

  buildWinterShrineAndForest() {
    const shrine = new THREE.Group();
    shrine.position.set(17, 0, -14);
    this.obstacles.push({ x: 17, z: -14, radius: 3.1 });

    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(2.7, 3.1, 0.65, 6),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.6 })
    );
    base.position.y = 0.325;
    base.receiveShadow = true;
    shrine.add(base);

    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(3.3, 2.5, 6),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.45
      })
    );
    roof.position.y = 3.65;
    shrine.add(roof);

    const pillarMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 });
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 2.4, 12), pillarMat);
      col.position.set(Math.cos(ang) * 2.15, 1.7, Math.sin(ang) * 2.15);
      col.castShadow = true;
      shrine.add(col);
    }

    const shrineLight = new THREE.PointLight(0x38bdf8, 1.8, 14);
    shrineLight.position.set(0, 2.2, 0);
    shrine.add(shrineLight);

    this.scene.add(shrine);

    const treeSpots = [
      [-28, 16, 1.2], [-22, 24, 0.95], [-34, -2, 1.35], [-26, -24, 1.1],
      [14, 16, 1.15], [24, 12, 1.3], [28, -4, 1.05], [12, -26, 1.25],
      [-8, -28, 1.2], [24, -26, 1.1], [-36, 26, 1.25], [34, 24, 1.2]
    ];
    treeSpots.forEach(([x, z, s]) => {
      this.createPineTree(x, z, s, false);
      this.obstacles.push({ x, z, radius: 1.55 * s });
    });
  }

  buildSnowParticles() {
    const count = 1800;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 125;
      positions[i * 3 + 1] = Math.random() * 46;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 125;
    }
    this.snowGeo = new THREE.BufferGeometry();
    this.snowGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.snowPoints = new THREE.Points(
      this.snowGeo,
      new THREE.PointsMaterial({
        color: 0xffffff,
        size: 0.45,
        transparent: true,
        opacity: 0.88
      })
    );
    this.scene.add(this.snowPoints);
  }

  buildGiantGiftBox() {
    this.giantGiftGroup = createLuxuryGiftMesh(3.4, '#c1121f', '#fdf0d5', 0xffd166);
    this.giantGiftGroup.position.set(this.treePos.x, 0, this.treePos.z + 5.8);
    this.giantGiftGroup.visible = false;

    const labelSprite = createTextSprite('A SPECIAL GIFT FOR YOU', {
      fontSize: 36,
      textColor: '#ffe082',
      bgColor: 'rgba(20, 10, 35, 0.88)',
      borderColor: '#ffd166',
      scaleX: 7.4,
      scaleY: 1.65
    });
    labelSprite.position.set(0, 5.4, 0);
    this.giantGiftGroup.add(labelSprite);

    const giftGlow = new THREE.PointLight(0xffd166, 3.0, 18);
    giftGlow.position.set(0, 3.4, 1.6);
    this.giantGiftGroup.add(giftGlow);

    this.scene.add(this.giantGiftGroup);
  }

  buildHiddenGifts() {
    this.giftItems.forEach(item => this.scene.remove(item.mesh));
    this.giftItems = [];

    const spots = [
      new THREE.Vector3(-10, 0, 8),
      new THREE.Vector3(11, 0, 7),
      new THREE.Vector3(-24, 0, 6),
      new THREE.Vector3(21, 0, -6),
      new THREE.Vector3(-12, 0, -22),
      new THREE.Vector3(6, 0, -20),
      new THREE.Vector3(26, 0, 18),
      new THREE.Vector3(-28, 0, -18)
    ];

    const styles = [
      { base: '#d90429', stripe: '#fff3b0', ribbon: 0xffd166 },
      { base: '#1d3557', stripe: '#a8dadc', ribbon: 0xffbe0b },
      { base: '#2a9d8f', stripe: '#fefae0', ribbon: 0xff595e },
      { base: '#7209b7', stripe: '#f72585', ribbon: 0xffe66d },
      { base: '#e85d04', stripe: '#ffba08', ribbon: 0xffffff },
      { base: '#0077b6', stripe: '#90e0ef', ribbon: 0xffd166 },
      { base: '#9b2226', stripe: '#e9d8a6', ribbon: 0x4cc9f0 },
      { base: '#386641', stripe: '#a7c957', ribbon: 0xff595e }
    ];

    spots.forEach((pos, idx) => {
      const st = styles[idx % styles.length];
      const grp = createLuxuryGiftMesh(1.32, st.base, st.stripe, st.ribbon);
      grp.position.copy(pos);

      const halo = new THREE.Mesh(
        new THREE.RingGeometry(0.75, 1.05, 24),
        new THREE.MeshBasicMaterial({
          color: 0xffd166,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.65
        })
      );
      halo.rotation.x = -Math.PI / 2;
      halo.position.y = 0.05;
      grp.add(halo);

      grp.visible = false;
      this.scene.add(grp);

      this.giftItems.push({
        id: idx,
        mesh: grp,
        collected: false,
        delivered: false
      });
    });
  }

  revealAllGifts() {
    this.giftItems.forEach(item => {
      item.collected = false;
      item.delivered = false;
      item.mesh.visible = true;
      this.spawnSparkleEffect(item.mesh.position);
    });
  }

  resetGiftsHidden() {
    this.buildHiddenGifts();
  }

  startDragonSequence() {
    this.fireballTimer = this.fireballInterval;
    this.dragon.startSpawnDelay(5.0);
  }

  hideAndResetDragon() {
    this.fireballTimer = 0;
    this.dragon.hideAndReset();
    this.fireballs.forEach(fb => {
      this.scene.remove(fb.group);
      this.scene.remove(fb.warningGroup);
    });
    this.fireballs = [];
    this.snowballProjectiles.forEach(sb => this.scene.remove(sb.mesh));
    this.snowballProjectiles = [];
  }

  shootPlayerSnowball(originPos, directionVec) {
    const ballGroup = new THREE.Group();
    ballGroup.position.copy(originPos).add(new THREE.Vector3(0, 2.0, 0));

    const core = new THREE.Mesh(
      new THREE.SphereGeometry(0.45, 16, 16),
      new THREE.MeshStandardMaterial({
        color: 0xe0f2fe,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.85,
        roughness: 0.2
      })
    );
    const aura = new THREE.Mesh(
      new THREE.SphereGeometry(0.68, 14, 14),
      new THREE.MeshBasicMaterial({
        color: 0x7dd3fc,
        transparent: true,
        opacity: 0.45
      })
    );
    ballGroup.add(core, aura);
    this.scene.add(ballGroup);

    this.snowballProjectiles.push({
      mesh: ballGroup,
      vel: directionVec.clone().normalize().multiplyScalar(32),
      life: 1.6
    });
  }

  spawnFrostBurstEffect(pos) {
    for (let i = 0; i < 22; i++) {
      const shard = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.24, 0),
        new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xe0f2fe : 0x38bdf8 })
      );
      shard.position.copy(pos);
      const vel = new THREE.Vector3(
        (Math.random() - 0.5) * 10,
        1.5 + Math.random() * 6,
        (Math.random() - 0.5) * 10
      );
      this.scene.add(shard);
      this.sparkles.push({ mesh: shard, vel, life: 0.85 });
    }
  }

  spawnFireballFromOrigin(startPos, targetPos) {
    const landingPos = new THREE.Vector3(targetPos.x, 0.06, targetPos.z);
    const impactRadius = 3.2;

    const warningGroup = new THREE.Group();
    warningGroup.position.copy(landingPos);

    const outerZone = new THREE.Mesh(
      new THREE.CircleGeometry(impactRadius, 36),
      new THREE.MeshBasicMaterial({
        color: 0xff1e1e,
        transparent: true,
        opacity: 0.24,
        depthWrite: false
      })
    );
    outerZone.rotation.x = -Math.PI / 2;

    const borderRing = new THREE.Mesh(
      new THREE.RingGeometry(impactRadius - 0.14, impactRadius, 36),
      new THREE.MeshBasicMaterial({
        color: 0xff595e,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85
      })
    );
    borderRing.rotation.x = -Math.PI / 2;

    const innerTimerRing = new THREE.Mesh(
      new THREE.RingGeometry(0.1, 0.35, 32),
      new THREE.MeshBasicMaterial({
        color: 0xffd166,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.75
      })
    );
    innerTimerRing.rotation.x = -Math.PI / 2;
    innerTimerRing.position.y = 0.02;

    warningGroup.add(outerZone, borderRing, innerTimerRing);
    this.scene.add(warningGroup);

    const ballGroup = new THREE.Group();
    ballGroup.position.copy(startPos);

    const core = new THREE.Mesh(
      new THREE.SphereGeometry(0.55, 18, 18),
      new THREE.MeshBasicMaterial({ color: 0xfff3b0 })
    );
    const outerFlame = new THREE.Mesh(
      new THREE.SphereGeometry(0.88, 18, 18),
      new THREE.MeshBasicMaterial({
        color: 0xff6d00,
        transparent: true,
        opacity: 0.82
      })
    );
    const tail = new THREE.Mesh(
      new THREE.ConeGeometry(0.75, 2.4, 14),
      new THREE.MeshBasicMaterial({
        color: 0xff2a00,
        transparent: true,
        opacity: 0.72
      })
    );
    tail.rotation.x = -Math.PI / 2;
    tail.position.z = -1.25;

    const ballLight = new THREE.PointLight(0xff5400, 2.2, 10);
    ballGroup.add(core, outerFlame, tail, ballLight);
    this.scene.add(ballGroup);

    this.fireballs.push({
      group: ballGroup,
      warningGroup,
      innerTimerRing,
      impactRadius,
      startPos,
      landingPos,
      progress: 0,
      flightTime: 1.3
    });
  }

  spawnSparkleEffect(pos) {
    for (let i = 0; i < 16; i++) {
      const p = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.18, 0),
        new THREE.MeshBasicMaterial({ color: 0xffe066 })
      );
      p.position.copy(pos).add(new THREE.Vector3(0, 1.1, 0));
      const vel = new THREE.Vector3(
        (Math.random() - 0.5) * 6.5,
        2.2 + Math.random() * 4.2,
        (Math.random() - 0.5) * 6.5
      );
      this.scene.add(p);
      this.sparkles.push({ mesh: p, vel, life: 0.8 });
    }
  }

  spawnFireSparks(pos) {
    for (let i = 0; i < 12; i++) {
      const sp = new THREE.Mesh(
        new THREE.SphereGeometry(0.14, 8, 8),
        new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xffbe0b : 0xff4500 })
      );
      sp.position.copy(pos);
      const vel = new THREE.Vector3(
        (Math.random() - 0.5) * 8,
        2.5 + Math.random() * 5,
        (Math.random() - 0.5) * 8
      );
      this.scene.add(sp);
      this.embers.push({ mesh: sp, vel, life: 0.55 });
    }
  }

  update(dt, elapsed, playerPos, playerMoveSpeed, onFireballHit, onDragonTouch, onDragonFrozen) {
    const posAttr = this.snowGeo.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
      const speed = 5.2 + (i % 5) * 1.15;
      let y = posAttr.getY(i) - speed * dt;
      let x = posAttr.getX(i) + Math.sin(elapsed * 0.9 + i) * 0.7 * dt;
      if (y < 0) y = 45;
      posAttr.setY(i, y);
      posAttr.setX(i, x);
    }
    posAttr.needsUpdate = true;

    const star = this.giantTree.getObjectByName('treeStar');
    if (star) star.rotation.y += dt * 1.5;

    this.ornamentLights.forEach((mat, idx) => {
      mat.emissiveIntensity = 0.4 + Math.sin(elapsed * 3.2 + idx) * 0.35;
    });
    this.stringLights.forEach((mat, idx) => {
      mat.emissiveIntensity = 0.65 + Math.sin(elapsed * 5.0 + idx * 0.8) * 0.55;
    });

    if (this.questFloatingSprite && this.questFloatingSprite.visible) {
      this.questFloatingSprite.position.y = 8.8 + Math.sin(elapsed * 2.5) * 0.25;
    }
    if (this.houseGoldenRing && this.houseGoldenRing.visible) {
      const pulse = 1 + Math.sin(elapsed * 3.5) * 0.08;
      this.houseGoldenRing.scale.set(pulse, pulse, 1);
    }

    this.campfireFlames.forEach((f, idx) => {
      f.scale.y = 0.85 + Math.sin(elapsed * 13 + idx * 2.1) * 0.26;
      f.rotation.y += dt * 4.5;
    });
    if (this.campfireLight) {
      this.campfireLight.intensity = 2.5 + Math.sin(elapsed * 16) * 0.5;
    }
    if (Math.random() < dt * 4 && this.campfireWorldPos) {
      this.spawnFireSparks(this.campfireWorldPos.clone().add(new THREE.Vector3(0, 1.3, 0)));
    }

    this.giftItems.forEach((g, idx) => {
      if (g.mesh.visible && !g.collected && !g.delivered) {
        g.mesh.position.y = Math.sin(elapsed * 2.8 + idx) * 0.16;
        g.mesh.rotation.y += dt * 1.4;
      }
    });

    if (this.giantGiftGroup.visible) {
      this.giantGiftGroup.position.y = Math.sin(elapsed * 2.2) * 0.12;
    }

    // Cập nhật cầu tuyết do người chơi bắn (phím F)
    for (let i = this.snowballProjectiles.length - 1; i >= 0; i--) {
      const sb = this.snowballProjectiles[i];
      sb.life -= dt;
      sb.mesh.position.addScaledVector(sb.vel, dt);
      sb.mesh.rotation.x += dt * 12;

      let hit = false;
      if (this.dragon.active) {
        const dPos = this.dragon.getHitCenterPosition();
        const distDragon = Math.hypot(sb.mesh.position.x - dPos.x, sb.mesh.position.z - dPos.z);
        if (distDragon < 3.4) {
          this.dragon.freeze(3.0);
          this.spawnFrostBurstEffect(dPos);
          if (onDragonFrozen) onDragonFrozen();
          hit = true;
        }
      }

      if (!hit) {
        for (const obs of this.obstacles) {
          if (Math.hypot(sb.mesh.position.x - obs.x, sb.mesh.position.z - obs.z) < obs.radius * 0.85) {
            this.spawnFrostBurstEffect(sb.mesh.position);
            hit = true;
            break;
          }
        }
      }

      if (hit || sb.life <= 0) {
        this.scene.remove(sb.mesh);
        this.snowballProjectiles.splice(i, 1);
      }
    }

    for (let i = this.sparkles.length - 1; i >= 0; i--) {
      const sp = this.sparkles[i];
      sp.life -= dt;
      sp.mesh.position.addScaledVector(sp.vel, dt);
      sp.mesh.rotation.x += dt * 8;
      if (sp.life <= 0) {
        this.scene.remove(sp.mesh);
        this.sparkles.splice(i, 1);
      }
    }

    for (let i = this.embers.length - 1; i >= 0; i--) {
      const em = this.embers[i];
      em.life -= dt;
      em.vel.y -= 9.8 * dt;
      em.mesh.position.addScaledVector(em.vel, dt);
      if (em.life <= 0) {
        this.scene.remove(em.mesh);
        this.embers.splice(i, 1);
      }
    }

    this.dragon.update(
      dt,
      elapsed,
      playerPos,
      playerMoveSpeed,
      this.obstacles,
      onDragonTouch,
      (stepDt) => {
        this.fireballTimer -= stepDt;
        if (this.fireballTimer <= 0) {
          this.fireballTimer = this.fireballInterval;
          this.spawnFireballFromOrigin(this.dragon.getFireOriginPosition(), playerPos);
        }
      }
    );

    for (let i = this.fireballs.length - 1; i >= 0; i--) {
      const fb = this.fireballs[i];
      fb.progress += dt / fb.flightTime;
      const t = Math.min(1, fb.progress);

      fb.group.position.lerpVectors(fb.startPos, fb.landingPos, t);
      fb.group.position.y += Math.sin(t * Math.PI) * 6.0;
      fb.group.lookAt(fb.landingPos.x, fb.group.position.y - 1, fb.landingPos.z);
      fb.group.rotation.z += dt * 14;

      const shrinkScale = Math.max(0.15, 1 - t * 0.82);
      fb.innerTimerRing.scale.set(shrinkScale * (fb.impactRadius / 0.35), shrinkScale * (fb.impactRadius / 0.35), 1);

      if (t >= 1) {
        this.spawnFireSparks(fb.landingPos.clone().add(new THREE.Vector3(0, 0.5, 0)));
        const hitDist = Math.hypot(playerPos.x - fb.landingPos.x, playerPos.z - fb.landingPos.z);
        if (hitDist <= fb.impactRadius && onFireballHit) {
          onFireballHit();
        }
        this.scene.remove(fb.group);
        this.scene.remove(fb.warningGroup);
        this.fireballs.splice(i, 1);
      }
    }
  }
}
import * as THREE from 'three';
import { FireDragonEntity } from './dragon.js';

export class ChristmasWorld {
  constructor(scene) {
    this.scene = scene;
    this.boundsLimit = 38;
    this.obstacles = [];
    this.giftItems = [];
    this.sparkles = [];
    this.playerSnowballs = [];
    this.dragonFireballs = [];
    this.fireballTimer = 0;
    this.stringLights = [];
    this.treeOrnaments = [];
    this.treeStars = [];

    // Ngôi nhà đặt tại (-9, 0, -8)
    this.housePos = new THREE.Vector3(-9, 0, -8);
    this.houseWidth = 10.6;
    this.houseDepth = 11.4;
    this.houseWallHeight = 4.6;

    // Cửa trước nhà
    this.doorOpen = false;
    this.doorPivot = null;
    this.doorInteractPos = new THREE.Vector3(this.housePos.x, 0, this.housePos.z + this.houseDepth * 0.5 + 1.35);

    // Khu đất trống phía trước/bên phải dễ nhìn + vòng xanh báo hiệu khi hoàn thành
    this.emptyLotPos = new THREE.Vector3(8, 0, 2);
    this.blueZoneRing = null;

    this.giantGiftGroup = new THREE.Group();
    this.giantGiftGroup.position.set(this.emptyLotPos.x, 11.0, this.emptyLotPos.z);
    this.giantGiftGroup.visible = false;
    this.giantGiftFalling = false;
    this.giantGiftLanded = false;
    this.giantGiftTargetY = 0;
    this.scene.add(this.giantGiftGroup);

    this.dragon = new FireDragonEntity(this.scene, new THREE.Vector3(24, 0, 22));

    this.setupLighting();
    this.buildEnvironment();
    this.buildGiantGiftBox();
    this.buildCollectibleGifts();
  }

  setupLighting() {
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x334155, 1.0);
    hemi.position.set(0, 40, 0);
    this.scene.add(hemi);

    const dirLight = new THREE.DirectionalLight(0xfff7ed, 1.35);
    dirLight.position.set(22, 34, 18);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.set(2048, 2048);
    dirLight.shadow.camera.near = 2;
    dirLight.shadow.camera.far = 110;
    const d = 42;
    dirLight.shadow.camera.left = -d;
    dirLight.shadow.camera.right = d;
    dirLight.shadow.camera.top = d;
    dirLight.shadow.camera.bottom = -d;
    this.scene.add(dirLight);
  }

  buildEnvironment() {
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0xeef6ff,
      roughness: 0.85
    });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(140, 140), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.scene.add(ground);

    const pathMat = new THREE.MeshStandardMaterial({
      color: 0xdbeafe,
      roughness: 0.75
    });
    const path = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 34), pathMat);
    path.rotation.x = -Math.PI / 2;
    path.position.set(0, 0.02, 4);
    path.receiveShadow = true;
    this.scene.add(path);

    // Vòng màu xanh nổi bật trên khu đất trống khi hoàn thành nhiệm vụ
    const blueZoneGroup = new THREE.Group();
    blueZoneGroup.position.set(this.emptyLotPos.x, 0.05, this.emptyLotPos.z);
    blueZoneGroup.visible = false;

    const outerBlueRing = new THREE.Mesh(
      new THREE.RingGeometry(2.6, 3.25, 48),
      new THREE.MeshBasicMaterial({
        color: 0x0ea5e9,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9
      })
    );
    outerBlueRing.rotation.x = -Math.PI / 2;

    const innerBlueGlow = new THREE.Mesh(
      new THREE.CircleGeometry(2.55, 48),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.24
      })
    );
    innerBlueGlow.rotation.x = -Math.PI / 2;
    innerBlueGlow.position.y = -0.01;

    blueZoneGroup.add(outerBlueRing, innerBlueGlow);
    this.blueZoneRing = blueZoneGroup;
    this.scene.add(this.blueZoneRing);

    this.buildCozyHouse(this.housePos.x, this.housePos.z);

    const treePositions = [
      [-21, 9], [20, 10], [19, -15], [-5, -23],
      [12, 19], [-23, -19], [25, 18], [0, 26]
    ];
    treePositions.forEach(([x, z], idx) => {
      this.buildPineTree(x, z, idx % 2 === 0);
      this.obstacles.push({ x, z, radius: 1.5 });
    });

    const rockPositions = [
      [15, -4], [-8, 12], [-14, 16], [16, 16]
    ];
    rockPositions.forEach(([x, z]) => {
      const rock = new THREE.Mesh(
        new THREE.DodecahedronGeometry(1.1, 0),
        new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.9 })
      );
      rock.position.set(x, 0.65, z);
      rock.castShadow = true;
      rock.receiveShadow = true;
      this.scene.add(rock);
      this.obstacles.push({ x, z, radius: 1.25 });
    });
  }

  buildCozyHouse(x, z) {
    const house = new THREE.Group();
    house.position.set(x, 0, z);

    const W = this.houseWidth;
    const D = this.houseDepth;
    const H = this.houseWallHeight;
    const wallThick = 0.55;
    const doorGapHalf = 1.05;

    const wallMat = new THREE.MeshStandardMaterial({
      color: 0x991b1b,
      roughness: 0.72
    });
    const trimWoodMat = new THREE.MeshStandardMaterial({
      color: 0x5c2c16,
      roughness: 0.68
    });
    const roofMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.58
    });
    const snowMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.85
    });
    const warmWindowMat = new THREE.MeshStandardMaterial({
      color: 0xffdf7d,
      emissive: 0xffa61a,
      emissiveIntensity: 1.25,
      roughness: 0.25
    });
    const goldAccentMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xd97706,
      emissiveIntensity: 0.48,
      metalness: 0.78,
      roughness: 0.22
    });
    const floorWoodMat = new THREE.MeshStandardMaterial({
      color: 0x7c3f1d,
      roughness: 0.65
    });

    const mainFloor = new THREE.Mesh(new THREE.BoxGeometry(W - 0.5, 0.24, D - 0.5), floorWoodMat);
    mainFloor.position.set(0, 0.12, 0);
    mainFloor.receiveShadow = true;
    house.add(mainFloor);

    const backWall = new THREE.Mesh(new THREE.BoxGeometry(W, H, wallThick), wallMat);
    backWall.position.set(0, H * 0.5, -D * 0.5 + wallThick * 0.5);
    backWall.castShadow = true;
    backWall.receiveShadow = true;
    house.add(backWall);

    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(wallThick, H, D), wallMat);
    leftWall.position.set(-W * 0.5 + wallThick * 0.5, H * 0.5, 0);
    leftWall.castShadow = true;
    leftWall.receiveShadow = true;
    house.add(leftWall);

    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(wallThick, H, D), wallMat);
    rightWall.position.set(W * 0.5 - wallThick * 0.5, H * 0.5, 0);
    rightWall.castShadow = true;
    rightWall.receiveShadow = true;
    house.add(rightWall);

    const sideFrontW = (W - doorGapHalf * 2) * 0.5;
    const frontLeftWall = new THREE.Mesh(new THREE.BoxGeometry(sideFrontW, H, wallThick), wallMat);
    frontLeftWall.position.set(-doorGapHalf - sideFrontW * 0.5, H * 0.5, D * 0.5 - wallThick * 0.5);
    frontLeftWall.castShadow = true;
    frontLeftWall.receiveShadow = true;
    house.add(frontLeftWall);

    const frontRightWall = new THREE.Mesh(new THREE.BoxGeometry(sideFrontW, H, wallThick), wallMat);
    frontRightWall.position.set(doorGapHalf + sideFrontW * 0.5, H * 0.5, D * 0.5 - wallThick * 0.5);
    frontRightWall.castShadow = true;
    frontRightWall.receiveShadow = true;
    house.add(frontRightWall);

    const lintelHeight = H - 2.75;
    const lintelWall = new THREE.Mesh(new THREE.BoxGeometry(doorGapHalf * 2, lintelHeight, wallThick), wallMat);
    lintelWall.position.set(0, 2.75 + lintelHeight * 0.5, D * 0.5 - wallThick * 0.5);
    house.add(lintelWall);

    this.doorPivot = new THREE.Group();
    this.doorPivot.position.set(-doorGapHalf + 0.12, 0.24, D * 0.5 - wallThick * 0.5);

    const doorLeaf = new THREE.Mesh(
      new THREE.BoxGeometry(doorGapHalf * 2 - 0.24, 2.5, 0.22),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.58 })
    );
    doorLeaf.position.set(doorGapHalf - 0.12, 1.25, 0);
    doorLeaf.castShadow = true;

    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 10), goldAccentMat);
    knob.position.set(doorGapHalf * 2 - 0.5, 1.2, 0.16);
    this.doorPivot.add(doorLeaf, knob);
    house.add(this.doorPivot);

    const wreath = new THREE.Mesh(
      new THREE.TorusGeometry(0.42, 0.1, 8, 20),
      new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.7 })
    );
    wreath.position.set(0, 3.35, D * 0.5 + 0.08);
    house.add(wreath);

    [-3.3, 3.3].forEach(wx => {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.65, 1.65, 0.24), trimWoodMat);
      frame.position.set(wx, 2.35, D * 0.5);
      house.add(frame);

      const win = new THREE.Mesh(new THREE.BoxGeometry(1.32, 1.32, 0.26), warmWindowMat);
      win.position.set(wx, 2.35, D * 0.5 + 0.02);
      house.add(win);

      const sillSnow = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.2, 0.46), snowMat);
      sillSnow.position.set(wx, 1.5, D * 0.5 + 0.12);
      house.add(sillSnow);
    });

    const roof = new THREE.Mesh(new THREE.ConeGeometry(8.4, 3.6, 4), roofMat);
    roof.position.y = H + 1.8;
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;
    house.add(roof);

    const roofSnow = new THREE.Mesh(new THREE.ConeGeometry(8.62, 2.8, 4), snowMat);
    roofSnow.position.y = H + 2.25;
    roofSnow.rotation.y = Math.PI / 4;
    house.add(roofSnow);

    const chimney = new THREE.Mesh(
      new THREE.BoxGeometry(1.2, 2.6, 1.2),
      new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.75 })
    );
    chimney.position.set(2.8, H + 2.5, -1.8);
    chimney.castShadow = true;
    house.add(chimney);

    const chimneySnow = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.32, 1.4), snowMat);
    chimneySnow.position.set(2.8, H + 3.85, -1.8);
    house.add(chimneySnow);

    const bulbColors = [0xff4d4d, 0xffd166, 0x38bdf8, 0x4ade80, 0xff4d4d, 0xffd166, 0x38bdf8, 0x4ade80, 0xff4d4d];
    bulbColors.forEach((col, idx) => {
      const t = idx / (bulbColors.length - 1);
      const bx = THREE.MathUtils.lerp(-4.9, 4.9, t);
      const bulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.13, 10, 10),
        new THREE.MeshBasicMaterial({ color: col })
      );
      bulb.position.set(bx, H - 0.18 - Math.sin(t * Math.PI) * 0.22, D * 0.5 + 0.14);
      house.add(bulb);
      this.stringLights.push(bulb);
    });

    this.porchLight = new THREE.PointLight(0xffb347, 2.8, 18);
    this.porchLight.position.set(0, 2.8, D * 0.5 + 1.5);
    house.add(this.porchLight);

    this.houseGoldenRing = new THREE.Mesh(
      new THREE.RingGeometry(4.4, 4.9, 40),
      new THREE.MeshBasicMaterial({
        color: 0xffd166,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.78
      })
    );
    this.houseGoldenRing.rotation.x = -Math.PI / 2;
    this.houseGoldenRing.position.set(0, 0.06, D * 0.5 + 1.2);
    house.add(this.houseGoldenRing);

    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
    ctx.fillRect(16, 18, 480, 92);
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 5;
    ctx.strokeRect(16, 18, 480, 92);
    ctx.fillStyle = '#ffe082';
    ctx.font = 'bold 34px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🎄 Nhà của Tú và Minh', 256, 65);

    const tex = new THREE.CanvasTexture(canvas);
    const spriteMat = new THREE.SpriteMaterial({ map: tex, transparent: true });
    this.questFloatingSprite = new THREE.Sprite(spriteMat);
    this.questFloatingSprite.scale.set(5.8, 1.45, 1);
    this.questFloatingSprite.position.set(0, H + 4.4, 0);
    house.add(this.questFloatingSprite);

    this.scene.add(house);
  }

  constrainPlayerPosition(pos, radius = 0.65) {
    const cx = this.housePos.x;
    const cz = this.housePos.z;
    const halfW = this.houseWidth * 0.5;
    const halfD = this.houseDepth * 0.5;
    const doorHalfW = 0.95;

    const relX = pos.x - cx;
    const relZ = pos.z - cz;

    const insideFootprintX = Math.abs(relX) < halfW + radius;
    const insideFootprintZ = Math.abs(relZ) < halfD + radius;

    if (insideFootprintX && insideFootprintZ) {
      const nearFrontDoor =
        this.doorOpen &&
        Math.abs(relX) < doorHalfW &&
        relZ >= halfD - 1.2 &&
        relZ <= halfD + radius + 0.35;

      const alreadyInside =
        Math.abs(relX) < halfW - 0.35 &&
        relZ > -halfD + 0.35 &&
        relZ < halfD - 0.35;

      if (!nearFrontDoor && !alreadyInside) {
        const penLeft = Math.abs(relX - (-halfW - radius));
        const penRight = Math.abs(relX - (halfW + radius));
        const penFront = Math.abs(relZ - (halfD + radius));
        const penBack = Math.abs(relZ - (-halfD - radius));
        const minPen = Math.min(penLeft, penRight, penFront, penBack);

        if (minPen === penLeft) pos.x = cx - halfW - radius;
        else if (minPen === penRight) pos.x = cx + halfW + radius;
        else if (minPen === penFront) pos.z = cz + halfD + radius;
        else pos.z = cz - halfD - radius;
      }
    }

    const updatedRelX = pos.x - cx;
    const updatedRelZ = pos.z - cz;
    if (Math.abs(updatedRelX) < halfW && updatedRelZ > -halfD && updatedRelZ < halfD) {
      const maxInnerX = halfW - 0.55 - radius;
      const minInnerZ = -halfD + 0.55 + radius;
      const maxInnerZ = halfD - 0.55 - radius;

      pos.x = cx + THREE.MathUtils.clamp(updatedRelX, -maxInnerX, maxInnerX);
      pos.z = cz + THREE.MathUtils.clamp(updatedRelZ, minInnerZ, maxInnerZ);

      if (!this.doorOpen && updatedRelZ > maxInnerZ - 0.35 && Math.abs(updatedRelX) < doorHalfW + 0.3) {
        pos.z = cz + maxInnerZ - 0.35;
      }
    }

    if (pos.y < 0) pos.y = 0;

    for (const obs of this.obstacles) {
      const dx = pos.x - obs.x;
      const dz = pos.z - obs.z;
      const dist = Math.hypot(dx, dz);
      const minDist = obs.radius + radius;
      if (dist < minDist && dist > 0.0001) {
        pos.x = obs.x + (dx / dist) * minDist;
        pos.z = obs.z + (dz / dist) * minDist;
      }
    }
  }

  setDoorOpen(open) {
    this.doorOpen = !!open;
    if (this.doorPivot) {
      this.doorPivot.rotation.y = this.doorOpen ? -Math.PI * 0.55 : 0;
    }
  }

  // Hiện vòng xanh trên khu đất trống & thả món quà to rơi xuống
  dropGiantGiftInBlueLot() {
    if (this.blueZoneRing) {
      this.blueZoneRing.visible = true;
    }
    this.giantGiftGroup.visible = true;
    this.giantGiftGroup.position.set(this.emptyLotPos.x, 11.0, this.emptyLotPos.z);
    this.giantGiftFalling = true;
    this.giantGiftLanded = false;
  }

  buildPineTree(x, z, richlyDecorated = true) {
    const tree = new THREE.Group();
    tree.position.set(x, 0, z);

    const baseSnow = new THREE.Mesh(
      new THREE.CylinderGeometry(2.35, 2.65, 0.22, 16),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85 })
    );
    baseSnow.position.y = 0.11;
    baseSnow.receiveShadow = true;
    tree.add(baseSnow);

    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36, 0.56, 2.0, 10),
      new THREE.MeshStandardMaterial({ color: 0x4a2c18, roughness: 0.85 })
    );
    trunk.position.y = 1.0;
    trunk.castShadow = true;
    tree.add(trunk);

    const foliageMat = new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.72 });
    const leafTipMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.65 });
    const snowCapMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 });

    const layers = [
      { r: 2.35, h: 2.2, y: 2.35 },
      { r: 1.95, h: 2.0, y: 3.45 },
      { r: 1.55, h: 1.85, y: 4.45 },
      { r: 1.15, h: 1.65, y: 5.35 },
      { r: 0.75, h: 1.4, y: 6.15 }
    ];

    layers.forEach((l, idx) => {
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(l.r, l.h, 12),
        idx % 2 === 0 ? foliageMat : leafTipMat
      );
      cone.position.y = l.y;
      cone.castShadow = true;
      cone.receiveShadow = true;
      tree.add(cone);

      const snowRim = new THREE.Mesh(
        new THREE.ConeGeometry(l.r * 1.02, l.h * 0.34, 12, 1, true),
        snowCapMat
      );
      snowRim.position.y = l.y + l.h * 0.33;
      tree.add(snowRim);

      if (richlyDecorated) {
        const ornamentColors = [0xef4444, 0xfbbf24, 0x3b82f6, 0xf43f5e, 0xeab308];
        const count = 6 - Math.min(3, idx);
        for (let o = 0; o < count; o++) {
          const ang = (o / count) * Math.PI * 2 + idx * 0.55;
          const rad = l.r * 0.78;
          const bauble = new THREE.Mesh(
            new THREE.SphereGeometry(0.16, 12, 12),
            new THREE.MeshStandardMaterial({
              color: ornamentColors[(o + idx) % ornamentColors.length],
              emissive: ornamentColors[(o + idx) % ornamentColors.length],
              emissiveIntensity: 0.35,
              roughness: 0.2,
              metalness: 0.65
            })
          );
          bauble.position.set(
            Math.cos(ang) * rad,
            l.y - l.h * 0.25,
            Math.sin(ang) * rad
          );
          tree.add(bauble);
          this.treeOrnaments.push(bauble);
        }

        const garland = new THREE.Mesh(
          new THREE.TorusGeometry(l.r * 0.86, 0.055, 6, 24),
          new THREE.MeshBasicMaterial({ color: idx % 2 === 0 ? 0xffd166 : 0xff595e })
        );
        garland.rotation.x = Math.PI / 2 + 0.14;
        garland.position.y = l.y - l.h * 0.12;
        tree.add(garland);
      }
    });

    const starGroup = new THREE.Group();
    starGroup.position.y = 7.05;
    const starCore = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.46, 0),
      new THREE.MeshBasicMaterial({ color: 0xfff066 })
    );
    const starSpikes = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.68, 0),
      new THREE.MeshBasicMaterial({
        color: 0xffb703,
        transparent: true,
        opacity: 0.45
      })
    );
    starSpikes.scale.set(1.25, 1.25, 0.45);
    starGroup.add(starCore, starSpikes);
    tree.add(starGroup);
    this.treeStars.push(starGroup);

    if (richlyDecorated) {
      const miniGifts = [
        { x: 1.25, z: 1.1, s: 0.58, c: 0xdc2626, r: 0xfbbf24 },
        { x: -1.35, z: 0.95, s: 0.5, c: 0x2563eb, r: 0xfde047 },
        { x: 0.15, z: 1.65, s: 0.46, c: 0xd97706, r: 0xfef08a }
      ];
      miniGifts.forEach(mg => {
        const box = new THREE.Mesh(
          new THREE.BoxGeometry(mg.s, mg.s, mg.s),
          new THREE.MeshStandardMaterial({ color: mg.c, roughness: 0.35 })
        );
        box.position.set(mg.x, 0.22 + mg.s * 0.5, mg.z);
        box.rotation.y = mg.x * 0.8;
        box.castShadow = true;

        const ribA = new THREE.Mesh(
          new THREE.BoxGeometry(mg.s * 1.04, mg.s * 1.04, mg.s * 0.18),
          new THREE.MeshStandardMaterial({ color: mg.r, metalness: 0.65, roughness: 0.25 })
        );
        ribA.position.copy(box.position);
        ribA.rotation.copy(box.rotation);

        const ribB = new THREE.Mesh(
          new THREE.BoxGeometry(mg.s * 0.18, mg.s * 1.04, mg.s * 1.04),
          new THREE.MeshStandardMaterial({ color: mg.r, metalness: 0.65, roughness: 0.25 })
        );
        ribB.position.copy(box.position);
        ribB.rotation.copy(box.rotation);

        tree.add(box, ribA, ribB);
      });
    }

    this.scene.add(tree);
  }

  createDetailedGiftMesh(size, bodyColorHex, ribbonColorHex) {
    const gift = new THREE.Group();

    const bodyMat = new THREE.MeshStandardMaterial({
      color: bodyColorHex,
      emissive: bodyColorHex,
      emissiveIntensity: 0.22,
      roughness: 0.28,
      metalness: 0.18
    });

    const ribbonMat = new THREE.MeshStandardMaterial({
      color: ribbonColorHex,
      emissive: ribbonColorHex,
      emissiveIntensity: 0.42,
      metalness: 0.78,
      roughness: 0.2
    });

    const box = new THREE.Mesh(
      new THREE.BoxGeometry(size, size * 0.84, size),
      bodyMat
    );
    box.position.y = size * 0.42;
    box.castShadow = true;
    box.receiveShadow = true;
    gift.add(box);

    const lid = new THREE.Mesh(
      new THREE.BoxGeometry(size * 1.08, size * 0.2, size * 1.08),
      bodyMat
    );
    lid.position.y = size * 0.9;
    lid.castShadow = true;
    gift.add(lid);

    const rX = new THREE.Mesh(
      new THREE.BoxGeometry(size * 1.11, size * 1.02, size * 0.18),
      ribbonMat
    );
    rX.position.y = size * 0.51;
    gift.add(rX);

    const rZ = new THREE.Mesh(
      new THREE.BoxGeometry(size * 0.18, size * 1.02, size * 1.11),
      ribbonMat
    );
    rZ.position.y = size * 0.51;
    gift.add(rZ);

    const bowGroup = new THREE.Group();
    bowGroup.position.y = size * 1.05;

    for (let b = 0; b < 4; b++) {
      const ang = (b / 4) * Math.PI * 2 + Math.PI / 4;
      const loop = new THREE.Mesh(
        new THREE.TorusGeometry(size * 0.17, size * 0.055, 8, 16),
        ribbonMat
      );
      loop.position.set(Math.cos(ang) * size * 0.14, size * 0.07, Math.sin(ang) * size * 0.14);
      loop.rotation.set(0.45, -ang, 0.35);
      bowGroup.add(loop);
    }

    const knot = new THREE.Mesh(
      new THREE.OctahedronGeometry(size * 0.11, 0),
      ribbonMat
    );
    knot.position.y = size * 0.05;
    bowGroup.add(knot);

    gift.add(bowGroup);
    return gift;
  }

  buildGiantGiftBox() {
    const pedestal = new THREE.Mesh(
      new THREE.RingGeometry(1.65, 2.2, 40),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9
      })
    );
    pedestal.rotation.x = -Math.PI / 2;
    pedestal.position.y = 0.05;
    this.giantGiftGroup.add(pedestal);

    const giantBox = this.createDetailedGiftMesh(2.35, 0xdc2626, 0xffd166);
    this.giantGiftGroup.add(giantBox);
  }

  // 8 hộp quà đều đặt ngoài trời thoáng đãng, dễ tìm & xa nhau
  buildCollectibleGifts() {
    const coords = [
      [14, 4],
      [-18, 11],
      [14, -18],
      [-22, -13],
      [23, 14],
      [-11, 22],
      [6, -22],
      [1, 16]
    ];
    const colors = [0xef4444, 0x2563eb, 0x059669, 0xd97706, 0xdb2777, 0x7c3aed, 0x0891b2, 0xea580c];

    coords.forEach(([x, z], idx) => {
      const g = new THREE.Group();
      g.position.set(x, 0.25, z);
      g.visible = false;

      const detailedBox = this.createDetailedGiftMesh(1.05, colors[idx % colors.length], 0xffd166);
      g.add(detailedBox);

      const halo = new THREE.Mesh(
        new THREE.RingGeometry(0.72, 0.92, 28),
        new THREE.MeshBasicMaterial({
          color: 0xffe082,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.72
        })
      );
      halo.rotation.x = -Math.PI / 2;
      halo.position.y = -0.18;
      g.add(halo);

      this.scene.add(g);

      this.giftItems.push({
        mesh: g,
        baseY: 0.25,
        collected: false,
        delivered: false
      });
    });
  }

  revealAllGifts() {
    this.giftItems.forEach(item => {
      if (!item.collected && !item.delivered) {
        item.mesh.visible = true;
      }
    });
  }

  resetGiftsHidden() {
    this.giftItems.forEach(item => {
      item.collected = false;
      item.delivered = false;
      item.mesh.visible = false;
    });
    this.setDoorOpen(false);
    if (this.blueZoneRing) {
      this.blueZoneRing.visible = false;
    }
    this.giantGiftFalling = false;
    this.giantGiftLanded = false;
    this.giantGiftGroup.visible = false;
    this.giantGiftGroup.position.set(this.emptyLotPos.x, 11.0, this.emptyLotPos.z);
  }

  startDragonSequence(attackInterval = 2.0) {
    this.dragon.startSpawnDelay(5.0);
    this.fireballTimer = attackInterval;
  }

  hideAndResetDragon() {
    this.dragon.hideAndReset();
    this.dragonFireballs.forEach(fb => {
      this.scene.remove(fb.group);
      if (fb.laneIndicator) this.scene.remove(fb.laneIndicator);
    });
    this.dragonFireballs = [];
  }

  shootPlayerSnowball(originPos, dir) {
    const ball = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 14, 14),
      new THREE.MeshStandardMaterial({
        color: 0xe0f2fe,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.55,
        roughness: 0.2
      })
    );
    ball.position.set(originPos.x, originPos.y + 1.4, originPos.z);
    this.scene.add(ball);
    this.playerSnowballs.push({
      mesh: ball,
      vel: dir.clone().normalize().multiplyScalar(28),
      life: 2.2
    });
  }

  spawnDragonFireball(playerPos) {
    if (!this.dragon.active || this.dragon.isFrozen() || this.dragon.slamState !== 'none') return;

    const origin = this.dragon.getFireOriginPosition();
    const target = new THREE.Vector3(playerPos.x, playerPos.y + 1.1, playerPos.z);
    const dir = target.sub(origin).normalize();
    const flatDir = new THREE.Vector3(dir.x, 0, dir.z);
    if (flatDir.lengthSq() > 0.0001) {
      flatDir.normalize();
    } else {
      flatDir.set(0, 0, 1);
    }

    const fbGroup = new THREE.Group();
    fbGroup.position.copy(origin);

    const hotCore = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xfffbeb })
    );
    const outerFire = new THREE.Mesh(
      new THREE.SphereGeometry(0.76, 18, 18),
      new THREE.MeshBasicMaterial({
        color: 0xff5400,
        transparent: true,
        opacity: 0.92
      })
    );
    const flameHalo = new THREE.Mesh(
      new THREE.SphereGeometry(1.02, 14, 14),
      new THREE.MeshBasicMaterial({
        color: 0xdc2626,
        transparent: true,
        opacity: 0.35
      })
    );
    const spinRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.95, 0.11, 8, 24),
      new THREE.MeshBasicMaterial({ color: 0xffe066 })
    );

    const tailLen = 2.6;
    const fireTail = new THREE.Mesh(
      new THREE.ConeGeometry(0.66, tailLen, 16),
      new THREE.MeshBasicMaterial({
        color: 0xff6b00,
        transparent: true,
        opacity: 0.72
      })
    );
    fireTail.rotation.x = -Math.PI / 2;
    fireTail.position.z = -tailLen * 0.58;

    const innerTail = new THREE.Mesh(
      new THREE.ConeGeometry(0.36, tailLen * 0.85, 14),
      new THREE.MeshBasicMaterial({
        color: 0xffe066,
        transparent: true,
        opacity: 0.85
      })
    );
    innerTail.rotation.x = -Math.PI / 2;
    innerTail.position.z = -tailLen * 0.48;

    fbGroup.add(hotCore, outerFire, flameHalo, spinRing, fireTail, innerTail);
    fbGroup.lookAt(origin.clone().add(dir));
    this.scene.add(fbGroup);

    const laneLength = 22;
    const laneGroup = new THREE.Group();
    laneGroup.position.set(origin.x, 0.07, origin.z);
    laneGroup.rotation.y = Math.atan2(flatDir.x, flatDir.z);

    const laneStrip = new THREE.Mesh(
      new THREE.PlaneGeometry(1.9, laneLength),
      new THREE.MeshBasicMaterial({
        color: 0xff3b00,
        transparent: true,
        opacity: 0.24,
        side: THREE.DoubleSide
      })
    );
    laneStrip.rotation.x = -Math.PI / 2;
    laneStrip.position.z = laneLength * 0.5;

    const leftBorder = new THREE.Mesh(
      new THREE.PlaneGeometry(0.14, laneLength),
      new THREE.MeshBasicMaterial({
        color: 0xffd166,
        transparent: true,
        opacity: 0.75,
        side: THREE.DoubleSide
      })
    );
    leftBorder.rotation.x = -Math.PI / 2;
    leftBorder.position.set(-0.95, 0.01, laneLength * 0.5);

    const rightBorder = new THREE.Mesh(
      new THREE.PlaneGeometry(0.14, laneLength),
      new THREE.MeshBasicMaterial({
        color: 0xffd166,
        transparent: true,
        opacity: 0.75,
        side: THREE.DoubleSide
      })
    );
    rightBorder.rotation.x = -Math.PI / 2;
    rightBorder.position.set(0.95, 0.01, laneLength * 0.5);

    const groundDangerRing = new THREE.Mesh(
      new THREE.RingGeometry(0.95, 1.32, 28),
      new THREE.MeshBasicMaterial({
        color: 0xff5400,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide
      })
    );
    groundDangerRing.rotation.x = -Math.PI / 2;
    groundDangerRing.position.set(0, 0.02, 2.2);

    laneGroup.add(laneStrip, leftBorder, rightBorder, groundDangerRing);
    this.scene.add(laneGroup);

    this.dragonFireballs.push({
      group: fbGroup,
      spinRing,
      outerFire,
      laneIndicator: laneGroup,
      groundDangerRing,
      vel: dir.multiplyScalar(16.5),
      flatDir,
      life: 3.2
    });
  }

  spawnFireballExplosion(pos) {
    this.spawnSparkleEffect(pos);
    for (let i = 0; i < 14; i++) {
      const p = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.28, 0),
        new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xff5400 : 0xffe066 })
      );
      p.position.set(pos.x, Math.max(0.4, pos.y), pos.z);
      this.scene.add(p);
      this.sparkles.push({
        mesh: p,
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * 9.5,
          2.5 + Math.random() * 6.0,
          (Math.random() - 0.5) * 9.5
        ),
        life: 0.65
      });
    }
  }

  spawnSparkleEffect(pos) {
    for (let i = 0; i < 16; i++) {
      const p = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.19, 0),
        new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xffd166 : 0xffffff })
      );
      p.position.set(pos.x, pos.y + 1.0, pos.z);
      this.scene.add(p);
      this.sparkles.push({
        mesh: p,
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * 6.5,
          2.8 + Math.random() * 4.2,
          (Math.random() - 0.5) * 6.5
        ),
        life: 0.78
      });
    }
  }

  updateEnvironment(elapsed = 0, dt = 0.016, onGiantGiftLanded = null) {
    this.stringLights.forEach((bulb, idx) => {
      const s = 0.8 + Math.sin(elapsed * 5.5 + idx * 1.1) * 0.35;
      bulb.scale.setScalar(s);
    });
    this.treeOrnaments.forEach((orn, idx) => {
      const s = 0.85 + Math.sin(elapsed * 4.2 + idx * 0.85) * 0.25;
      orn.scale.setScalar(s);
    });
    this.treeStars.forEach((st, idx) => {
      st.rotation.y = elapsed * 1.8 + idx;
      const pulse = 0.92 + Math.sin(elapsed * 5 + idx) * 0.16;
      st.scale.setScalar(pulse);
    });
    if (this.porchLight) {
      this.porchLight.intensity = 2.6 + Math.sin(elapsed * 3.8) * 0.35;
    }
    if (this.houseGoldenRing && this.houseGoldenRing.visible) {
      this.houseGoldenRing.rotation.z = elapsed * 0.8;
    }
    if (this.blueZoneRing && this.blueZoneRing.visible) {
      this.blueZoneRing.rotation.z = elapsed * 0.9;
      const pulse = 1 + Math.sin(elapsed * 4.5) * 0.06;
      this.blueZoneRing.scale.set(pulse, pulse, 1);
    }
    if (this.questFloatingSprite && this.questFloatingSprite.visible) {
      this.questFloatingSprite.position.y = this.houseWallHeight + 4.4 + Math.sin(elapsed * 2.5) * 0.25;
    }

    if (this.giantGiftGroup.visible) {
      if (this.giantGiftFalling) {
        this.giantGiftGroup.position.y -= 16.5 * dt;
        this.giantGiftGroup.rotation.y += 5.5 * dt;
        if (this.giantGiftGroup.position.y <= this.giantGiftTargetY) {
          this.giantGiftGroup.position.y = this.giantGiftTargetY;
          this.giantGiftFalling = false;
          this.giantGiftLanded = true;
          this.spawnSparkleEffect(this.giantGiftGroup.position);
          if (onGiantGiftLanded) onGiantGiftLanded();
        }
      } else {
        this.giantGiftGroup.rotation.y = Math.sin(elapsed * 1.4) * 0.22;
      }
    }

    this.giftItems.forEach((item, idx) => {
      if (item.mesh.visible) {
        item.mesh.position.y = item.baseY + Math.sin(elapsed * 3.2 + idx) * 0.18;
        item.mesh.rotation.y += 0.025;
      }
    });
  }

  update(
    dt,
    elapsed,
    playerPos,
    playerMoveSpeed,
    onTouchDragon,
    onHitFireball,
    onFreezeDragon,
    onTornadoDamage,
    onGiantGiftLanded
  ) {
    this.updateEnvironment(elapsed, dt, onGiantGiftLanded);

    for (let i = this.sparkles.length - 1; i >= 0; i--) {
      const sp = this.sparkles[i];
      sp.life -= dt;
      sp.mesh.position.addScaledVector(sp.vel, dt);
      sp.vel.y -= 9.8 * dt;
      sp.mesh.scale.setScalar(Math.max(0.01, sp.life / 0.78));
      if (sp.life <= 0) {
        this.scene.remove(sp.mesh);
        this.sparkles.splice(i, 1);
      }
    }

    for (let i = this.playerSnowballs.length - 1; i >= 0; i--) {
      const sb = this.playerSnowballs[i];
      sb.life -= dt;
      sb.mesh.position.addScaledVector(sb.vel, dt);

      let hit = false;
      if (this.dragon.active) {
        const dDragon = sb.mesh.position.distanceTo(this.dragon.getHitCenterPosition());
        if (dDragon < 3.6) {
          this.dragon.freeze(3.0);
          this.spawnSparkleEffect(this.dragon.getHitCenterPosition());
          if (onFreezeDragon) onFreezeDragon();
          hit = true;
        }
      }

      if (hit || sb.life <= 0) {
        this.scene.remove(sb.mesh);
        this.playerSnowballs.splice(i, 1);
      }
    }

    for (let i = this.dragonFireballs.length - 1; i >= 0; i--) {
      const fb = this.dragonFireballs[i];
      fb.life -= dt;
      fb.group.position.addScaledVector(fb.vel, dt);

      if (fb.spinRing) {
        fb.spinRing.rotation.z += dt * 14;
        fb.spinRing.rotation.x += dt * 7;
      }
      if (fb.outerFire) {
        const pulse = 0.92 + Math.sin(elapsed * 22 + i) * 0.14;
        fb.outerFire.scale.setScalar(pulse);
      }
      if (fb.laneIndicator) {
        fb.laneIndicator.position.x = fb.group.position.x;
        fb.laneIndicator.position.z = fb.group.position.z;
      }
      if (fb.groundDangerRing) {
        const ringPulse = 1 + Math.sin(elapsed * 18 + i) * 0.18;
        fb.groundDangerRing.scale.set(ringPulse, ringPulse, 1);
      }

      const dPlayer = Math.hypot(fb.group.position.x - playerPos.x, fb.group.position.z - playerPos.z);
      if (dPlayer < 1.55 && Math.abs(fb.group.position.y - (playerPos.y + 1.0)) < 1.75) {
        this.spawnFireballExplosion(fb.group.position);
        this.scene.remove(fb.group);
        if (fb.laneIndicator) this.scene.remove(fb.laneIndicator);
        this.dragonFireballs.splice(i, 1);
        if (onHitFireball) onHitFireball();
        continue;
      }

      if (fb.life <= 0 || fb.group.position.y <= 0.15) {
        this.spawnFireballExplosion(fb.group.position);
        this.scene.remove(fb.group);
        if (fb.laneIndicator) this.scene.remove(fb.laneIndicator);
        this.dragonFireballs.splice(i, 1);
      }
    }

    this.dragon.update(
      dt,
      elapsed,
      playerPos,
      playerMoveSpeed,
      this.obstacles,
      onTouchDragon,
      (delta) => {
        if (!playerPos) return;
        this.fireballTimer -= delta;
        if (this.fireballTimer <= 0) {
          this.fireballTimer = 2.0;
          this.spawnDragonFireball(playerPos);
        }
      },
      onTornadoDamage
    );
  }
}
import * as THREE from 'three';

function createEasternDragonScaleTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#3b0404';
  ctx.fillRect(0, 0, 512, 512);

  const rows = 22;
  const cols = 16;
  const w = 512 / cols;
  const h = 512 / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const ox = (r % 2) * (w * 0.5);
      const cx = c * w + ox;
      const cy = r * h;

      const grad = ctx.createLinearGradient(cx, cy - h * 0.55, cx, cy + h * 0.65);
      grad.addColorStop(0, '#ffe066');
      grad.addColorStop(0.25, '#ff6b00');
      grad.addColorStop(0.72, '#a4131e');
      grad.addColorStop(1, '#2b0202');

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(cx - w * 0.54, cy - h * 0.22);
      ctx.lineTo(cx, cy - h * 0.7);
      ctx.lineTo(cx + w * 0.54, cy - h * 0.22);
      ctx.lineTo(cx + w * 0.34, cy + h * 0.56);
      ctx.lineTo(cx, cy + h * 0.78);
      ctx.lineTo(cx - w * 0.34, cy + h * 0.56);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = 'rgba(255, 232, 145, 0.55)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 3);
  return tex;
}

function createBellyPlateTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#e09f3e';
  ctx.fillRect(0, 0, 256, 512);

  for (let y = 0; y < 512; y += 32) {
    ctx.fillStyle = '#541206';
    ctx.fillRect(0, y, 256, 6);

    ctx.fillStyle = '#ffe599';
    ctx.beginPath();
    ctx.moveTo(12, y + 8);
    ctx.lineTo(128, y + 17);
    ctx.lineTo(244, y + 8);
    ctx.lineTo(234, y + 27);
    ctx.lineTo(128, y + 31);
    ctx.lineTo(22, y + 27);
    ctx.closePath();
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 5);
  return tex;
}

export class FireDragonEntity {
  constructor(scene, spawnPos = new THREE.Vector3(24, 0, 22)) {
    this.scene = scene;
    this.spawnPos = spawnPos.clone();

    this.active = false;
    this.waitingToSpawn = false;
    this.spawnDelayTimer = 0;

    this.frozenTimer = 0;

    // Chiêu lốc xoáy lửa sau mỗi 7 giây
    this.slamInterval = 7.0;
    this.slamCycleTimer = 0;
    this.slamState = 'none'; // 'none' | 'airborne' | 'telegraph' | 'tornado'
    this.slamStateTimer = 0;
    this.tornadoRadius = 5.4;
    this.tornadoDamage = 50;
    this.tornadoHitCooldown = 0;
    this.slamTarget = new THREE.Vector3();

    this.group = new THREE.Group();
    this.group.position.copy(this.spawnPos);
    this.group.visible = false;

    this.bodySegments = [];
    this.maneTufts = [];
    this.whiskers = [];
    this.tailPlumes = [];
    this.emberParticles = [];
    this.spineFinMeshes = [];
    this.dragonLegs = [];
    this.tornadoRings = [];
    this.baseFlameSpikes = [];

    this.buildEasternDragon();
    this.buildIceCrystalCage();
    this.buildFireTornadoSkill();
    this.scene.add(this.group);
  }

  buildEasternDragon() {
    const scaleTex = createEasternDragonScaleTexture();
    const bellyTex = createBellyPlateTexture();

    this.crimsonScaleMat = new THREE.MeshStandardMaterial({
      map: scaleTex,
      bumpMap: scaleTex,
      bumpScale: 0.16,
      color: 0xffffff,
      emissive: 0xb91c1c,
      emissiveIntensity: 0.48,
      roughness: 0.25,
      metalness: 0.48
    });

    this.armorEdgeMat = new THREE.MeshStandardMaterial({
      color: 0xe08713,
      emissive: 0x9a3412,
      emissiveIntensity: 0.45,
      roughness: 0.22,
      metalness: 0.82
    });

    this.bellyMat = new THREE.MeshStandardMaterial({
      map: bellyTex,
      bumpMap: bellyTex,
      bumpScale: 0.07,
      roughness: 0.34,
      metalness: 0.36
    });

    const goldHornMat = new THREE.MeshStandardMaterial({
      color: 0xffc400,
      emissive: 0xd97706,
      emissiveIntensity: 0.52,
      roughness: 0.18,
      metalness: 0.85
    });

    const maneGoldRedMat = new THREE.MeshStandardMaterial({
      color: 0xffb703,
      emissive: 0xff4d00,
      emissiveIntensity: 0.68,
      roughness: 0.32
    });

    const flameFinMat = new THREE.MeshBasicMaterial({
      color: 0xff7b00,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide
    });

    const clawBoneMat = new THREE.MeshStandardMaterial({
      color: 0xfffbeb,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.36,
      roughness: 0.14,
      metalness: 0.65
    });

    this.headGroup = new THREE.Group();
    this.headGroup.position.set(0, 5.05, 3.55);

    const skull = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.96, 1.54), this.crimsonScaleMat);
    skull.castShadow = true;
    this.headGroup.add(skull);

    [-0.6, 0.6].forEach(cx => {
      const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.66, 1.2), this.crimsonScaleMat);
      cheek.position.set(cx, -0.06, 0.46);
      this.headGroup.add(cheek);

      const cheekSpike = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.72, 5), goldHornMat);
      cheekSpike.position.set(cx * 1.18, -0.22, 0.25);
      cheekSpike.rotation.set(-0.4, 0, cx > 0 ? -1.15 : 1.15);
      this.headGroup.add(cheekSpike);

      const ridge = new THREE.Mesh(new THREE.ConeGeometry(0.11, 1.2, 6), goldHornMat);
      ridge.position.set(cx * 0.85, 0.28, 1.18);
      ridge.rotation.x = Math.PI / 2.25;
      this.headGroup.add(ridge);
    });

    const upperSnout = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.6, 1.44), this.crimsonScaleMat);
    upperSnout.position.set(0, -0.05, 1.18);
    upperSnout.castShadow = true;
    this.headGroup.add(upperSnout);

    const noseBridge = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.48, 0.76), this.crimsonScaleMat);
    noseBridge.position.set(0, 0.14, 1.76);
    this.headGroup.add(noseBridge);

    const nostrilMat = new THREE.MeshBasicMaterial({ color: 0x240404 });
    [-0.21, 0.21].forEach(nx => {
      const nostril = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.12, 0.15), nostrilMat);
      nostril.position.set(nx, 0.15, 2.1);
      this.headGroup.add(nostril);
    });

    const lowerJaw = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.35, 1.35), this.crimsonScaleMat);
    lowerJaw.position.set(0, -0.49, 1.04);
    lowerJaw.rotation.x = 0.34;
    this.headGroup.add(lowerJaw);

    [-0.28, 0, 0.28].forEach(fx => {
      const fang = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.46, 5), clawBoneMat);
      fang.rotation.x = Math.PI;
      fang.position.set(fx, -0.24, 1.68);
      this.headGroup.add(fang);
    });

    const tongue = new THREE.Mesh(
      new THREE.ConeGeometry(0.22, 1.0, 7),
      new THREE.MeshStandardMaterial({
        color: 0xe11d48,
        emissive: 0x9f1239,
        emissiveIntensity: 0.38,
        roughness: 0.3
      })
    );
    tongue.rotation.x = Math.PI / 1.7;
    tongue.position.set(0, -0.32, 1.24);
    this.headGroup.add(tongue);

    for (let b = -2; b <= 2; b++) {
      const beard = new THREE.Mesh(new THREE.ConeGeometry(0.095, 1.22, 6), maneGoldRedMat);
      beard.position.set(b * 0.15, -0.92, 1.22);
      beard.rotation.x = Math.PI + 0.16;
      this.headGroup.add(beard);
    }

    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xfff252 });
    [-0.53, 0.53].forEach(ex => {
      const eye = new THREE.Mesh(new THREE.OctahedronGeometry(0.155, 1), eyeMat);
      eye.position.set(ex, 0.16, 0.72);
      this.headGroup.add(eye);

      const brow = new THREE.Mesh(new THREE.ConeGeometry(0.115, 1.12, 6), maneGoldRedMat);
      brow.position.set(ex * 1.04, 0.49, 0.36);
      brow.rotation.set(-0.98, 0, ex > 0 ? -0.4 : 0.4);
      this.headGroup.add(brow);
    });

    [-1, 1].forEach(side => {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.5, -0.08, 1.58),
        new THREE.Vector3(side * 1.36, 0.26, 1.94),
        new THREE.Vector3(side * 1.72, -0.46, 1.44),
        new THREE.Vector3(side * 1.1, -0.98, 0.88)
      ]);
      const whiskerGeo = new THREE.TubeGeometry(curve, 24, 0.04, 7, false);
      const whiskerMesh = new THREE.Mesh(whiskerGeo, goldHornMat);
      this.headGroup.add(whiskerMesh);
      this.whiskers.push(whiskerMesh);
    });

    [-1, 1].forEach(side => {
      const antlerGroup = new THREE.Group();
      antlerGroup.position.set(side * 0.36, 0.48, -0.32);
      antlerGroup.rotation.set(-0.66, 0, side * -0.26);

      const mainBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.14, 2.75, 7), goldHornMat);
      mainBeam.position.y = 1.35;
      antlerGroup.add(mainBeam);

      const tine1 = new THREE.Mesh(new THREE.ConeGeometry(0.07, 1.15, 6), goldHornMat);
      tine1.position.set(side * 0.3, 1.22, 0.25);
      tine1.rotation.set(0.45, 0, side * -0.54);
      antlerGroup.add(tine1);

      const tine2 = new THREE.Mesh(new THREE.ConeGeometry(0.06, 1.05, 6), goldHornMat);
      tine2.position.set(side * -0.22, 1.88, -0.16);
      tine2.rotation.set(-0.35, 0, side * 0.46);
      antlerGroup.add(tine2);

      const tine3 = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.85, 6), goldHornMat);
      tine3.position.set(side * 0.24, 2.32, 0.16);
      tine3.rotation.set(0.55, 0, side * -0.6);
      antlerGroup.add(tine3);

      this.headGroup.add(antlerGroup);
    });

    for (let m = 0; m < 18; m++) {
      const ang = (m / 18) * Math.PI * 2;
      const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.16, 1.54, 6), maneGoldRedMat);
      tuft.position.set(Math.cos(ang) * 0.68, Math.sin(ang) * 0.6, -0.58);
      tuft.rotation.set(-1.2, 0, Math.cos(ang) * 0.46);
      this.headGroup.add(tuft);
      this.maneTufts.push(tuft);
    }

    this.pearlGroup = new THREE.Group();
    this.pearlGroup.position.set(0, 0.12, 2.9);

    this.firePearl = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.39, 1),
      new THREE.MeshBasicMaterial({ color: 0xfff6b3 })
    );
    const pearlHalo = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.64, 1),
      new THREE.MeshBasicMaterial({
        color: 0xff7b00,
        transparent: true,
        opacity: 0.36
      })
    );
    this.pearlGroup.add(this.firePearl, pearlHalo);
    this.headGroup.add(this.pearlGroup);

    this.group.add(this.headGroup);

    const segmentCount = 22;
    for (let i = 0; i < segmentCount; i++) {
      const t = i / (segmentCount - 1);
      const radius = THREE.MathUtils.lerp(0.88, 0.16, Math.pow(t, 1.12));
      const segLen = THREE.MathUtils.lerp(0.9, 0.58, t);

      const segGroup = new THREE.Group();
      const baseZ = 2.75 - i * 0.58;
      const baseY = 4.45 - Math.sin(t * Math.PI * 1.55) * 1.75 - t * 1.18;
      const baseX = Math.sin(t * Math.PI * 2.3) * 0.98;
      segGroup.position.set(baseX, baseY, baseZ);
      segGroup.userData = { baseX, baseY, baseZ, idx: i };

      const torsoArmor = new THREE.Mesh(
        new THREE.CylinderGeometry(radius * 0.92, radius * 1.08, segLen, 7),
        this.crimsonScaleMat
      );
      torsoArmor.rotation.x = Math.PI / 2;
      torsoArmor.castShadow = true;
      segGroup.add(torsoArmor);

      const scaleRim = new THREE.Mesh(
        new THREE.TorusGeometry(radius * 0.98, radius * 0.12, 4, 7),
        this.armorEdgeMat
      );
      scaleRim.position.z = segLen * 0.25;
      segGroup.add(scaleRim);

      if (i < segmentCount - 1) {
        [-1, 1].forEach(side => {
          const sideSpike = new THREE.Mesh(
            new THREE.ConeGeometry(radius * 0.19, radius * 0.92, 5),
            goldHornMat
          );
          sideSpike.position.set(side * radius * 1.06, 0.05, -0.05);
          sideSpike.rotation.set(0.2, 0, side * -1.18);
          segGroup.add(sideSpike);
        });
      }

      const bellyPlate = new THREE.Mesh(
        new THREE.BoxGeometry(radius * 1.24, radius * 0.36, segLen * 0.95),
        this.bellyMat
      );
      bellyPlate.position.set(0, -radius * 0.82, 0);
      segGroup.add(bellyPlate);

      if (i < segmentCount - 2) {
        const dorsalHair = new THREE.Mesh(
          new THREE.ConeGeometry(radius * 0.28, radius * 1.9, 5),
          maneGoldRedMat
        );
        dorsalHair.position.set(0, radius * 0.98, -0.14);
        dorsalHair.rotation.x = -0.92;
        segGroup.add(dorsalHair);

        const finGlow = new THREE.Mesh(
          new THREE.ConeGeometry(radius * 0.4, radius * 2.2, 5),
          flameFinMat
        );
        finGlow.position.set(0, radius * 1.14, -0.2);
        finGlow.rotation.x = -1.02;
        segGroup.add(finGlow);
        this.spineFinMeshes.push(finGlow);
      }

      this.group.add(segGroup);
      this.bodySegments.push(segGroup);
    }

    const createDragonLeg = (side, isFront) => {
      const leg = new THREE.Group();

      const upper = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.37, 1.08, 6),
        this.crimsonScaleMat
      );
      upper.position.set(side * 0.42, -0.5, isFront ? 0.18 : -0.14);
      upper.rotation.set(isFront ? -0.45 : 0.38, 0, side * -0.42);
      upper.castShadow = true;
      leg.add(upper);

      const shoulderSpike = new THREE.Mesh(
        new THREE.ConeGeometry(0.15, 0.78, 5),
        goldHornMat
      );
      shoulderSpike.position.set(side * 0.48, -0.22, isFront ? 0.24 : -0.12);
      shoulderSpike.rotation.set(0.35, 0, side * -0.68);
      leg.add(shoulderSpike);

      const legFin = new THREE.Mesh(new THREE.ConeGeometry(0.23, 1.16, 5), flameFinMat);
      legFin.position.set(side * 0.54, -0.78, isFront ? -0.24 : -0.5);
      legFin.rotation.set(isFront ? -0.85 : -1.15, 0, side * -0.35);
      leg.add(legFin);

      const forearm = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.26, 0.94, 6),
        this.crimsonScaleMat
      );
      forearm.position.set(side * 0.68, -1.16, isFront ? 0.6 : 0.22);
      forearm.rotation.set(isFront ? 0.58 : 0.25, 0, side * -0.18);
      forearm.castShadow = true;
      leg.add(forearm);

      const palm = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.24, 0.58), this.armorEdgeMat);
      palm.position.set(side * 0.72, -1.52, isFront ? 0.8 : 0.42);
      palm.rotation.y = side * -0.2;
      leg.add(palm);

      for (let c = 0; c < 4; c++) {
        const offset = (c - 1.5) * 0.165;
        const clawGroup = new THREE.Group();
        clawGroup.position.set(
          side * 0.72 + offset,
          -1.56,
          (isFront ? 1.06 : 0.68) + Math.abs(c - 1.5) * -0.05
        );
        clawGroup.rotation.set(1.2, (c - 1.5) * 0.14, side * -0.12);

        const clawBlade = new THREE.Mesh(
          new THREE.ConeGeometry(0.08, 0.86, 5),
          clawBoneMat
        );
        clawBlade.position.y = -0.38;
        clawGroup.add(clawBlade);

        leg.add(clawGroup);
      }

      this.dragonLegs.push({ leg, side, isFront });
      return leg;
    };

    if (this.bodySegments[3]) {
      const fl = createDragonLeg(-1, true);
      fl.position.set(-0.58, -0.1, 0);
      const fr = createDragonLeg(1, true);
      fr.position.set(0.58, -0.1, 0);
      this.bodySegments[3].add(fl, fr);
    }
    if (this.bodySegments[13]) {
      const hl = createDragonLeg(-1, false);
      hl.position.set(-0.48, -0.1, 0);
      const hr = createDragonLeg(1, false);
      hr.position.set(0.48, -0.1, 0);
      this.bodySegments[13].add(hl, hr);
    }

    const tailAnchor = this.bodySegments[this.bodySegments.length - 1];
    if (tailAnchor) {
      const plumeConfigs = [
        { rx: -0.72, ry: 0, rz: 0, len: 2.75, rad: 0.25 },
        { rx: -0.55, ry: 0.4, rz: 0.3, len: 2.4, rad: 0.19 },
        { rx: -0.55, ry: -0.4, rz: -0.3, len: 2.4, rad: 0.19 },
        { rx: -0.88, ry: 0.22, rz: -0.18, len: 2.2, rad: 0.16 },
        { rx: -0.88, ry: -0.22, rz: 0.18, len: 2.2, rad: 0.16 }
      ];
      plumeConfigs.forEach(pc => {
        const plume = new THREE.Mesh(new THREE.ConeGeometry(pc.rad, pc.len, 6), maneGoldRedMat);
        plume.position.set(0, 0.12, -1.05);
        plume.rotation.set(pc.rx, pc.ry, pc.rz);
        tailAnchor.add(plume);
        this.tailPlumes.push(plume);
      });
    }

    this.groundAuraRing = new THREE.Mesh(
      new THREE.RingGeometry(2.3, 3.15, 42),
      new THREE.MeshBasicMaterial({
        color: 0xff7b00,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.45
      })
    );
    this.groundAuraRing.rotation.x = -Math.PI / 2;
    this.groundAuraRing.position.set(0, 0.08, -1.5);
    this.group.add(this.groundAuraRing);

    this.dragonLight = new THREE.PointLight(0xff6b00, 4.6, 26);
    this.dragonLight.position.set(0, 4.6, 2.5);
    this.group.add(this.dragonLight);
  }

  buildIceCrystalCage() {
    this.iceCageGroup = new THREE.Group();
    this.iceCageGroup.visible = false;

    const iceMat = new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      emissive: 0x0284c7,
      emissiveIntensity: 0.68,
      transparent: true,
      opacity: 0.6,
      roughness: 0.12,
      metalness: 0.22
    });

    const coreBlock = new THREE.Mesh(new THREE.DodecahedronGeometry(3.4, 0), iceMat);
    coreBlock.position.set(0, 3.3, -1.2);
    coreBlock.scale.set(1.0, 1.2, 2.6);
    this.iceCageGroup.add(coreBlock);

    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2;
      const shard = new THREE.Mesh(new THREE.ConeGeometry(0.48, 2.4, 5), iceMat);
      shard.position.set(
        Math.cos(ang) * 2.2,
        1.15 + (i % 3) * 0.42,
        -1.2 + Math.sin(ang) * 4.5
      );
      shard.rotation.set((Math.random() - 0.5) * 0.6, 0, Math.cos(ang) * -0.45);
      this.iceCageGroup.add(shard);
    }

    this.group.add(this.iceCageGroup);
  }

  buildFireTornadoSkill() {
    this.slamZoneGroup = new THREE.Group();
    this.slamZoneGroup.visible = false;

    const fillDisc = new THREE.Mesh(
      new THREE.CircleGeometry(this.tornadoRadius, 48),
      new THREE.MeshBasicMaterial({
        color: 0xff2a00,
        transparent: true,
        opacity: 0.28,
        side: THREE.DoubleSide
      })
    );
    fillDisc.rotation.x = -Math.PI / 2;
    fillDisc.position.y = 0.06;
    this.slamZoneGroup.add(fillDisc);

    const outerRing = new THREE.Mesh(
      new THREE.RingGeometry(this.tornadoRadius - 0.28, this.tornadoRadius, 48),
      new THREE.MeshBasicMaterial({
        color: 0xffd166,
        transparent: true,
        opacity: 0.96,
        side: THREE.DoubleSide
      })
    );
    outerRing.rotation.x = -Math.PI / 2;
    outerRing.position.y = 0.09;
    this.slamZoneGroup.add(outerRing);

    this.innerBlastRing = new THREE.Mesh(
      new THREE.RingGeometry(0.4, 1.15, 40),
      new THREE.MeshBasicMaterial({
        color: 0xff5400,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide
      })
    );
    this.innerBlastRing.rotation.x = -Math.PI / 2;
    this.innerBlastRing.position.y = 0.11;
    this.slamZoneGroup.add(this.innerBlastRing);

    this.warningPulseRing = new THREE.Mesh(
      new THREE.RingGeometry(0.65, 1.15, 40),
      new THREE.MeshBasicMaterial({
        color: 0xfff066,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide
      })
    );
    this.warningPulseRing.rotation.x = -Math.PI / 2;
    this.warningPulseRing.position.y = 0.13;
    this.slamZoneGroup.add(this.warningPulseRing);

    this.tornadoGroup = new THREE.Group();
    this.tornadoGroup.visible = false;

    // Cột lốc xoáy lửa đa tầng xoắn ốc mạnh mẽ
    const layers = 11;
    for (let l = 0; l < layers; l++) {
      const k = l / (layers - 1);
      const rBot = THREE.MathUtils.lerp(this.tornadoRadius * 0.98, 1.15, k);
      const rTop = rBot * 1.22;

      const ringGeo = new THREE.TorusGeometry(rBot, 0.32 + (1 - k) * 0.14, 8, 32);
      const ringMat = new THREE.MeshBasicMaterial({
        color: l % 3 === 0 ? 0xffe066 : l % 2 === 0 ? 0xff5400 : 0xdc2626,
        transparent: true,
        opacity: 0.86 - k * 0.25
      });
      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.rotation.x = Math.PI / 2 + (l % 2 === 0 ? 0.16 : -0.16);
      ringMesh.position.y = 0.5 + l * 1.05;
      ringMesh.scale.set(1, rTop / rBot, 1);
      this.tornadoGroup.add(ringMesh);
      this.tornadoRings.push({
        mesh: ringMesh,
        speed: (l % 2 === 0 ? 1 : -1) * (9.5 + l * 1.6),
        baseY: ringMesh.position.y
      });
    }

    // Vành ngọn lửa bùng quanh chân lốc xoáy
    const spikeCount = 16;
    for (let s = 0; s < spikeCount; s++) {
      const ang = (s / spikeCount) * Math.PI * 2;
      const dist = this.tornadoRadius * 0.78;
      const flameSpike = new THREE.Mesh(
        new THREE.ConeGeometry(0.45, 2.3, 6),
        new THREE.MeshBasicMaterial({
          color: s % 2 === 0 ? 0xff6b00 : 0xffbe0b,
          transparent: true,
          opacity: 0.85
        })
      );
      flameSpike.position.set(Math.cos(ang) * dist, 1.1, Math.sin(ang) * dist);
      flameSpike.rotation.set((Math.random() - 0.5) * 0.35, 0, Math.cos(ang) * -0.35);
      this.tornadoGroup.add(flameSpike);
      this.baseFlameSpikes.push({ mesh: flameSpike, phase: s * 0.7 });
    }

    const outerVortex = new THREE.Mesh(
      new THREE.ConeGeometry(this.tornadoRadius * 0.86, 11.2, 28, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xff5400,
        transparent: true,
        opacity: 0.26,
        side: THREE.DoubleSide
      })
    );
    outerVortex.rotation.x = Math.PI;
    outerVortex.position.y = 5.6;
    this.tornadoGroup.add(outerVortex);

    const innerCore = new THREE.Mesh(
      new THREE.ConeGeometry(this.tornadoRadius * 0.44, 10.5, 24, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xffd166,
        transparent: true,
        opacity: 0.34,
        side: THREE.DoubleSide
      })
    );
    innerCore.rotation.x = Math.PI;
    innerCore.position.y = 5.25;
    this.tornadoGroup.add(innerCore);

    this.tornadoLight = new THREE.PointLight(0xff5500, 6.5, 22);
    this.tornadoLight.position.set(0, 3.5, 0);
    this.tornadoGroup.add(this.tornadoLight);

    this.slamZoneGroup.add(this.tornadoGroup);
    this.scene.add(this.slamZoneGroup);
  }

  resetSlamSkill() {
    this.slamCycleTimer = 0;
    this.slamState = 'none';
    this.slamStateTimer = 0;
    this.tornadoHitCooldown = 0;
    if (this.slamZoneGroup) this.slamZoneGroup.visible = false;
    if (this.tornadoGroup) this.tornadoGroup.visible = false;
  }

  freeze(durationSeconds = 3.0) {
    if (!this.active) return false;
    this.frozenTimer = durationSeconds;
    this.iceCageGroup.visible = true;
    this.crimsonScaleMat.emissive.setHex(0x0ea5e9);
    this.crimsonScaleMat.emissiveIntensity = 0.88;
    this.resetSlamSkill();
    return true;
  }

  isFrozen() {
    return this.frozenTimer > 0;
  }

  startSpawnDelay(delaySeconds = 5.0) {
    this.waitingToSpawn = true;
    this.spawnDelayTimer = delaySeconds;
    this.active = false;
    this.frozenTimer = 0;
    this.resetSlamSkill();
    this.iceCageGroup.visible = false;
    this.group.visible = false;
  }

  hideAndReset() {
    this.active = false;
    this.waitingToSpawn = false;
    this.spawnDelayTimer = 0;
    this.frozenTimer = 0;
    this.resetSlamSkill();
    this.iceCageGroup.visible = false;
    this.crimsonScaleMat.emissive.setHex(0xb91c1c);
    this.crimsonScaleMat.emissiveIntensity = 0.48;
    this.group.visible = false;
    this.group.position.copy(this.spawnPos);
    this.emberParticles.forEach(p => this.scene.remove(p.mesh));
    this.emberParticles = [];
  }

  getFireOriginPosition() {
    return this.group.position.clone().add(new THREE.Vector3(0, 4.8, 3.9));
  }

  getHitCenterPosition() {
    return this.group.position.clone().add(new THREE.Vector3(0, 3.6, 0));
  }

  spawnAuraEmber() {
    const p = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.17, 0),
      new THREE.MeshBasicMaterial({ color: Math.random() > 0.45 ? 0xfbbf24 : 0xef4444 })
    );
    p.position.set(
      this.group.position.x + (Math.random() - 0.5) * 3.6,
      this.group.position.y + 1.8 + Math.random() * 3.6,
      this.group.position.z + (Math.random() - 0.5) * 5.0
    );
    this.scene.add(p);
    this.emberParticles.push({
      mesh: p,
      vel: new THREE.Vector3((Math.random() - 0.5) * 1.9, 2.5 + Math.random() * 2.4, (Math.random() - 0.5) * 1.9),
      life: 0.68
    });
  }

  spawnTornadoSpark() {
    if (!this.slamZoneGroup.visible) return;
    const angle = Math.random() * Math.PI * 2;
    const rad = Math.random() * this.tornadoRadius * 0.95;
    const p = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.26, 0),
      new THREE.MeshBasicMaterial({ color: Math.random() > 0.3 ? 0xffe066 : 0xff3b00 })
    );
    p.position.set(
      this.slamTarget.x + Math.cos(angle) * rad,
      0.35 + Math.random() * 1.4,
      this.slamTarget.z + Math.sin(angle) * rad
    );
    this.scene.add(p);
    this.emberParticles.push({
      mesh: p,
      vel: new THREE.Vector3(
        -Math.sin(angle) * 6.5,
        8.2 + Math.random() * 5.2,
        Math.cos(angle) * 6.5
      ),
      life: 0.82
    });
  }

  update(dt, elapsed, playerPos, playerMoveSpeed, obstacles, onTouchPlayer, onShouldShootFireball, onTornadoDamage) {
    for (let i = this.emberParticles.length - 1; i >= 0; i--) {
      const ep = this.emberParticles[i];
      ep.life -= dt;
      ep.mesh.position.addScaledVector(ep.vel, dt);
      ep.mesh.scale.setScalar(Math.max(0.01, ep.life / 0.82));
      if (ep.life <= 0) {
        this.scene.remove(ep.mesh);
        this.emberParticles.splice(i, 1);
      }
    }

    if (this.waitingToSpawn) {
      this.spawnDelayTimer -= dt;
      if (this.spawnDelayTimer <= 0) {
        this.waitingToSpawn = false;
        this.active = true;
        this.group.visible = true;
        this.group.position.copy(this.spawnPos);
        this.resetSlamSkill();
      }
      return;
    }

    if (!this.active) return;

    if (this.frozenTimer > 0) {
      this.frozenTimer = Math.max(0, this.frozenTimer - dt);
      if (this.dragonLight) {
        this.dragonLight.color.setHex(0x38bdf8);
        this.dragonLight.intensity = 2.8;
      }
      if (this.frozenTimer <= 0) {
        this.iceCageGroup.visible = false;
        this.crimsonScaleMat.emissive.setHex(0xb91c1c);
        this.crimsonScaleMat.emissiveIntensity = 0.48;
        if (this.dragonLight) {
          this.dragonLight.color.setHex(0xff6b00);
        }
      }
      return;
    }

    if (this.tornadoHitCooldown > 0) {
      this.tornadoHitCooldown = Math.max(0, this.tornadoHitCooldown - dt);
    }

    if (this.slamState === 'none') {
      this.slamCycleTimer += dt;
      if (this.slamCycleTimer >= this.slamInterval) {
        this.slamCycleTimer = 0;
        this.slamState = 'airborne';
        this.slamStateTimer = 0;
      }
    } else if (this.slamState === 'airborne') {
      this.slamStateTimer += dt;
      const progress = Math.min(1, this.slamStateTimer / 1.0);
      this.group.position.y = Math.sin(elapsed * 3.4) * 0.4 + progress * 14.0;
      this.group.rotation.z += dt * 4.2;

      if (this.slamStateTimer >= 1.0) {
        this.slamState = 'telegraph';
        this.slamStateTimer = 0;
        this.group.rotation.z = 0;
        this.slamTarget.set(playerPos.x, 0, playerPos.z);
        this.slamZoneGroup.position.copy(this.slamTarget);
        this.slamZoneGroup.visible = true;
        this.tornadoGroup.visible = false;
        if (this.innerBlastRing) {
          this.innerBlastRing.scale.set(0.5, 0.5, 1);
        }
      }
    } else if (this.slamState === 'telegraph') {
      this.slamStateTimer += dt;
      const p = Math.min(1, this.slamStateTimer / 0.75);
      this.group.position.y = 14.0 * (1 - p * p);
      this.group.position.x = THREE.MathUtils.lerp(this.group.position.x, this.slamTarget.x, Math.min(1, dt * 7.5));
      this.group.position.z = THREE.MathUtils.lerp(this.group.position.z, this.slamTarget.z, Math.min(1, dt * 7.5));

      if (this.warningPulseRing) {
        const s = THREE.MathUtils.lerp(0.5, this.tornadoRadius * 0.96, p);
        this.warningPulseRing.scale.set(s, s, 1);
      }

      if (this.slamStateTimer >= 0.75) {
        this.slamState = 'tornado';
        this.slamStateTimer = 0;
        this.group.position.set(this.slamTarget.x, 0, this.slamTarget.z);
        this.tornadoGroup.visible = true;
        this.tornadoHitCooldown = 0;

        // Bùng nổ tia lửa khi đáp đất
        for (let k = 0; k < 18; k++) {
          this.spawnTornadoSpark();
        }
      }
    } else if (this.slamState === 'tornado') {
      this.slamStateTimer += dt;
      const blastProgress = Math.min(1, this.slamStateTimer / 0.45);
      if (this.innerBlastRing) {
        const bScale = THREE.MathUtils.lerp(0.6, this.tornadoRadius * 0.92, blastProgress);
        this.innerBlastRing.scale.set(bScale, bScale, 1);
        this.innerBlastRing.material.opacity = Math.max(0.15, 0.95 - blastProgress * 0.7);
      }

      this.tornadoRings.forEach(tr => {
        tr.mesh.rotation.z += tr.speed * dt;
        tr.mesh.position.y = tr.baseY + Math.sin(elapsed * 11 + tr.baseY) * 0.18;
      });

      this.baseFlameSpikes.forEach(sp => {
        sp.mesh.rotation.y += dt * 5.5;
        const sc = 0.75 + Math.sin(elapsed * 16 + sp.phase) * 0.35;
        sp.mesh.scale.set(1, sc, 1);
      });

      if (this.tornadoLight) {
        this.tornadoLight.intensity = 5.8 + Math.sin(elapsed * 20) * 1.4;
      }

      if (Math.random() < dt * 45) {
        this.spawnTornadoSpark();
      }

      const distToTornado = Math.hypot(
        playerPos.x - this.slamTarget.x,
        playerPos.z - this.slamTarget.z
      );
      if (distToTornado <= this.tornadoRadius && this.tornadoHitCooldown <= 0) {
        this.tornadoHitCooldown = 0.85;
        if (onTornadoDamage) {
          onTornadoDamage(this.tornadoDamage);
        }
      }

      if (this.slamStateTimer >= 2.6) {
        this.resetSlamSkill();
      }
    }

    const toPlayer = new THREE.Vector3(
      playerPos.x - this.group.position.x,
      0,
      playerPos.z - this.group.position.z
    );
    const dist = toPlayer.length();

    if (this.slamState === 'none' && dist > 0.1) {
      const desiredDir = toPlayer.clone().normalize();
      const avoidance = new THREE.Vector3();

      if (obstacles && obstacles.length > 0) {
        for (const obs of obstacles) {
          const away = new THREE.Vector3(
            this.group.position.x - obs.x,
            0,
            this.group.position.z - obs.z
          );
          const dObs = away.length();
          const safeDist = obs.radius + 2.6;
          if (dObs < safeDist && dObs > 0.001) {
            away.normalize();
            const strength = ((safeDist - dObs) / safeDist) * 2.4;
            avoidance.addScaledVector(away, strength);
          }
        }
      }

      const moveDir = desiredDir.add(avoidance);
      if (moveDir.lengthSq() > 0.001) {
        moveDir.normalize();
      } else {
        moveDir.copy(toPlayer).normalize();
      }

      const speed = playerMoveSpeed * 0.5;
      this.group.position.addScaledVector(moveDir, speed * dt);

      if (obstacles && obstacles.length > 0) {
        for (const obs of obstacles) {
          const dx = this.group.position.x - obs.x;
          const dz = this.group.position.z - obs.z;
          const dObs = Math.hypot(dx, dz);
          const minAllowed = obs.radius + 1.55;
          if (dObs < minAllowed && dObs > 0.001) {
            this.group.position.x = obs.x + (dx / dObs) * minAllowed;
            this.group.position.z = obs.z + (dz / dObs) * minAllowed;
          }
        }
      }

      this.group.lookAt(
        this.group.position.x + moveDir.x,
        this.group.position.y,
        this.group.position.z + moveDir.z
      );
    }

    if (this.slamState === 'none') {
      this.group.position.y = Math.sin(elapsed * 3.4) * 0.4;
    }

    this.headGroup.position.y = 5.05 + Math.sin(elapsed * 4.4) * 0.18;
    this.headGroup.rotation.z = Math.sin(elapsed * 3.2) * 0.1;

    if (this.pearlGroup) {
      this.pearlGroup.position.y = 0.14 + Math.sin(elapsed * 6.5) * 0.15;
      this.pearlGroup.rotation.z = elapsed * 2.4;
      this.firePearl.scale.setScalar(0.92 + Math.sin(elapsed * 11) * 0.16);
    }

    if (this.groundAuraRing) {
      this.groundAuraRing.rotation.z = elapsed * 1.4;
      const pulse = 1 + Math.sin(elapsed * 4.5) * 0.08;
      this.groundAuraRing.scale.set(pulse, pulse, 1);
    }

    this.bodySegments.forEach((seg, idx) => {
      const { baseX, baseY } = seg.userData;
      seg.position.x = baseX + Math.sin(elapsed * 5.5 - idx * 0.42) * 0.45;
      seg.position.y = baseY + Math.cos(elapsed * 4.6 - idx * 0.38) * 0.26;
    });

    this.dragonLegs.forEach(item => {
      const phase = elapsed * 5.8 + (item.isFront ? 0 : Math.PI * 0.7) + (item.side > 0 ? Math.PI : 0);
      item.leg.rotation.x = Math.sin(phase) * 0.24;
      item.leg.rotation.z = Math.cos(phase * 0.8) * 0.12 * item.side;
    });

    this.spineFinMeshes.forEach((fin, idx) => {
      fin.scale.y = 0.85 + Math.sin(elapsed * 13 + idx * 0.7) * 0.28;
    });

    if (Math.random() < dt * 20) {
      this.spawnAuraEmber();
    }

    if (this.dragonLight) {
      this.dragonLight.intensity = 4.1 + Math.sin(elapsed * 15) * 0.75;
    }

    if (this.slamState === 'none' && dist < 2.45 && onTouchPlayer) {
      onTouchPlayer();
    }

    if (this.slamState === 'none' && onShouldShootFireball) {
      onShouldShootFireball(dt);
    }
  }
}
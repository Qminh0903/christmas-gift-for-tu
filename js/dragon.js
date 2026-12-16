import * as THREE from 'three';

function createEasternDragonScaleTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#991b1b';
  ctx.fillRect(0, 0, 256, 256);

  const rows = 14;
  const cols = 14;
  const w = 256 / cols;
  const h = 256 / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const ox = (r % 2) * (w * 0.5);
      const cx = c * w + ox;
      const cy = r * h;

      const grad = ctx.createRadialGradient(cx, cy - 2, 1, cx, cy, w * 0.65);
      grad.addColorStop(0, '#ff8533');
      grad.addColorStop(0.55, '#dc2626');
      grad.addColorStop(0.85, '#7f1d1d');
      grad.addColorStop(1, '#fbbf24');

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, w * 0.54, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  return tex;
}

function createBellyPlateTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#f3d59b';
  ctx.fillRect(0, 0, 128, 256);

  for (let y = 0; y < 256; y += 16) {
    ctx.fillStyle = '#d4a359';
    ctx.fillRect(0, y, 128, 4);
    ctx.fillStyle = '#fff3d1';
    ctx.fillRect(8, y + 5, 112, 8);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 3);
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

    this.group = new THREE.Group();
    this.group.position.copy(this.spawnPos);
    this.group.visible = false;

    this.bodySegments = [];
    this.maneTufts = [];
    this.whiskers = [];
    this.tailPlumes = [];
    this.emberParticles = [];

    this.buildEasternDragon();
    this.buildIceCrystalCage();
    this.scene.add(this.group);
  }

  buildEasternDragon() {
    const scaleTex = createEasternDragonScaleTexture();
    const bellyTex = createBellyPlateTexture();

    this.crimsonScaleMat = new THREE.MeshStandardMaterial({
      map: scaleTex,
      bumpMap: scaleTex,
      bumpScale: 0.055,
      color: 0xffffff,
      emissive: 0x991b1b,
      emissiveIntensity: 0.35,
      roughness: 0.36,
      metalness: 0.25
    });

    this.bellyMat = new THREE.MeshStandardMaterial({
      map: bellyTex,
      bumpMap: bellyTex,
      bumpScale: 0.03,
      roughness: 0.48,
      metalness: 0.15
    });

    const goldHornMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xb45309,
      emissiveIntensity: 0.35,
      roughness: 0.28,
      metalness: 0.65
    });

    const maneGoldRedMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xd97706,
      emissiveIntensity: 0.45,
      roughness: 0.42
    });

    const clawBoneMat = new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      roughness: 0.3
    });

    // 1. Đầu Rồng Phương Đông (mõm rộng, râu rồng uốn lượn, sừng hươu phân nhánh, bờm vàng rực)
    this.headGroup = new THREE.Group();
    this.headGroup.position.set(0, 4.6, 3.2);

    const skull = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.85, 1.35), this.crimsonScaleMat);
    skull.castShadow = true;
    this.headGroup.add(skull);

    const upperSnout = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.56, 1.25), this.crimsonScaleMat);
    upperSnout.position.set(0, -0.05, 1.08);
    upperSnout.castShadow = true;
    this.headGroup.add(upperSnout);

    // Mũi rồng tròn đỏ cam đặc trưng
    const noseBridge = new THREE.Mesh(new THREE.SphereGeometry(0.36, 14, 14), this.crimsonScaleMat);
    noseBridge.scale.set(1.25, 0.78, 0.95);
    noseBridge.position.set(0, 0.14, 1.62);
    this.headGroup.add(noseBridge);

    // Hàm dưới mở rộng + râu cằm vàng
    const lowerJaw = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.32, 1.22), this.crimsonScaleMat);
    lowerJaw.position.set(0, -0.46, 0.95);
    lowerJaw.rotation.x = 0.28;
    this.headGroup.add(lowerJaw);

    const tongue = new THREE.Mesh(
      new THREE.ConeGeometry(0.18, 0.85, 8),
      new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.4 })
    );
    tongue.rotation.x = Math.PI / 1.75;
    tongue.position.set(0, -0.32, 1.15);
    this.headGroup.add(tongue);

    // Râu cằm vàng óng
    for (let b = -2; b <= 2; b++) {
      const beard = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.95, 6), maneGoldRedMat);
      beard.position.set(b * 0.14, -0.82, 1.15);
      beard.rotation.x = Math.PI + 0.15;
      this.headGroup.add(beard);
    }

    // Mắt rồng sắc sảo + lông mày vàng dựng ngược
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffe600 });
    [-0.48, 0.48].forEach(ex => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 12), eyeMat);
      eye.position.set(ex, 0.16, 0.65);
      this.headGroup.add(eye);

      const brow = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.85, 6), maneGoldRedMat);
      brow.position.set(ex * 1.05, 0.42, 0.35);
      brow.rotation.set(-0.9, 0, ex > 0 ? -0.35 : 0.35);
      this.headGroup.add(brow);
    });

    // Cặp râu rồng dài uốn cong hai bên mép
    [-1, 1].forEach(side => {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.46, -0.1, 1.48),
        new THREE.Vector3(side * 1.15, 0.15, 1.75),
        new THREE.Vector3(side * 1.45, -0.45, 1.35),
        new THREE.Vector3(side * 0.95, -0.85, 0.85)
      ]);
      const whiskerGeo = new THREE.TubeGeometry(curve, 18, 0.032, 8, false);
      const whiskerMesh = new THREE.Mesh(whiskerGeo, goldHornMat);
      this.headGroup.add(whiskerMesh);
      this.whiskers.push(whiskerMesh);
    });

    // Cặp sừng rồng phân nhánh kiểu gạc hươu vàng rực
    [-1, 1].forEach(side => {
      const antlerGroup = new THREE.Group();
      antlerGroup.position.set(side * 0.34, 0.45, -0.35);
      antlerGroup.rotation.set(-0.65, 0, side * -0.25);

      const mainBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.12, 2.35, 10), goldHornMat);
      mainBeam.position.y = 1.15;
      antlerGroup.add(mainBeam);

      const tine1 = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.95, 8), goldHornMat);
      tine1.position.set(side * 0.25, 1.15, 0.22);
      tine1.rotation.set(0.45, 0, side * -0.5);
      antlerGroup.add(tine1);

      const tine2 = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.85, 8), goldHornMat);
      tine2.position.set(side * -0.18, 1.65, -0.15);
      tine2.rotation.set(-0.35, 0, side * 0.45);
      antlerGroup.add(tine2);

      this.headGroup.add(antlerGroup);
    });

    // Bờm rồng rực rỡ bao quanh đầu & gáy
    for (let m = 0; m < 14; m++) {
      const ang = (m / 14) * Math.PI * 2;
      const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.14, 1.25, 7), maneGoldRedMat);
      tuft.position.set(Math.cos(ang) * 0.62, Math.sin(ang) * 0.55, -0.55);
      tuft.rotation.set(-1.15, 0, Math.cos(ang) * 0.45);
      this.headGroup.add(tuft);
      this.maneTufts.push(tuft);
    }

    this.group.add(this.headGroup);

    // 2. Thân Rồng Phương Đông dài uốn lượn hình chữ S (18 đốt thân có bụng vàng & bờm lưng)
    const segmentCount = 18;
    for (let i = 0; i < segmentCount; i++) {
      const t = i / (segmentCount - 1);
      const radius = THREE.MathUtils.lerp(0.76, 0.18, Math.pow(t, 1.15));

      const segGroup = new THREE.Group();
      const baseZ = 2.55 - i * 0.62;
      const baseY = 4.1 - Math.sin(t * Math.PI * 1.45) * 1.55 - t * 1.1;
      const baseX = Math.sin(t * Math.PI * 2.1) * 0.85;
      segGroup.position.set(baseX, baseY, baseZ);
      segGroup.userData = { baseX, baseY, baseZ, idx: i };

      const torsoSeg = new THREE.Mesh(new THREE.SphereGeometry(radius, 16, 16), this.crimsonScaleMat);
      torsoSeg.scale.set(0.96, 1.02, 1.38);
      torsoSeg.castShadow = true;
      segGroup.add(torsoSeg);

      // Giáp bụng vàng kem phía dưới thân
      const bellyPlate = new THREE.Mesh(
        new THREE.CylinderGeometry(radius * 0.82, radius * 0.82, radius * 1.25, 12, 1, false, Math.PI * 0.65, Math.PI * 0.7),
        this.bellyMat
      );
      bellyPlate.rotation.x = Math.PI / 2;
      bellyPlate.position.y = -radius * 0.16;
      segGroup.add(bellyPlate);

      // Bờm lửa vàng đỏ chạy dọc sống lưng
      if (i < segmentCount - 2) {
        const dorsalHair = new THREE.Mesh(
          new THREE.ConeGeometry(radius * 0.26, radius * 1.55, 6),
          maneGoldRedMat
        );
        dorsalHair.position.set(0, radius * 0.88, -0.15);
        dorsalHair.rotation.x = -0.95;
        segGroup.add(dorsalHair);
      }

      this.group.add(segGroup);
      this.bodySegments.push(segGroup);
    }

    // 3. Tứ chi rồng 4 móng vuốt sắc bén gắn vào thân (2 chi trước ở đốt 3, 2 chi sau ở đốt 11)
    const createDragonLeg = (side, isFront) => {
      const leg = new THREE.Group();
      const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.9, 8, 12), this.crimsonScaleMat);
      upper.position.set(side * 0.35, -0.45, 0.15);
      upper.rotation.set(isFront ? -0.4 : 0.35, 0, side * -0.35);
      upper.castShadow = true;
      leg.add(upper);

      const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.8, 8, 12), this.crimsonScaleMat);
      forearm.position.set(side * 0.55, -1.05, 0.52);
      forearm.rotation.set(0.55, 0, side * -0.15);
      leg.add(forearm);

      for (let c = -1; c <= 2; c++) {
        const claw = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.45, 6), clawBoneMat);
        claw.position.set(side * 0.55 + c * 0.13, -1.45, 0.82);
        claw.rotation.x = 0.95;
        leg.add(claw);
      }
      return leg;
    };

    if (this.bodySegments[3]) {
      const fl = createDragonLeg(-1, true);
      fl.position.set(-0.55, -0.1, 0);
      const fr = createDragonLeg(1, true);
      fr.position.set(0.55, -0.1, 0);
      this.bodySegments[3].add(fl, fr);
    }
    if (this.bodySegments[11]) {
      const hl = createDragonLeg(-1, false);
      hl.position.set(-0.45, -0.1, 0);
      const hr = createDragonLeg(1, false);
      hr.position.set(0.45, -0.1, 0);
      this.bodySegments[11].add(hl, hr);
    }

    // 4. Chùm lông đuôi đỏ vàng uốn lượn mềm mại như ngọn lửa
    const tailAnchor = this.bodySegments[this.bodySegments.length - 1];
    if (tailAnchor) {
      const plumeConfigs = [
        { rx: -0.7, ry: 0, rz: 0, len: 2.3, rad: 0.22 },
        { rx: -0.55, ry: 0.35, rz: 0.25, len: 2.0, rad: 0.16 },
        { rx: -0.55, ry: -0.35, rz: -0.25, len: 2.0, rad: 0.16 },
        { rx: -0.85, ry: 0.18, rz: -0.15, len: 1.85, rad: 0.14 }
      ];
      plumeConfigs.forEach(pc => {
        const plume = new THREE.Mesh(new THREE.ConeGeometry(pc.rad, pc.len, 8), maneGoldRedMat);
        plume.position.set(0, 0.1, -0.95);
        plume.rotation.set(pc.rx, pc.ry, pc.rz);
        tailAnchor.add(plume);
        this.tailPlumes.push(plume);
      });
    }

    this.dragonLight = new THREE.PointLight(0xff6b00, 3.8, 22);
    this.dragonLight.position.set(0, 4.2, 2.2);
    this.group.add(this.dragonLight);
  }

  buildIceCrystalCage() {
    this.iceCageGroup = new THREE.Group();
    this.iceCageGroup.visible = false;

    const iceMat = new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      emissive: 0x0284c7,
      emissiveIntensity: 0.65,
      transparent: true,
      opacity: 0.58,
      roughness: 0.12,
      metalness: 0.2
    });

    const coreBlock = new THREE.Mesh(new THREE.DodecahedronGeometry(3.2, 0), iceMat);
    coreBlock.position.set(0, 3.2, -1.2);
    coreBlock.scale.set(0.95, 1.15, 2.4);
    this.iceCageGroup.add(coreBlock);

    for (let i = 0; i < 10; i++) {
      const ang = (i / 10) * Math.PI * 2;
      const shard = new THREE.Mesh(new THREE.ConeGeometry(0.45, 2.2, 5), iceMat);
      shard.position.set(
        Math.cos(ang) * 2.1,
        1.1 + (i % 3) * 0.4,
        -1.2 + Math.sin(ang) * 4.2
      );
      shard.rotation.set((Math.random() - 0.5) * 0.6, 0, Math.cos(ang) * -0.45);
      this.iceCageGroup.add(shard);
    }

    this.group.add(this.iceCageGroup);
  }

  freeze(durationSeconds = 3.0) {
    if (!this.active) return false;
    this.frozenTimer = durationSeconds;
    this.iceCageGroup.visible = true;
    this.crimsonScaleMat.emissive.setHex(0x0ea5e9);
    this.crimsonScaleMat.emissiveIntensity = 0.85;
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
    this.iceCageGroup.visible = false;
    this.group.visible = false;
  }

  hideAndReset() {
    this.active = false;
    this.waitingToSpawn = false;
    this.spawnDelayTimer = 0;
    this.frozenTimer = 0;
    this.iceCageGroup.visible = false;
    this.crimsonScaleMat.emissive.setHex(0x991b1b);
    this.crimsonScaleMat.emissiveIntensity = 0.35;
    this.group.visible = false;
    this.group.position.copy(this.spawnPos);
    this.emberParticles.forEach(p => this.scene.remove(p.mesh));
    this.emberParticles = [];
  }

  getFireOriginPosition() {
    return this.group.position.clone().add(new THREE.Vector3(0, 4.4, 3.6));
  }

  getHitCenterPosition() {
    return this.group.position.clone().add(new THREE.Vector3(0, 3.4, 0));
  }

  spawnAuraEmber() {
    const p = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.15, 0),
      new THREE.MeshBasicMaterial({ color: Math.random() > 0.45 ? 0xfbbf24 : 0xef4444 })
    );
    p.position.set(
      this.group.position.x + (Math.random() - 0.5) * 3.2,
      this.group.position.y + 1.8 + Math.random() * 3.2,
      this.group.position.z + (Math.random() - 0.5) * 4.5
    );
    this.scene.add(p);
    this.emberParticles.push({
      mesh: p,
      vel: new THREE.Vector3((Math.random() - 0.5) * 1.8, 2.2 + Math.random() * 2.2, (Math.random() - 0.5) * 1.8),
      life: 0.65
    });
  }

  update(dt, elapsed, playerPos, playerMoveSpeed, obstacles, onTouchPlayer, onShouldShootFireball) {
    for (let i = this.emberParticles.length - 1; i >= 0; i--) {
      const ep = this.emberParticles[i];
      ep.life -= dt;
      ep.mesh.position.addScaledVector(ep.vel, dt);
      ep.mesh.scale.setScalar(Math.max(0.01, ep.life / 0.65));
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
      }
      return;
    }

    if (!this.active) return;

    // Trạng thái bị đóng băng 3s bởi cầu tuyết (phím F)
    if (this.frozenTimer > 0) {
      this.frozenTimer = Math.max(0, this.frozenTimer - dt);
      if (this.dragonLight) {
        this.dragonLight.color.setHex(0x38bdf8);
        this.dragonLight.intensity = 2.6;
      }
      if (this.frozenTimer <= 0) {
        this.iceCageGroup.visible = false;
        this.crimsonScaleMat.emissive.setHex(0x991b1b);
        this.crimsonScaleMat.emissiveIntensity = 0.35;
        if (this.dragonLight) {
          this.dragonLight.color.setHex(0xff6b00);
        }
      }
      return;
    }

    // Truy đuổi người chơi & né vật cản (không đi xuyên nhà, xuyên cây thông, xuyên đền)
    const toPlayer = new THREE.Vector3(
      playerPos.x - this.group.position.x,
      0,
      playerPos.z - this.group.position.z
    );
    const dist = toPlayer.length();

    if (dist > 0.1) {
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

      // Ép cứng ranh giới vật cản để rồng tuyệt đối không đâm xuyên qua nhà/cây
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
        0,
        this.group.position.z + moveDir.z
      );
    }

    // Chuyển động uốn lượn uyển chuyển kiểu Rồng Phương Đông
    this.group.position.y = Math.sin(elapsed * 3.4) * 0.35;
    this.headGroup.position.y = 4.6 + Math.sin(elapsed * 4.2) * 0.16;
    this.headGroup.rotation.z = Math.sin(elapsed * 3.2) * 0.08;

    this.bodySegments.forEach((seg, idx) => {
      const { baseX, baseY } = seg.userData;
      seg.position.x = baseX + Math.sin(elapsed * 5.2 - idx * 0.42) * 0.36;
      seg.position.y = baseY + Math.cos(elapsed * 4.4 - idx * 0.38) * 0.22;
    });

    if (Math.random() < dt * 16) {
      this.spawnAuraEmber();
    }

    if (this.dragonLight) {
      this.dragonLight.intensity = 3.5 + Math.sin(elapsed * 14) * 0.65;
    }

    if (dist < 2.45 && onTouchPlayer) {
      onTouchPlayer();
    }

    if (onShouldShootFireball) {
      onShouldShootFireball(dt);
    }
  }
}
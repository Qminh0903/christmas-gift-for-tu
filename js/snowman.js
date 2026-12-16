import * as THREE from 'three';

function createSnowNoiseTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#f4f9ff';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 4200; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const v = 225 + Math.floor(Math.random() * 30);
    ctx.fillStyle = `rgb(${v},${v + 3},255)`;
    ctx.fillRect(x, y, 2, 2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

function createKnitTexture(baseHex, stripeHex) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 128, 128);

  ctx.fillStyle = stripeHex;
  for (let y = 0; y < 128; y += 16) {
    ctx.fillRect(0, y, 128, 6);
  }
  for (let x = 0; x < 128; x += 6) {
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.fillRect(x, 0, 2, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 2);
  return tex;
}

export class SnowmanPlayer {
  constructor(scene, sound) {
    this.scene = scene;
    this.sound = sound;

    this.root = new THREE.Group();
    this.bodyGroup = new THREE.Group();
    this.snowballMesh = null;
    this.root.add(this.bodyGroup);

    this.buildSnowmanModel();
    this.buildSnowballForm();

    this.root.position.set(0, 0, 14);
    this.scene.add(this.root);

    this.moveSpeed = 9.5;
    this.velocityY = 0;
    this.gravity = -26;
    this.jumpForce = 10.5;
    this.isGrounded = true;

    this.hp = 100;
    this.maxHp = 100;
    this.isDead = false;
    this.invulnTimer = 0;

    this.isRolling = false;
    this.rollTimer = 0;
    this.rollDuration = 0.45;
    this.rollCooldown = 0;
    this.rollCooldownMax = 3.0;
    this.rollDirection = new THREE.Vector3(0, 0, -1);

    this.walkCycle = 0;
  }

  buildSnowmanModel() {
    const snowTex = createSnowNoiseTexture();
    const snowMat = new THREE.MeshStandardMaterial({
      map: snowTex,
      bumpMap: snowTex,
      bumpScale: 0.035,
      color: 0xffffff,
      roughness: 0.88,
      metalness: 0.02
    });

    // Khúc 1: Đế tròn dưới cùng
    const bottomTier = new THREE.Mesh(new THREE.SphereGeometry(0.92, 32, 32), snowMat);
    bottomTier.position.y = 0.82;
    bottomTier.scale.set(1.06, 0.92, 1.06);
    bottomTier.castShadow = true;
    bottomTier.receiveShadow = true;
    this.bodyGroup.add(bottomTier);

    // Khúc 2: Thân giữa
    const middleTier = new THREE.Mesh(new THREE.SphereGeometry(0.70, 32, 32), snowMat);
    middleTier.position.y = 1.98;
    middleTier.scale.set(1.03, 0.96, 1.03);
    middleTier.castShadow = true;
    middleTier.receiveShadow = true;
    this.bodyGroup.add(middleTier);

    // Khúc 3: Đầu tròn trên cùng
    const headTier = new THREE.Mesh(new THREE.SphereGeometry(0.54, 32, 32), snowMat);
    headTier.position.y = 2.96;
    headTier.castShadow = true;
    headTier.receiveShadow = true;
    this.bodyGroup.add(headTier);

    // Cúc gỗ nâu trên thân giữa & dưới
    const buttonMat = new THREE.MeshStandardMaterial({ color: 0x3e2212, roughness: 0.85 });
    [2.16, 1.84, 1.15].forEach((by, idx) => {
      const bz = idx === 2 ? 0.94 : 0.69;
      const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.04, 16), buttonMat);
      btn.rotation.x = Math.PI / 2;
      btn.position.set(0, by, bz);
      this.bodyGroup.add(btn);
    });

    // Khăn quàng cổ len xám-xanh dệt kim
    const scarfTex = createKnitTexture('#546e82', '#d9e2ec');
    const scarfMat = new THREE.MeshStandardMaterial({
      map: scarfTex,
      bumpMap: scarfTex,
      bumpScale: 0.02,
      roughness: 0.92
    });
    const scarfCollar = new THREE.Mesh(new THREE.TorusGeometry(0.50, 0.13, 16, 32), scarfMat);
    scarfCollar.rotation.x = Math.PI / 2;
    scarfCollar.position.y = 2.50;
    scarfCollar.castShadow = true;
    this.bodyGroup.add(scarfCollar);

    const scarfHang = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.78, 0.09), scarfMat);
    scarfHang.position.set(0.32, 2.08, 0.56);
    scarfHang.rotation.z = -0.22;
    scarfHang.rotation.x = 0.16;
    scarfHang.castShadow = true;
    this.bodyGroup.add(scarfHang);

    // Mắt đen bóng, má hồng nhẹ, miệng cười & mũi cà rốt sần
    const eyeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.25 });
    const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.062, 14, 14), eyeMat);
    leftEye.position.set(-0.18, 3.06, 0.49);
    const rightEye = new THREE.Mesh(new THREE.SphereGeometry(0.062, 14, 14), eyeMat);
    rightEye.position.set(0.18, 3.06, 0.49);
    this.bodyGroup.add(leftEye, rightEye);

    for (let m = -2; m <= 2; m++) {
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), eyeMat);
      dot.position.set(m * 0.075, 2.82 + Math.abs(m) * 0.018, 0.51 - Math.abs(m) * 0.02);
      this.bodyGroup.add(dot);
    }

    const noseMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.65 });
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.44, 18), noseMat);
    nose.rotation.x = Math.PI / 2;
    nose.position.set(0, 2.95, 0.70);
    nose.castShadow = true;
    this.bodyGroup.add(nose);

    // Mũ len xanh có viền gập dày & quả bông tuyết
    const hatTex = createKnitTexture('#2b5c8f', '#7aa6d6');
    const hatMat = new THREE.MeshStandardMaterial({
      map: hatTex,
      bumpMap: hatTex,
      bumpScale: 0.025,
      roughness: 0.9
    });
    const hatCuff = new THREE.Mesh(new THREE.TorusGeometry(0.49, 0.11, 14, 30), hatMat);
    hatCuff.rotation.x = Math.PI / 2;
    hatCuff.position.y = 3.36;
    hatCuff.castShadow = true;

    const hatCrown = new THREE.Mesh(
      new THREE.SphereGeometry(0.49, 24, 20, 0, Math.PI * 2, 0, Math.PI * 0.62),
      hatMat
    );
    hatCrown.position.y = 3.38;
    hatCrown.castShadow = true;

    const pompom = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 16), snowMat);
    pompom.position.y = 3.88;
    this.bodyGroup.add(hatCuff, hatCrown, pompom);

    // Tay cành cây 2 bên gắn vào khúc giữa
    const branchMat = new THREE.MeshStandardMaterial({ color: 0x4a2c18, roughness: 0.94 });
    const createTwigArm = (side) => {
      const armGroup = new THREE.Group();
      armGroup.position.set(side * 0.64, 2.12, 0);

      const mainTwig = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.055, 0.92, 8), branchMat);
      mainTwig.rotation.z = side * (-Math.PI / 2.6);
      mainTwig.position.x = side * 0.42;
      mainTwig.castShadow = true;
      armGroup.add(mainTwig);

      const subTwig = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.032, 0.34, 6), branchMat);
      subTwig.position.set(side * 0.68, 0.24, 0.06);
      subTwig.rotation.z = side * -0.45;
      armGroup.add(subTwig);

      return armGroup;
    };

    this.leftArm = createTwigArm(-1);
    this.rightArm = createTwigArm(1);
    this.bodyGroup.add(this.leftArm, this.rightArm);
  }

  buildSnowballForm() {
    const snowTex = createSnowNoiseTexture();
    const ballGeo = new THREE.IcosahedronGeometry(1.1, 3);
    const ballMat = new THREE.MeshStandardMaterial({
      map: snowTex,
      bumpMap: snowTex,
      bumpScale: 0.04,
      color: 0xe6f4ff,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.22,
      roughness: 0.55
    });
    this.snowballMesh = new THREE.Mesh(ballGeo, ballMat);
    this.snowballMesh.position.y = 1.1;
    this.snowballMesh.castShadow = true;
    this.snowballMesh.visible = false;
    this.root.add(this.snowballMesh);
  }

  jump() {
    if (this.isGrounded && !this.isDead) {
      this.velocityY = this.jumpForce;
      this.isGrounded = false;
      this.sound.playJump();
    }
  }

  tryRollDash(moveDir) {
    if (this.isDead || this.isRolling || this.rollCooldown > 0) return false;
    this.isRolling = true;
    this.rollTimer = this.rollDuration;
    this.rollCooldown = this.rollCooldownMax;

    if (moveDir.lengthSq() > 0.001) {
      this.rollDirection.copy(moveDir).normalize();
    } else {
      const forward = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.root.rotation.y);
      this.rollDirection.copy(forward).normalize();
    }

    this.bodyGroup.visible = false;
    this.snowballMesh.visible = true;
    this.sound.playRoll();
    return true;
  }

  takeDamage(amount, onDeath) {
    if (this.isDead || this.isRolling || this.invulnTimer > 0) return;
    this.hp = Math.max(0, this.hp - amount);
    this.invulnTimer = 0.85;
    this.sound.playHurt();

    if (this.hp <= 0) {
      this.isDead = true;
      if (onDeath) onDeath();
    }
  }

  instantKill(onDeath) {
    if (this.isDead || this.isRolling) return;
    this.hp = 0;
    this.isDead = true;
    this.sound.playHurt();
    if (onDeath) onDeath();
  }

  reset(spawnPos = new THREE.Vector3(0, 0, 14)) {
    this.hp = this.maxHp;
    this.isDead = false;
    this.invulnTimer = 0;
    this.isRolling = false;
    this.rollTimer = 0;
    this.rollCooldown = 0;
    this.velocityY = 0;
    this.isGrounded = true;
    this.bodyGroup.visible = true;
    this.snowballMesh.visible = false;
    this.root.position.copy(spawnPos);
    this.root.rotation.set(0, 0, 0);
  }

  update(dt, keys, boundsLimit) {
    if (this.rollCooldown > 0) {
      this.rollCooldown = Math.max(0, this.rollCooldown - dt);
    }
    if (this.invulnTimer > 0) {
      this.invulnTimer = Math.max(0, this.invulnTimer - dt);
      this.root.visible = Math.floor(this.invulnTimer * 18) % 2 === 0;
    } else {
      this.root.visible = true;
    }

    if (this.isDead) return new THREE.Vector3();

    const inputDir = new THREE.Vector3();
    if (keys['KeyW']) inputDir.z -= 1;
    if (keys['KeyS']) inputDir.z += 1;
    if (keys['KeyA']) inputDir.x -= 1;
    if (keys['KeyD']) inputDir.x += 1;
    if (inputDir.lengthSq() > 0) inputDir.normalize();

    if (this.isRolling) {
      this.rollTimer -= dt;
      const rollSpeed = 24;
      this.root.position.x += this.rollDirection.x * rollSpeed * dt;
      this.root.position.z += this.rollDirection.z * rollSpeed * dt;
      this.snowballMesh.rotation.x -= rollSpeed * dt * 1.4;

      if (this.rollTimer <= 0) {
        this.isRolling = false;
        this.bodyGroup.visible = true;
        this.snowballMesh.visible = false;
      }
    } else if (inputDir.lengthSq() > 0) {
      this.root.position.x += inputDir.x * this.moveSpeed * dt;
      this.root.position.z += inputDir.z * this.moveSpeed * dt;

      const targetAngle = Math.atan2(inputDir.x, inputDir.z);
      let diff = targetAngle - this.root.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.root.rotation.y += diff * Math.min(1, dt * 14);

      this.walkCycle += dt * 11;
      this.bodyGroup.position.y = Math.abs(Math.sin(this.walkCycle)) * 0.12;
      this.leftArm.rotation.z = Math.sin(this.walkCycle) * 0.35;
      this.rightArm.rotation.z = -Math.sin(this.walkCycle) * 0.35;
    } else {
      this.bodyGroup.position.y = THREE.MathUtils.lerp(this.bodyGroup.position.y, 0, dt * 10);
      this.leftArm.rotation.z = THREE.MathUtils.lerp(this.leftArm.rotation.z, 0, dt * 10);
      this.rightArm.rotation.z = THREE.MathUtils.lerp(this.rightArm.rotation.z, 0, dt * 10);
    }

    this.velocityY += this.gravity * dt;
    this.root.position.y += this.velocityY * dt;
    if (this.root.position.y <= 0) {
      this.root.position.y = 0;
      this.velocityY = 0;
      this.isGrounded = true;
    }

    this.root.position.x = THREE.MathUtils.clamp(this.root.position.x, -boundsLimit, boundsLimit);
    this.root.position.z = THREE.MathUtils.clamp(this.root.position.z, -boundsLimit, boundsLimit);

    return inputDir;
  }
}
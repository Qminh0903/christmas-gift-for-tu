// js/snowman.js
// Nhân vật người tuyết 3D dựa theo ảnh mẫu tham khảo

import * as THREE from 'three';

function createKnitTexture(baseHex, stripeHex = null, roughnessTint = 0.08) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  if (stripeHex) {
    ctx.fillStyle = stripeHex;
    ctx.fillRect(0, 48, 256, 36);
    ctx.fillRect(0, 156, 256, 36);
  }

  for (let y = 0; y < 256; y += 8) {
    for (let x = 0; x < 256; x += 8) {
      const shade = ((x + y) / 8) % 2 === 0 ? 1 : -1;
      ctx.fillStyle = shade > 0
        ? `rgba(255, 255, 255, ${roughnessTint})`
        : `rgba(0, 0, 0, ${roughnessTint + 0.04})`;
      ctx.fillRect(x + 1, y + 1, 6, 6);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSnowBumpTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 128, 128);

  for (let i = 0; i < 650; i++) {
    const x = Math.random() * 128;
    const y = Math.random() * 128;
    const r = 1 + Math.random() * 2;
    const v = 105 + Math.floor(Math.random() * 55);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const bump = new THREE.CanvasTexture(canvas);
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.set(4, 4);
  return bump;
}

export class SnowmanCharacter {
  constructor() {
    this.root = new THREE.Group();
    this.bodyPivot = new THREE.Group();
    this.headGroup = new THREE.Group();
    this.leftArmPivot = new THREE.Group();
    this.rightArmPivot = new THREE.Group();

    this.root.add(this.bodyPivot);

    this.velocityY = 0;
    this.isGrounded = true;
    this.gravity = -26;
    this.jumpSpeed = 10.5;
    this.moveSpeed = 7.2;
    this.radius = 0.72;
    this.walkTime = 0;
    this.idleTime = 0;

    this.buildModel();
  }

  buildModel() {
    const snowBump = createSnowBumpTexture();

    const snowMat = new THREE.MeshStandardMaterial({
      color: 0xf7fbff,
      roughness: 0.85,
      metalness: 0.02,
      bumpMap: snowBump,
      bumpScale: 0.018
    });

    const coalMat = new THREE.MeshStandardMaterial({
      color: 0x1c212b,
      roughness: 0.55,
      metalness: 0.1
    });

    const carrotMat = new THREE.MeshStandardMaterial({
      color: 0xf27d16,
      roughness: 0.48,
      metalness: 0.04
    });

    const woodButtonMat = new THREE.MeshStandardMaterial({
      color: 0x5c3a21,
      roughness: 0.72,
      metalness: 0.05
    });

    const blueKnitTex = createKnitTexture('#2e6f9e', '#1f4e73', 0.12);
    const blueKnitMat = new THREE.MeshStandardMaterial({
      map: blueKnitTex,
      roughness: 0.9,
      metalness: 0.02
    });

    const scarfTex = createKnitTexture('#6f7d8c', '#e6edf5', 0.14);
    const scarfMat = new THREE.MeshStandardMaterial({
      map: scarfTex,
      roughness: 0.9,
      metalness: 0.02,
      side: THREE.DoubleSide
    });

    const twigMat = new THREE.MeshStandardMaterial({
      color: 0x432b1c,
      roughness: 0.88,
      metalness: 0.02
    });

    const lowerBody = new THREE.Mesh(new THREE.SphereGeometry(0.66, 28, 24), snowMat);
    lowerBody.scale.set(1.04, 0.94, 1.02);
    lowerBody.position.y = 0.62;
    lowerBody.castShadow = true;
    lowerBody.receiveShadow = true;
    this.bodyPivot.add(lowerBody);

    const midBody = new THREE.Mesh(new THREE.SphereGeometry(0.49, 28, 24), snowMat);
    midBody.scale.set(1.02, 0.96, 1.0);
    midBody.position.y = 1.38;
    midBody.castShadow = true;
    midBody.receiveShadow = true;
    this.bodyPivot.add(midBody);

    const button = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.04, 20), woodButtonMat);
    button.rotation.x = Math.PI / 2;
    button.position.set(0, 1.4, 0.49);
    button.castShadow = true;
    this.bodyPivot.add(button);

    const scarfCollar = new THREE.Mesh(
      new THREE.TorusGeometry(0.36, 0.11, 16, 32),
      scarfMat
    );
    scarfCollar.rotation.x = Math.PI / 2 + 0.08;
    scarfCollar.position.set(0, 1.78, 0.02);
    scarfCollar.castShadow = true;
    this.bodyPivot.add(scarfCollar);

    const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.68, 0.06), scarfMat);
    scarfTail.position.set(0.26, 1.44, 0.34);
    scarfTail.rotation.set(0.18, -0.35, -0.24);
    scarfTail.castShadow = true;
    this.bodyPivot.add(scarfTail);

    for (let i = -2; i <= 2; i++) {
      const fringe = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.14, 6), scarfMat);
      fringe.position.set(0.34 + i * 0.032, 1.04, 0.41);
      fringe.rotation.z = -0.22;
      this.bodyPivot.add(fringe);
    }

    this.headGroup.position.set(0, 2.15, 0);
    this.bodyPivot.add(this.headGroup);

    const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.41, 28, 24), snowMat);
    headMesh.scale.set(1.03, 0.96, 1.0);
    headMesh.castShadow = true;
    headMesh.receiveShadow = true;
    this.headGroup.add(headMesh);

    const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.048, 14, 14), coalMat);
    leftEye.position.set(-0.13, 0.05, 0.37);
    this.headGroup.add(leftEye);

    const rightEye = new THREE.Mesh(new THREE.SphereGeometry(0.048, 14, 14), coalMat);
    rightEye.position.set(0.13, 0.05, 0.37);
    this.headGroup.add(rightEye);

    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.062, 0.28, 16), carrotMat);
    nose.rotation.x = Math.PI / 2 - 0.12;
    nose.position.set(0, -0.02, 0.48);
    nose.castShadow = true;
    this.headGroup.add(nose);

    for (let i = -2; i <= 2; i++) {
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 10), coalMat);
      const angle = i * 0.24;
      dot.position.set(
        Math.sin(angle) * 0.16,
        -0.14 + Math.abs(i) * 0.014,
        Math.cos(angle) * 0.36
      );
      this.headGroup.add(dot);
    }

    const hatGroup = new THREE.Group();
    hatGroup.position.set(0, 0.28, -0.02);
    hatGroup.rotation.set(-0.14, 0, 0.08);
    this.headGroup.add(hatGroup);

    const hatCuff = new THREE.Mesh(
      new THREE.CylinderGeometry(0.41, 0.43, 0.16, 24, 1, true),
      blueKnitMat
    );
    hatCuff.position.y = 0.05;
    hatCuff.castShadow = true;
    hatGroup.add(hatCuff);

    const hatTop = new THREE.Mesh(
      new THREE.ConeGeometry(0.38, 0.46, 24),
      blueKnitMat
    );
    hatTop.position.set(0.03, 0.33, -0.03);
    hatTop.rotation.z = 0.12;
    hatTop.castShadow = true;
    hatGroup.add(hatTop);

    const pompom = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 16), blueKnitMat);
    pompom.position.set(0.08, 0.56, -0.05);
    pompom.castShadow = true;
    hatGroup.add(pompom);

    this.leftArmPivot.position.set(-0.46, 1.52, 0);
    this.bodyPivot.add(this.leftArmPivot);
    this.buildBranchArm(this.leftArmPivot, -1, twigMat);

    this.rightArmPivot.position.set(0.46, 1.52, 0);
    this.bodyPivot.add(this.rightArmPivot);
    this.buildBranchArm(this.rightArmPivot, 1, twigMat);
  }

  buildBranchArm(pivot, sideSign, mat) {
    const mainBranch = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.045, 0.72, 10), mat);
    mainBranch.position.set(sideSign * 0.32, 0.12, 0);
    mainBranch.rotation.z = -sideSign * 1.18;
    mainBranch.castShadow = true;
    pivot.add(mainBranch);

    const sub1 = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.026, 0.34, 8), mat);
    sub1.position.set(sideSign * 0.48, 0.28, 0.04);
    sub1.rotation.z = -sideSign * 0.65;
    sub1.castShadow = true;
    pivot.add(sub1);

    const sub2 = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.024, 0.28, 8), mat);
    sub2.position.set(sideSign * 0.56, 0.16, -0.05);
    sub2.rotation.z = -sideSign * 1.65;
    sub2.castShadow = true;
    pivot.add(sub2);
  }

  jump() {
    if (this.isGrounded) {
      this.velocityY = this.jumpSpeed;
      this.isGrounded = false;
      return true;
    }
    return false;
  }

  setPosition(x, y, z) {
    this.root.position.set(x, y, z);
    this.velocityY = 0;
    this.isGrounded = true;
  }

  update(dt, moveDir, checkCollisionFn) {
    const speedMag = moveDir.length();
    const isMoving = speedMag > 0.01;

    if (isMoving) {
      moveDir.normalize();
      const nextX = this.root.position.x + moveDir.x * this.moveSpeed * dt;
      const nextZ = this.root.position.z + moveDir.z * this.moveSpeed * dt;

      if (!checkCollisionFn(nextX, this.root.position.z, this.radius)) {
        this.root.position.x = nextX;
      }
      if (!checkCollisionFn(this.root.position.x, nextZ, this.radius)) {
        this.root.position.z = nextZ;
      }

      const targetAngle = Math.atan2(moveDir.x, moveDir.z);
      let diff = targetAngle - this.root.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.root.rotation.y += diff * Math.min(1, dt * 12);
    }

    this.velocityY += this.gravity * dt;
    this.root.position.y += this.velocityY * dt;

    if (this.root.position.y <= 0) {
      this.root.position.y = 0;
      this.velocityY = 0;
      this.isGrounded = true;
    }

    if (isMoving && this.isGrounded) {
      this.walkTime += dt * 10.5;
      const bob = Math.abs(Math.sin(this.walkTime)) * 0.08;
      this.bodyPivot.position.y = bob;
      this.bodyPivot.rotation.z = Math.cos(this.walkTime) * 0.055;
      this.headGroup.rotation.x = Math.sin(this.walkTime * 2) * 0.04;

      this.leftArmPivot.rotation.z = Math.sin(this.walkTime) * 0.32;
      this.rightArmPivot.rotation.z = -Math.sin(this.walkTime) * 0.32;
    } else if (!this.isGrounded) {
      this.bodyPivot.position.y = 0.06;
      this.bodyPivot.rotation.z = 0;
      this.headGroup.rotation.x = -0.14;
      this.leftArmPivot.rotation.z = 0.55;
      this.rightArmPivot.rotation.z = -0.55;
    } else {
      this.idleTime += dt * 2.4;
      this.bodyPivot.position.y = Math.sin(this.idleTime) * 0.022;
      this.bodyPivot.rotation.z = Math.sin(this.idleTime * 0.7) * 0.015;
      this.headGroup.rotation.x = Math.sin(this.idleTime * 0.8) * 0.03;
      this.leftArmPivot.rotation.z = Math.sin(this.idleTime) * 0.05;
      this.rightArmPivot.rotation.z = -Math.sin(this.idleTime) * 0.05;
    }
  }
}
import * as THREE from 'three';
import { SoundManager } from './audio.js';
import { SnowmanPlayer } from './snowman.js';
import { ChristmasWorld } from './world.js';
import { MemoryAlbum } from './album.js';

const CORRECT_PASSWORD_8 = '14062012';

class ChristmasGame {
  constructor() {
    this.container = document.getElementById('game-container');
    this.sound = new SoundManager();

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 320);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.container.appendChild(this.renderer.domElement);

    this.world = new ChristmasWorld(this.scene);
    this.player = new SnowmanPlayer(this.scene, this.sound);
    this.album = new MemoryAlbum(this.sound, () => {
      this.isModalOpen = false;
    });

    this.camYaw = 0;
    this.camPitch = 0.42;
    this.camDistance = 13.5;
    this.isDraggingCam = false;
    this.lastMouseX = 0;
    this.lastMouseY = 0;

    this.gameStarted = false;
    this.isModalOpen = false;
    this.questAccepted = false;
    this.carriedGifts = 0;
    this.deliveredGifts = 0;
    this.totalGifts = 8;
    this.hasGoldenKey = false;
    this.giftUnlocked = false;
    this.passwordInput = [];

    this.snowballShotCooldown = 0;
    this.snowballShotCooldownMax = 5.0;

    this.keys = {};
    this.clock = new THREE.Clock();

    this.bindUI();
    this.bindInputs();
    this.bindCamera360();
    this.initIntroSnow();
    this.updateHUD();

    this.animate();
  }

  bindCamera360() {
    const dom = this.renderer.domElement;

    dom.addEventListener('mousedown', (e) => {
      if (!this.gameStarted || this.isModalOpen || this.player.isDead) return;
      this.isDraggingCam = true;
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;
    });

    window.addEventListener('mousemove', (e) => {
      if (!this.isDraggingCam) return;
      const dx = e.clientX - this.lastMouseX;
      const dy = e.clientY - this.lastMouseY;
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;

      this.camYaw -= dx * 0.0075;
      this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * 0.0055, 0.14, 1.18);
    });

    window.addEventListener('mouseup', () => {
      this.isDraggingCam = false;
    });

    dom.addEventListener('wheel', (e) => {
      if (!this.gameStarted || this.isModalOpen) return;
      e.preventDefault();
      this.camDistance = THREE.MathUtils.clamp(this.camDistance + e.deltaY * 0.01, 6.5, 24);
    }, { passive: false });
  }

  bindUI() {
    document.getElementById('btn-start').addEventListener('click', () => {
      document.getElementById('start-screen').classList.add('hidden');
      document.getElementById('hud').classList.remove('hidden');
      this.gameStarted = true;
      this.sound.startBGM();
      this.showToast('🎄 Tiến tới Nhà của Tú và Minh và nhấn E để nhận nhiệm vụ! (F: Bắn cầu tuyết đóng băng rồng)');
    });

    document.getElementById('btn-mute').addEventListener('click', (e) => {
      const muted = this.sound.toggleMute();
      e.currentTarget.textContent = muted ? '🔇 Nhạc: TẮT' : '🔊 Nhạc: BẬT';
    });

    document.getElementById('btn-accept-quest').addEventListener('click', () => {
      document.getElementById('quest-modal').classList.add('hidden');
      this.isModalOpen = false;
      this.questAccepted = true;

      if (this.world.questFloatingSprite) this.world.questFloatingSprite.visible = false;
      if (this.world.houseGoldenRing) this.world.houseGoldenRing.visible = false;

      document.getElementById('quest-tracker').classList.remove('hidden');
      this.world.revealAllGifts();
      this.world.startDragonSequence();
      this.showToast('🎁 8 hộp quà đã xuất hiện! Sau 5s Rồng Lửa xuất hiện — nhấn F bắn cầu tuyết đóng băng 3s!');
      this.updateHUD();
    });

    document.querySelectorAll('.num-btn[data-num]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (this.passwordInput.length < 8) {
          this.passwordInput.push(btn.dataset.num);
          this.renderPasswordSlots();
        }
      });
    });

    document.getElementById('btn-pwd-clear').addEventListener('click', () => {
      this.passwordInput.pop();
      this.renderPasswordSlots();
    });

    document.getElementById('btn-pwd-ok').addEventListener('click', () => {
      const entered = this.passwordInput.join('');
      if (entered === CORRECT_PASSWORD_8) {
        document.getElementById('password-modal').classList.add('hidden');
        this.isModalOpen = false;
        this.giftUnlocked = true;
        this.sound.playUnlock();
        this.world.spawnSparkleEffect(this.world.giantGiftGroup.position);
        this.world.giantGiftGroup.visible = false;
        this.album.open();
      } else {
        document.getElementById('pwd-error').classList.remove('hidden');
        this.passwordInput = [];
        this.renderPasswordSlots();
      }
    });

    document.getElementById('btn-pwd-close').addEventListener('click', () => {
      document.getElementById('password-modal').classList.add('hidden');
      this.isModalOpen = false;
    });

    document.getElementById('btn-retry').addEventListener('click', () => {
      this.restartGame();
    });
  }

  bindInputs() {
    window.addEventListener('keydown', (e) => {
      this.keys[e.code] = true;

      if (e.code === 'KeyR' && this.player.isDead) {
        this.restartGame();
        return;
      }

      if (!this.gameStarted || this.isModalOpen || this.player.isDead) return;

      if (e.code === 'Space') {
        e.preventDefault();
        this.player.jump();
      }

      if (e.code === 'KeyQ') {
        const moveDir = this.getCameraRelativeMoveVector();
        const rolled = this.player.tryRollDash(moveDir);
        if (rolled) {
          this.world.spawnSparkleEffect(this.player.root.position);
        }
      }

      if (e.code === 'KeyF') {
        this.tryShootSnowballSkill();
      }

      if (e.code === 'KeyE') {
        this.handleInteractE();
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
    });

    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });
  }

  tryShootSnowballSkill() {
    if (this.snowballShotCooldown > 0) {
      this.showToast(`❄️ Cầu tuyết đang hồi chiêu (${this.snowballShotCooldown.toFixed(1)}s)`);
      return;
    }

    this.snowballShotCooldown = this.snowballShotCooldownMax;

    // Ưu tiên ngắm về phía Rồng nếu rồng đang active, nếu không bắn theo hướng mặt người tuyết
    const shootDir = new THREE.Vector3(0, 0, 1).applyAxisAngle(
      new THREE.Vector3(0, 1, 0),
      this.player.root.rotation.y
    );

    if (this.world.dragon.active) {
      const toDragon = new THREE.Vector3(
        this.world.dragon.group.position.x - this.player.root.position.x,
        0,
        this.world.dragon.group.position.z - this.player.root.position.z
      );
      if (toDragon.length() < 36 && toDragon.length() > 0.1) {
        shootDir.copy(toDragon.normalize());
        this.player.root.rotation.y = Math.atan2(shootDir.x, shootDir.z);
      }
    }

    this.sound.playRoll();
    this.world.shootPlayerSnowball(this.player.root.position, shootDir);
    this.updateHUD();
  }

  getCameraRelativeMoveVector() {
    let forwardInput = 0;
    let rightInput = 0;
    if (this.keys['KeyW']) forwardInput += 1;
    if (this.keys['KeyS']) forwardInput -= 1;
    if (this.keys['KeyD']) rightInput += 1;
    if (this.keys['KeyA']) rightInput -= 1;

    if (forwardInput === 0 && rightInput === 0) {
      return new THREE.Vector3();
    }

    const forwardVec = new THREE.Vector3(-Math.sin(this.camYaw), 0, -Math.cos(this.camYaw));
    const rightVec = new THREE.Vector3(Math.cos(this.camYaw), 0, -Math.sin(this.camYaw));

    const moveDir = new THREE.Vector3()
      .addScaledVector(forwardVec, forwardInput)
      .addScaledVector(rightVec, rightInput);

    return moveDir.normalize();
  }

  handleInteractE() {
    const pPos = this.player.root.position;
    const distHouse = Math.hypot(pPos.x - this.world.housePos.x, pPos.z - this.world.housePos.z);
    const distGiantGift = Math.hypot(
      pPos.x - this.world.giantGiftGroup.position.x,
      pPos.z - this.world.giantGiftGroup.position.z
    );

    if (this.questAccepted) {
      for (const gift of this.world.giftItems) {
        if (gift.mesh.visible && !gift.collected && !gift.delivered) {
          const d = Math.hypot(pPos.x - gift.mesh.position.x, pPos.z - gift.mesh.position.z);
          if (d < 2.6) {
            gift.collected = true;
            gift.mesh.visible = false;
            this.carriedGifts++;
            this.sound.playPickup();
            this.world.spawnSparkleEffect(gift.mesh.position);
            this.showToast('Minh yêu Tú ❤️');
            this.updateHUD();
            return;
          }
        }
      }
    }

    if (distHouse < 5.5) {
      if (!this.questAccepted) {
        this.isModalOpen = true;
        document.getElementById('quest-modal').classList.remove('hidden');
        return;
      }

      if (this.carriedGifts > 0) {
        this.deliveredGifts += this.carriedGifts;
        this.carriedGifts = 0;
        this.sound.playPickup();
        this.world.spawnSparkleEffect(this.world.housePos);
        this.showToast(`🏠 Đã mang quà về nhà! (${this.deliveredGifts}/${this.totalGifts})`);

        if (this.deliveredGifts >= this.totalGifts && !this.hasGoldenKey) {
          this.hasGoldenKey = true;
          this.world.hideAndResetDragon();
          this.world.giantGiftGroup.visible = true;
          this.sound.playQuestComplete();
          this.showToast('🔑 Đủ 8 quà! Rồng Lửa biến mất & bạn nhận Chìa Khóa Vàng!');
        }
        this.updateHUD();
        return;
      }

      if (this.deliveredGifts >= this.totalGifts && !this.hasGoldenKey) {
        this.hasGoldenKey = true;
        this.world.hideAndResetDragon();
        this.world.giantGiftGroup.visible = true;
        this.sound.playQuestComplete();
        this.showToast('🔑 Bạn nhận được Chìa Khóa Vàng! Hãy tới hộp quà lớn dưới cây thông!');
        this.updateHUD();
      }
    }

    if (this.world.giantGiftGroup.visible && this.hasGoldenKey && !this.giftUnlocked && distGiantGift < 4.5) {
      this.passwordInput = [];
      document.getElementById('pwd-error').classList.add('hidden');
      this.renderPasswordSlots();
      this.isModalOpen = true;
      document.getElementById('password-modal').classList.remove('hidden');
    }
  }

  renderPasswordSlots() {
    const slots = document.querySelectorAll('#pwd-boxes .pwd-slot');
    slots.forEach((slot, idx) => {
      slot.textContent = this.passwordInput[idx] || '';
    });
  }

  triggerGameOver() {
    this.isModalOpen = true;
    this.world.hideAndResetDragon();
    document.getElementById('gameover-modal').classList.remove('hidden');
  }

  restartGame() {
    document.getElementById('gameover-modal').classList.add('hidden');
    this.isModalOpen = false;
    this.questAccepted = false;
    this.carriedGifts = 0;
    this.deliveredGifts = 0;
    this.hasGoldenKey = false;
    this.giftUnlocked = false;
    this.passwordInput = [];
    this.snowballShotCooldown = 0;
    this.camYaw = 0;
    this.camPitch = 0.42;
    this.camDistance = 13.5;

    if (this.world.questFloatingSprite) this.world.questFloatingSprite.visible = true;
    if (this.world.houseGoldenRing) this.world.houseGoldenRing.visible = true;
    this.world.giantGiftGroup.visible = false;
    this.world.hideAndResetDragon();
    this.world.resetGiftsHidden();

    this.player.reset(new THREE.Vector3(0, 0, 14));
    document.getElementById('quest-tracker').classList.add('hidden');
    document.getElementById('key-badge').classList.add('hidden');
    this.updateHUD();
    this.showToast('🔄 Đã chơi lại từ đầu! Hãy đến Nhà của Tú và Minh nhận nhiệm vụ!');
  }

  updateInteractPrompt() {
    const prompt = document.getElementById('interact-prompt');
    if (!this.gameStarted || this.isModalOpen || this.player.isDead) {
      prompt.classList.add('hidden');
      return;
    }

    const pPos = this.player.root.position;
    let message = '';

    if (this.questAccepted) {
      for (const gift of this.world.giftItems) {
        if (gift.mesh.visible && !gift.collected && !gift.delivered) {
          if (Math.hypot(pPos.x - gift.mesh.position.x, pPos.z - gift.mesh.position.z) < 2.6) {
            message = 'Nhấn E để nhặt hộp quà';
            break;
          }
        }
      }
    }

    if (!message) {
      const distHouse = Math.hypot(pPos.x - this.world.housePos.x, pPos.z - this.world.housePos.z);
      if (distHouse < 5.5) {
        if (!this.questAccepted) {
          message = 'Nhấn E để nhận nhiệm vụ tại Nhà của Tú và Minh';
        } else if (this.carriedGifts > 0) {
          message = `Nhấn E để mang ${this.carriedGifts} hộp quà vào nhà`;
        } else if (this.deliveredGifts >= this.totalGifts && !this.hasGoldenKey) {
          message = 'Nhấn E để nhận Chìa Khóa Vàng';
        }
      }
    }

    if (!message && this.world.giantGiftGroup.visible && this.hasGoldenKey && !this.giftUnlocked) {
      const distGiant = Math.hypot(
        pPos.x - this.world.giantGiftGroup.position.x,
        pPos.z - this.world.giantGiftGroup.position.z
      );
      if (distGiant < 4.5) {
        message = 'PRESS E TO UNLOCK';
      }
    }

    if (message) {
      prompt.textContent = message;
      prompt.classList.remove('hidden');
    } else {
      prompt.classList.add('hidden');
    }
  }

  updateHUD() {
    document.getElementById('hp-text').textContent = `${this.player.hp} / ${this.player.maxHp}`;
    document.getElementById('hp-bar-fill').style.width = `${(this.player.hp / this.player.maxHp) * 100}%`;

    document.getElementById('gift-count').textContent = `${this.deliveredGifts}/${this.totalGifts}`;
    document.getElementById('carrying-status').textContent = `Đang mang theo: ${this.carriedGifts} hộp quà`;

    const subEl = document.getElementById('tracker-sub');
    if (this.deliveredGifts >= this.totalGifts) {
      subEl.textContent = 'Đã đủ 8 hộp quà! Hãy quay về nhà nhận chìa khóa!';
    } else if (this.carriedGifts > 0) {
      subEl.textContent = 'Hãy mang quà đang cầm về Nhà của Tú và Minh!';
    } else {
      subEl.textContent = 'Tìm đủ 8 quà & nhấn F bắn cầu tuyết đóng băng Rồng!';
    }

    const keyBadge = document.getElementById('key-badge');
    if (this.hasGoldenKey) {
      keyBadge.classList.remove('hidden');
    } else {
      keyBadge.classList.add('hidden');
    }

    const cdEl = document.getElementById('dash-cd');
    const qText = this.player.rollCooldown > 0 ? `${this.player.rollCooldown.toFixed(1)}s` : 'Sẵn sàng';
    const fText = this.snowballShotCooldown > 0 ? `${this.snowballShotCooldown.toFixed(1)}s` : 'Sẵn sàng';
    cdEl.textContent = `Q: ${qText} | F: ${fText}`;
  }

  showToast(text) {
    const container = document.getElementById('toast-container');
    const div = document.createElement('div');
    div.className = 'toast-msg';
    div.textContent = text;
    container.appendChild(div);
    setTimeout(() => div.remove(), 2400);
  }

  initIntroSnow() {
    const canvas = document.getElementById('snow-canvas-intro');
    const ctx = canvas.getContext('2d');
    const flakes = Array.from({ length: 85 }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      r: 1.5 + Math.random() * 2.8,
      s: 0.8 + Math.random() * 1.5
    }));

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
      flakes.forEach(f => {
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
        f.y += f.s;
        f.x += Math.sin(f.y * 0.01) * 0.4;
        if (f.y > canvas.height) {
          f.y = -10;
          f.x = Math.random() * canvas.width;
        }
      });
      requestAnimationFrame(draw);
    };
    draw();
  }

  animate() {
    requestAnimationFrame(() => this.animate());

    const dt = Math.min(this.clock.getDelta(), 0.05);
    const elapsed = this.clock.elapsedTime;

    if (this.snowballShotCooldown > 0) {
      this.snowballShotCooldown = Math.max(0, this.snowballShotCooldown - dt);
    }

    if (this.gameStarted && !this.isModalOpen) {
      const camDir = this.getCameraRelativeMoveVector();
      if (camDir.lengthSq() > 0.001) {
        this.player.root.rotation.y = Math.atan2(camDir.x, camDir.z);
      }

      if (this.player.isRolling) {
        this.player.update(dt, {}, this.world.boundsLimit);
      } else if (camDir.lengthSq() > 0.001) {
        const prevX = this.player.root.position.x;
        const prevZ = this.player.root.position.z;
        this.player.root.position.x += camDir.x * this.player.moveSpeed * dt;
        this.player.root.position.z += camDir.z * this.player.moveSpeed * dt;
        this.player.root.position.x = THREE.MathUtils.clamp(
          this.player.root.position.x,
          -this.world.boundsLimit,
          this.world.boundsLimit
        );
        this.player.root.position.z = THREE.MathUtils.clamp(
          this.player.root.position.z,
          -this.world.boundsLimit,
          this.world.boundsLimit
        );

        const movedDist = Math.hypot(
          this.player.root.position.x - prevX,
          this.player.root.position.z - prevZ
        );
        if (movedDist > 0.0001) {
          this.player.walkCycle += dt * 11;
          this.player.bodyGroup.position.y = Math.abs(Math.sin(this.player.walkCycle)) * 0.12;
          this.player.leftArm.rotation.z = Math.sin(this.player.walkCycle) * 0.35;
          this.player.rightArm.rotation.z = -Math.sin(this.player.walkCycle) * 0.35;
        }
        this.player.update(dt, {}, this.world.boundsLimit);
      } else {
        this.player.update(dt, {}, this.world.boundsLimit);
      }

      this.world.update(
        dt,
        elapsed,
        this.player.root.position,
        this.player.moveSpeed,
        () => {
          this.player.takeDamage(30, () => this.triggerGameOver());
          this.updateHUD();
        },
        () => {
          this.player.instantKill(() => this.triggerGameOver());
          this.updateHUD();
        },
        () => {
          this.sound.playUnlock();
          this.showToast('❄️ Trúng cầu tuyết! Rồng bị đóng băng 3 giây!');
        }
      );

      this.updateInteractPrompt();
      this.updateHUD();
    } else {
      this.world.update(dt, elapsed, this.player.root.position, this.player.moveSpeed, null, null, null);
    }

    const targetLook = new THREE.Vector3(
      this.player.root.position.x,
      this.player.root.position.y + 1.8,
      this.player.root.position.z
    );

    const horizDist = Math.cos(this.camPitch) * this.camDistance;
    const vertDist = Math.sin(this.camPitch) * this.camDistance;

    const desiredCamPos = new THREE.Vector3(
      targetLook.x + Math.sin(this.camYaw) * horizDist,
      Math.max(1.2, targetLook.y + vertDist),
      targetLook.z + Math.cos(this.camYaw) * horizDist
    );

    this.camera.position.lerp(desiredCamPos, Math.min(1, dt * 10));
    this.camera.lookAt(targetLook);

    this.renderer.render(this.scene, this.camera);
  }
}

new ChristmasGame();
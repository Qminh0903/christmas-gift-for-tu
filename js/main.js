// js/main.js
// Điều khiển chính: Scene 3D, Camera xoay 360 độ bằng chuột/cảm ứng, WASD + Nút cảm ứng + Space + E

import * as THREE from 'three';
import { ChristmasWorld } from './world.js';
import { SnowmanCharacter } from './snowman.js';
import { MemoryAlbumController } from './album.js';
import { soundFX } from './audio.js';

const QUEST_STAGE = {
  NOT_STARTED: 'NOT_STARTED',
  COLLECTING: 'COLLECTING',
  READY_TO_TURN_IN: 'READY_TO_TURN_IN',
  KEY_OBTAINED: 'KEY_OBTAINED',
  COMPLETED: 'COMPLETED'
};

class ChristmasGameApp {
  constructor() {
    this.container = document.getElementById('game-container');
    this.startScreen = document.getElementById('start-screen');
    this.btnStart = document.getElementById('btn-start');
    this.gameHud = document.getElementById('game-hud');
    this.btnAudio = document.getElementById('btn-audio');

    this.questObjectiveEl = document.getElementById('quest-objective');
    this.giftCounterBox = document.getElementById('gift-counter-box');
    this.giftCountEl = document.getElementById('gift-count');
    this.keyBadgeEl = document.getElementById('key-badge');

    this.interactPromptEl = document.getElementById('interact-prompt');
    this.interactTextEl = document.getElementById('interact-text');

    this.toastBannerEl = document.getElementById('toast-banner');
    this.toastTitleEl = document.getElementById('toast-title');
    this.toastSubtitleEl = document.getElementById('toast-subtitle');

    this.questModalEl = document.getElementById('quest-modal');
    this.btnAcceptQuest = document.getElementById('btn-accept-quest');

    this.mobileControlsEl = document.getElementById('mobile-controls');
    this.btnMobUp = document.getElementById('btn-mob-up');
    this.btnMobDown = document.getElementById('btn-mob-down');
    this.btnMobLeft = document.getElementById('btn-mob-left');
    this.btnMobRight = document.getElementById('btn-mob-right');
    this.btnMobJump = document.getElementById('btn-mob-jump');
    this.btnMobE = document.getElementById('btn-mob-e');

    this.questStage = QUEST_STAGE.NOT_STARTED;
    this.collectedGifts = 0;
    this.totalGifts = 8;
    this.isGameStarted = false;
    this.isModalOpen = false;
    this.toastTimer = null;

    this.keys = {
      w: false,
      a: false,
      s: false,
      d: false
    };

    this.cameraYaw = 0;
    this.cameraPitch = 0.52;
    this.cameraDist = 9.8;
    this.isDraggingOrbit = false;
    this.lastPointerX = 0;
    this.lastPointerY = 0;

    this.currentInteractAction = null;

    this.initThree();
    this.initIntroSnow();
    this.albumController = new MemoryAlbumController(() => {
      soundFX.startBgm();
    });

    this.bindEvents();
    this.setupMobileControls();
    this.clock = new THREE.Clock();
    this.animate();
  }

  initThree() {
    this.scene = new THREE.Scene();

    this.camera = new THREE.PerspectiveCamera(
      55,
      window.innerWidth / window.innerHeight,
      0.1,
      220
    );

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;

    this.container.appendChild(this.renderer.domElement);

    this.world = new ChristmasWorld(this.scene);
    this.snowman = new SnowmanCharacter();
    this.scene.add(this.snowman.root);

    this.snowman.setPosition(11.5, 0, -7.2);
    this.cameraLookTarget = new THREE.Vector3(11.5, 1.65, -7.2);

    const initialPos = this.computeDesiredCameraPosition();
    this.camera.position.copy(initialPos);
    this.camera.lookAt(this.cameraLookTarget);
  }

  computeDesiredCameraPosition() {
    const target = this.snowman.root.position;
    const horizDist = Math.cos(this.cameraPitch) * this.cameraDist;
    const vertDist = Math.sin(this.cameraPitch) * this.cameraDist;

    const offsetX = Math.sin(this.cameraYaw) * horizDist;
    const offsetZ = Math.cos(this.cameraYaw) * horizDist;

    return new THREE.Vector3(
      target.x + offsetX,
      target.y + 1.5 + vertDist,
      target.z + offsetZ
    );
  }

  initIntroSnow() {
    const canvas = document.getElementById('intro-snow-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const flakes = Array.from({ length: 110 }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      r: 1.5 + Math.random() * 3.5,
      vy: 1 + Math.random() * 1.8,
      vx: (Math.random() - 0.5) * 0.8,
      alpha: 0.4 + Math.random() * 0.6
    }));

    const draw = () => {
      if (this.startScreen.classList.contains('hidden')) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const f of flakes) {
        f.y += f.vy;
        f.x += f.vx;
        if (f.y > canvas.height) {
          f.y = -8;
          f.x = Math.random() * canvas.width;
        }
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${f.alpha})`;
        ctx.fill();
      }
      requestAnimationFrame(draw);
    };
    draw();
  }

  isTouchDevice() {
    return (
      'ontouchstart' in window ||
      navigator.maxTouchPoints > 0 ||
      window.matchMedia('(pointer: coarse)').matches ||
      window.innerWidth <= 900
    );
  }

  refreshMobileControlsVisibility() {
    if (!this.mobileControlsEl) return;
    if (this.isGameStarted && this.isTouchDevice()) {
      this.mobileControlsEl.classList.remove('hidden');
    } else {
      this.mobileControlsEl.classList.add('hidden');
    }
  }

  bindHoldButton(btn, keyName) {
    if (!btn) return;
    const press = (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.keys[keyName] = true;
      btn.classList.add('is-pressed');
    };
    const release = (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.keys[keyName] = false;
      btn.classList.remove('is-pressed');
    };

    btn.addEventListener('pointerdown', press);
    btn.addEventListener('pointerup', release);
    btn.addEventListener('pointercancel', release);
    btn.addEventListener('pointerleave', release);
  }

  setupMobileControls() {
    this.bindHoldButton(this.btnMobUp, 'w');
    this.bindHoldButton(this.btnMobDown, 's');
    this.bindHoldButton(this.btnMobLeft, 'a');
    this.bindHoldButton(this.btnMobRight, 'd');

    if (this.btnMobJump) {
      this.btnMobJump.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!this.isGameStarted || this.isModalOpen) return;
        this.btnMobJump.classList.add('is-pressed');
        if (this.snowman.jump()) {
          soundFX.playJump();
        }
      });
      const clearJump = () => this.btnMobJump.classList.remove('is-pressed');
      this.btnMobJump.addEventListener('pointerup', clearJump);
      this.btnMobJump.addEventListener('pointercancel', clearJump);
      this.btnMobJump.addEventListener('pointerleave', clearJump);
    }

    if (this.btnMobE) {
      this.btnMobE.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!this.isGameStarted || this.isModalOpen) return;
        this.btnMobE.classList.add('is-pressed');
        this.handleInteractE();
      });
      const clearE = () => this.btnMobE.classList.remove('is-pressed');
      this.btnMobE.addEventListener('pointerup', clearE);
      this.btnMobE.addEventListener('pointercancel', clearE);
      this.btnMobE.addEventListener('pointerleave', clearE);
    }

    window.addEventListener('resize', () => this.refreshMobileControlsVisibility());
  }

  bindEvents() {
    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });

    this.renderer.domElement.addEventListener('contextmenu', (e) => {
      e.preventDefault();
    });

    this.renderer.domElement.addEventListener('pointerdown', (e) => {
      if (!this.isGameStarted || this.isModalOpen) return;
      this.isDraggingOrbit = true;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
    });

    window.addEventListener('pointermove', (e) => {
      if (!this.isDraggingOrbit) return;
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;

      const sensitivity = 0.0065;
      this.cameraYaw -= dx * sensitivity;
      this.cameraPitch = Math.max(
        0.12,
        Math.min(1.28, this.cameraPitch + dy * sensitivity)
      );
    });

    window.addEventListener('pointerup', () => {
      this.isDraggingOrbit = false;
    });

    this.renderer.domElement.addEventListener('wheel', (e) => {
      if (!this.isGameStarted || this.isModalOpen) return;
      e.preventDefault();
      this.cameraDist = Math.max(5.2, Math.min(18, this.cameraDist + e.deltaY * 0.006));
    }, { passive: false });

    this.btnStart.addEventListener('click', () => {
      this.startScreen.classList.add('hidden');
      this.gameHud.classList.remove('hidden');
      this.isGameStarted = true;
      this.refreshMobileControlsVisibility();
      soundFX.startBgm();
      this.showToast(
        'CHÀO MỪNG ĐẾN MÙA GIÁNG SINH!',
        'Kéo để xoay 360° • Tới NHÀ CỦA TÚ VÀ MINH và nhấn [E]'
      );
    });

    this.btnAcceptQuest.addEventListener('click', () => {
      this.questModalEl.classList.add('hidden');
      this.isModalOpen = false;
      this.questStage = QUEST_STAGE.COLLECTING;
      this.giftCounterBox.classList.remove('hidden');
      this.updateGiftCounterUI();
      this.questObjectiveEl.innerHTML =
        'Tìm và nhặt đủ <b>8 hộp quà</b> trong khu rừng tuyết bằng phím <b>[E]</b>, sau đó mang về nhà.';
      soundFX.playQuestAccept();
      this.showToast('NHIỆM VỤ BẮT ĐẦU!', 'Tìm đủ 8 hộp quà giấu trong rừng tuyết nhé!');
    });

    this.btnAudio.addEventListener('click', () => {
      const unmuted = soundFX.toggleMute();
      this.btnAudio.textContent = unmuted ? '🔊 Nhạc: BẬT' : '🔇 Nhạc: TẮT';
    });

    window.addEventListener('keydown', (e) => {
      const k = e.key.toLowerCase();
      if (k in this.keys) {
        this.keys[k] = true;
      }

      if (!this.isGameStarted || this.isModalOpen) return;

      if (e.code === 'Space') {
        e.preventDefault();
        if (this.snowman.jump()) {
          soundFX.playJump();
        }
      }

      if (k === 'e') {
        this.handleInteractE();
      }
    });

    window.addEventListener('keyup', (e) => {
      const k = e.key.toLowerCase();
      if (k in this.keys) {
        this.keys[k] = false;
      }
    });
  }

  showToast(title, subtitle = '', durationMs = 3000) {
    if (this.toastTimer) {
      clearTimeout(this.toastTimer);
    }
    this.toastTitleEl.textContent = title;
    this.toastSubtitleEl.textContent = subtitle;
    this.toastBannerEl.classList.remove('hidden');

    this.toastTimer = setTimeout(() => {
      this.toastBannerEl.classList.add('hidden');
    }, durationMs);
  }

  updateGiftCounterUI() {
    this.giftCountEl.textContent = String(this.collectedGifts);
  }

  evaluateNearbyInteraction() {
    this.currentInteractAction = null;
    const pPos = this.snowman.root.position;

    if (this.questStage === QUEST_STAGE.COLLECTING) {
      for (const gift of this.world.giftItems) {
        if (gift.collected) continue;
        const dist = Math.hypot(pPos.x - gift.group.position.x, pPos.z - gift.group.position.z);
        if (dist < 2.2) {
          this.currentInteractAction = {
            type: 'COLLECT_GIFT',
            gift,
            prompt: 'Nhặt hộp quà'
          };
          break;
        }
      }
    }

    if (!this.currentInteractAction) {
      const distHouse = Math.hypot(
        pPos.x - this.world.houseDoorPos.x,
        pPos.z - this.world.houseDoorPos.z
      );
      if (distHouse < 3.4) {
        if (this.questStage === QUEST_STAGE.NOT_STARTED) {
          this.currentInteractAction = {
            type: 'OPEN_QUEST_MODAL',
            prompt: 'Nhận nhiệm vụ Giáng Sinh'
          };
        } else if (this.questStage === QUEST_STAGE.READY_TO_TURN_IN) {
          this.currentInteractAction = {
            type: 'TURN_IN_GIFTS',
            prompt: 'Giao 8 hộp quà & nhận Chìa Khóa Vàng'
          };
        }
      }
    }

    if (
      !this.currentInteractAction &&
      this.questStage === QUEST_STAGE.KEY_OBTAINED &&
      this.world.secretChestGroup.visible &&
      !this.world.chestOpened
    ) {
      const distChest = Math.hypot(
        pPos.x - this.world.secretChestPos.x,
        pPos.z - this.world.secretChestPos.z
      );
      if (distChest < 3.4) {
        this.currentInteractAction = {
          type: 'UNLOCK_SECRET_CHEST',
          prompt: 'PRESS E TO UNLOCK'
        };
      }
    }

    if (this.currentInteractAction) {
      this.interactTextEl.textContent = this.currentInteractAction.prompt;
      this.interactPromptEl.classList.remove('hidden');
    } else {
      this.interactPromptEl.classList.add('hidden');
    }

    if (this.btnMobE) {
      this.btnMobE.classList.toggle('ready-glow', Boolean(this.currentInteractAction));
    }
  }

  handleInteractE() {
    if (!this.currentInteractAction) return;
    const action = this.currentInteractAction;

    if (action.type === 'OPEN_QUEST_MODAL') {
      this.isModalOpen = true;
      this.questModalEl.classList.remove('hidden');
      this.interactPromptEl.classList.add('hidden');
      return;
    }

    if (action.type === 'COLLECT_GIFT') {
      const gift = action.gift;
      gift.collected = true;
      this.scene.remove(gift.group);
      this.collectedGifts += 1;
      this.updateGiftCounterUI();

      this.world.spawnBurst(gift.group.position.clone(), 24);
      soundFX.playGiftCollect();
      this.showToast('Gift collected!', `Đã thu thập ${this.collectedGifts}/${this.totalGifts} hộp quà`);

      if (this.collectedGifts >= this.totalGifts) {
        this.questStage = QUEST_STAGE.READY_TO_TURN_IN;
        this.questObjectiveEl.innerHTML =
          'Đã đủ <b>8/8 hộp quà</b>! Hãy quay về <b>NHÀ CỦA TÚ VÀ MINH</b> và nhấn <b>[E]</b>.';
        this.world.spawnBurst(this.snowman.root.position.clone().add(new THREE.Vector3(0, 1.5, 0)), 55);
        setTimeout(() => {
          this.showToast('MISSION COMPLETED!', 'Hãy mang quà về nhà của Tú và Minh!', 3600);
        }, 900);
      }
      return;
    }

    if (action.type === 'TURN_IN_GIFTS') {
      this.questStage = QUEST_STAGE.KEY_OBTAINED;
      this.keyBadgeEl.classList.remove('hidden');
      this.questObjectiveEl.innerHTML =
        'Tới dưới <b>Cây Thông Noel</b> mở hộp quà khổng lồ <b>A SPECIAL GIFT FOR YOU</b> bằng phím <b>[E]</b>!';

      if (this.world.questSignSprite) {
        this.world.questSignSprite.visible = false;
      }

      this.world.revealSecretChest();
      soundFX.playVictoryKey();
      this.showToast(
        'CONGRATULATIONS!',
        'You received a special golden key!',
        4000
      );
      return;
    }

    if (action.type === 'UNLOCK_SECRET_CHEST') {
      this.questStage = QUEST_STAGE.COMPLETED;
      this.interactPromptEl.classList.add('hidden');
      this.world.openSecretChest();
      soundFX.playChestUnlock();

      setTimeout(() => {
        this.albumController.openExperience();
      }, 1750);
    }
  }

  computeMoveDirectionFromCamera() {
    let forwardInput = 0;
    let rightInput = 0;

    if (this.keys.w) forwardInput += 1;
    if (this.keys.s) forwardInput -= 1;
    if (this.keys.d) rightInput += 1;
    if (this.keys.a) rightInput -= 1;

    if (forwardInput === 0 && rightInput === 0) {
      return new THREE.Vector3(0, 0, 0);
    }

    const forwardX = -Math.sin(this.cameraYaw);
    const forwardZ = -Math.cos(this.cameraYaw);

    const rightX = Math.cos(this.cameraYaw);
    const rightZ = -Math.sin(this.cameraYaw);

    return new THREE.Vector3(
      forwardX * forwardInput + rightX * rightInput,
      0,
      forwardZ * forwardInput + rightZ * rightInput
    );
  }

  updateCamera(dt) {
    const targetPos = this.computeDesiredCameraPosition();
    this.camera.position.lerp(targetPos, Math.min(1, dt * 10));

    const desiredLook = this.snowman.root.position.clone().add(new THREE.Vector3(0, 1.55, 0));
    this.cameraLookTarget.lerp(desiredLook, Math.min(1, dt * 14));
    this.camera.lookAt(this.cameraLookTarget);
  }

  animate() {
    requestAnimationFrame(() => this.animate());

    const dt = Math.min(this.clock.getDelta(), 0.05);
    const elapsed = this.clock.getElapsedTime();

    const moveDir = new THREE.Vector3(0, 0, 0);
    if (this.isGameStarted && !this.isModalOpen) {
      moveDir.copy(this.computeMoveDirectionFromCamera());
    }

    this.snowman.update(dt, moveDir, (x, z, r) => this.world.checkCollision(x, z, r));
    this.world.update(dt, elapsed);

    if (this.isGameStarted && !this.isModalOpen) {
      this.evaluateNearbyInteraction();
    }

    this.updateCamera(dt);
    this.renderer.render(this.scene, this.camera);
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new ChristmasGameApp();
});
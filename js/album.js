// js/album.js
// Điều khiển màn hình album 9 kỷ niệm + hiệu ứng tuyết rơi + bức thư cuối cùng

const MEMORIES = [
  {
    src: 'assets/memories/1.jpg',
    caption: 'Khoảnh khắc đầu tiên khiến Minh nhớ mãi không quên...'
  },
  {
    src: 'assets/memories/2.jpg',
    caption: 'Nụ cười của Tú luôn làm mọi ngày trở nên nhẹ nhàng hơn.'
  },
  {
    src: 'assets/memories/3.jpg',
    caption: 'Một góc nhỏ bình yên mà Minh luôn muốn giữ gìn.'
  },
  {
    src: 'assets/memories/4.jpg',
    caption: 'Mỗi kỷ niệm đi qua đều là một món quà quý giá.'
  },
  {
    src: 'assets/memories/5.jpg',
    caption: 'Dù bận rộn đến đâu, nghĩ đến Tú vẫn thấy ấm áp.'
  },
  {
    src: 'assets/memories/6.jpg',
    caption: 'Mong mọi ngày của Tú đều rạng rỡ như thế này.'
  },
  {
    src: 'assets/memories/7.jpg',
    caption: 'Những điều giản dị nhất đôi khi lại đẹp nhất.'
  },
  {
    src: 'assets/memories/8.jpg',
    caption: 'Cảm ơn Tú vì đã là một phần thật đẹp trong thế giới của Minh.'
  },
  {
    src: 'assets/memories/9.jpg',
    caption: 'Và đây là lời chúc Giáng Sinh Minh muốn gửi riêng cho Tú...'
  }
];

export class MemoryAlbumController {
  constructor(onFinishCallback) {
    this.onFinishCallback = onFinishCallback;

    this.overlay = document.getElementById('album-overlay');
    this.introBanner = document.getElementById('album-intro-banner');
    this.stage = document.getElementById('album-stage');
    this.frameCard = document.getElementById('photo-frame-card');
    this.photoImg = document.getElementById('album-photo');
    this.pageIndicator = document.getElementById('photo-page-indicator');
    this.captionEl = document.getElementById('photo-caption');
    this.letterStage = document.getElementById('final-letter-stage');

    this.btnReplay = document.getElementById('btn-replay-album');
    this.btnBackWorld = document.getElementById('btn-back-world');

    this.timers = [];
    this.currentIndex = 0;
    this.snowRunning = false;

    this.bindButtons();
    this.initAlbumSnow();
  }

  clearAllTimers() {
    for (const t of this.timers) {
      clearTimeout(t);
    }
    this.timers = [];
  }

  bindButtons() {
    if (this.btnReplay) {
      this.btnReplay.addEventListener('click', () => {
        this.openExperience();
      });
    }

    if (this.btnBackWorld) {
      this.btnBackWorld.addEventListener('click', () => {
        this.closeExperience();
      });
    }
  }

  openExperience() {
    this.clearAllTimers();
    this.currentIndex = 0;

    if (!this.overlay) return;
    this.overlay.classList.remove('hidden');
    if (this.letterStage) this.letterStage.classList.add('hidden');
    if (this.stage) this.stage.classList.add('hidden');
    if (this.frameCard) this.frameCard.classList.remove('visible');

    if (this.introBanner) {
      this.introBanner.classList.remove('hidden');
    }

    this.snowRunning = true;
    this.renderSnowFrame();

    const t1 = setTimeout(() => {
      if (this.introBanner) this.introBanner.classList.add('hidden');
      if (this.stage) this.stage.classList.remove('hidden');
      this.showSlide(0);
    }, 2400);

    this.timers.push(t1);
  }

  showSlide(index) {
    if (index >= MEMORIES.length) {
      this.showFinalLetter();
      return;
    }

    this.currentIndex = index;
    const item = MEMORIES[index];

    if (this.frameCard) {
      this.frameCard.classList.remove('visible');
    }

    const switchTimer = setTimeout(() => {
      if (this.photoImg) {
        this.photoImg.src = item.src;
      }
      if (this.pageIndicator) {
        this.pageIndicator.textContent = `Trang ${index + 1} / ${MEMORIES.length}`;
      }
      if (this.captionEl) {
        this.captionEl.textContent = item.caption;
      }

      if (this.frameCard) {
        void this.frameCard.offsetWidth;
        this.frameCard.classList.add('visible');
      }

      const nextTimer = setTimeout(() => {
        this.showSlide(index + 1);
      }, 3600);

      this.timers.push(nextTimer);
    }, 280);

    this.timers.push(switchTimer);
  }

  showFinalLetter() {
    if (this.frameCard) {
      this.frameCard.classList.remove('visible');
    }

    const t = setTimeout(() => {
      if (this.stage) this.stage.classList.add('hidden');
      if (this.letterStage) this.letterStage.classList.remove('hidden');
    }, 350);

    this.timers.push(t);
  }

  closeExperience() {
    this.clearAllTimers();
    this.snowRunning = false;
    if (this.overlay) {
      this.overlay.classList.add('hidden');
    }
    if (typeof this.onFinishCallback === 'function') {
      this.onFinishCallback();
    }
  }

  initAlbumSnow() {
    const canvas = document.getElementById('album-snow-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    this.flakes = Array.from({ length: 90 }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      r: 1.5 + Math.random() * 3,
      vy: 0.9 + Math.random() * 1.6,
      vx: (Math.random() - 0.5) * 0.7,
      alpha: 0.35 + Math.random() * 0.65
    }));

    this.snowCtx = ctx;
    this.snowCanvas = canvas;
  }

  renderSnowFrame() {
    if (!this.snowRunning || !this.snowCtx || !this.snowCanvas) return;
    const ctx = this.snowCtx;
    const canvas = this.snowCanvas;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const f of this.flakes) {
      f.y += f.vy;
      f.x += f.vx;
      if (f.y > canvas.height) {
        f.y = -8;
        f.x = Math.random() * canvas.width;
      }
      if (f.x < 0) f.x = canvas.width;
      if (f.x > canvas.width) f.x = 0;

      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 255, 255, ${f.alpha})`;
      ctx.fill();
    }

    requestAnimationFrame(() => this.renderSnowFrame());
  }
}
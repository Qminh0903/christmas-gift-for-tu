// js/album.js
// Hệ thống trình chiếu 9 bức ảnh kỷ niệm gốc của Tú, hiệu ứng tuyết & ngôi sao, lời chúc và nút tương tác

const MEMORY_SLIDES = [
  {
    src: './assets/memories/1.jpg',
    caption: 'Khoảnh khắc dịu dàng đầu tiên trong cuốn sổ kỷ niệm của Tú ✨',
    enterClass: 'transition-enter-fade'
  },
  {
    src: './assets/memories/2.jpg',
    caption: 'Nắng gió dịu êm bên khung cảnh bình yên khiến lòng nhẹ tênh 🌿',
    enterClass: 'transition-enter-page'
  },
  {
    src: './assets/memories/3.jpg',
    caption: 'Đội nón xinh giữa ngày xanh, đáng yêu đến mức làm người ta nhớ mãi 👒',
    enterClass: 'transition-enter-zoom'
  },
  {
    src: './assets/memories/4.jpg',
    caption: 'Một góc hồ, một cơn gió nhẹ và nụ cười dịu dàng của Tú 💙',
    enterClass: 'transition-enter-page'
  },
  {
    src: './assets/memories/5.jpg',
    caption: 'Chiếc váy đỏ rực rỡ giữa sân trường — rạng rỡ như ánh nắng 🌹',
    enterClass: 'transition-enter-fade'
  },
  {
    src: './assets/memories/6.jpg',
    caption: 'Khoảnh khắc nghỉ ngơi dịu êm, nhìn thôi đã thấy ấm lòng ☁️',
    enterClass: 'transition-enter-zoom'
  },
  {
    src: './assets/memories/7.jpg',
    caption: 'Những phút giây nhí nhảnh, dễ thương hết phần người khác 🐣',
    enterClass: 'transition-enter-page'
  },
  {
    src: './assets/memories/8.jpg',
    caption: 'Vẫn là Tú đáng yêu theo cách riêng làm trái tim Minh rung động ❤️',
    enterClass: 'transition-enter-fade'
  },
  {
    src: './assets/memories/9.jpg',
    caption: 'Ánh mắt sau cặp kính tròn ấm áp — món quà đẹp nhất của mùa đông này 🌟',
    enterClass: 'transition-enter-zoom'
  }
];

export class MemoryAlbumController {
  constructor(onReturnToWorld) {
    this.onReturnToWorld = onReturnToWorld;

    this.overlayEl = document.getElementById('album-overlay');
    this.introBannerEl = document.getElementById('album-intro-banner');
    this.stageEl = document.getElementById('album-stage');
    this.frameCardEl = document.getElementById('photo-frame-card');
    this.photoImgEl = document.getElementById('album-photo');
    this.pageIndicatorEl = document.getElementById('photo-page-indicator');
    this.captionEl = document.getElementById('photo-caption');
    this.finalLetterEl = document.getElementById('final-letter-stage');
    this.snowCanvas = document.getElementById('album-snow-canvas');

    this.btnReplay = document.getElementById('btn-replay-album');
    this.btnBackWorld = document.getElementById('btn-back-world');

    this.currentIndex = 0;
    this.isPlaying = false;
    this.timers = [];
    this.snowAnimId = null;
    this.starburstParticles = [];

    this.bindEvents();
    this.startSnowAndStarsCanvas();
  }

  bindEvents() {
    this.btnReplay.addEventListener('click', () => {
      this.clearTimers();
      this.finalLetterEl.classList.add('hidden');
      this.playSlideshow();
    });

    this.btnBackWorld.addEventListener('click', () => {
      this.closeAlbum();
      if (typeof this.onReturnToWorld === 'function') {
        this.onReturnToWorld();
      }
    });
  }

  clearTimers() {
    this.timers.forEach((id) => clearTimeout(id));
    this.timers = [];
  }

  schedule(fn, delayMs) {
    const id = setTimeout(fn, delayMs);
    this.timers.push(id);
    return id;
  }

  openExperience() {
    this.clearTimers();
    this.overlayEl.classList.remove('hidden');
    this.stageEl.classList.add('hidden');
    this.finalLetterEl.classList.add('hidden');
    this.introBannerEl.classList.remove('hidden');

    this.introBannerEl.style.animation = 'none';
    void this.introBannerEl.offsetWidth;
    this.introBannerEl.style.animation = 'introBannerAnim 3.2s ease forwards';

    this.schedule(() => {
      this.introBannerEl.classList.add('hidden');
      this.playSlideshow();
    }, 3150);
  }

  closeAlbum() {
    this.clearTimers();
    this.isPlaying = false;
    this.overlayEl.classList.add('hidden');
  }

  playSlideshow() {
    this.isPlaying = true;
    this.currentIndex = 0;
    this.stageEl.classList.remove('hidden');
    this.showSlide(0);
  }

  showSlide(index) {
    if (!this.isPlaying) return;

    if (index >= MEMORY_SLIDES.length) {
      this.finishAlbumToStars();
      return;
    }

    const slide = MEMORY_SLIDES[index];
    this.pageIndicatorEl.textContent = `Kỷ niệm ${index + 1} / ${MEMORY_SLIDES.length}`;
    this.captionEl.textContent = slide.caption;

    this.frameCardEl.className = 'photo-frame-card ' + slide.enterClass;
    this.photoImgEl.src = slide.src;

    this.schedule(() => {
      this.frameCardEl.classList.remove(slide.enterClass);
      this.frameCardEl.classList.add('transition-active');
    }, 60);

    this.schedule(() => {
      this.frameCardEl.classList.remove('transition-active');
      this.frameCardEl.classList.add('transition-exit-snow');
    }, 4250);

    this.schedule(() => {
      this.showSlide(index + 1);
    }, 5100);
  }

  finishAlbumToStars() {
    this.isPlaying = false;
    this.frameCardEl.className = 'photo-frame-card transition-shrink-stars';
    this.triggerStarburst();

    this.schedule(() => {
      this.stageEl.classList.add('hidden');
      this.finalLetterEl.classList.remove('hidden');
    }, 1350);
  }

  triggerStarburst() {
    const cx = this.snowCanvas.width / 2;
    const cy = this.snowCanvas.height / 2;
    for (let i = 0; i < 65; i++) {
      const angle = (Math.PI * 2 * i) / 65 + (Math.random() - 0.5) * 0.2;
      const speed = 2.5 + Math.random() * 7.5;
      this.starburstParticles.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 3 + Math.random() * 5,
        alpha: 1,
        color: i % 2 === 0 ? '#ffd166' : '#fff3b0'
      });
    }
  }

  startSnowAndStarsCanvas() {
    const ctx = this.snowCanvas.getContext('2d');
    const resize = () => {
      this.snowCanvas.width = window.innerWidth;
      this.snowCanvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const flakes = Array.from({ length: 95 }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      r: 1.5 + Math.random() * 3.5,
      vy: 0.7 + Math.random() * 1.4,
      vx: (Math.random() - 0.5) * 0.6,
      alpha: 0.35 + Math.random() * 0.65
    }));

    const render = () => {
      ctx.clearRect(0, 0, this.snowCanvas.width, this.snowCanvas.height);

      for (const f of flakes) {
        f.y += f.vy;
        f.x += f.vx + Math.sin(f.y * 0.015) * 0.3;
        if (f.y > this.snowCanvas.height) {
          f.y = -10;
          f.x = Math.random() * this.snowCanvas.width;
        }
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 250, 240, ${f.alpha})`;
        ctx.fill();
      }

      for (let i = this.starburstParticles.length - 1; i >= 0; i--) {
        const p = this.starburstParticles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.96;
        p.vy *= 0.96;
        p.alpha -= 0.018;

        if (p.alpha <= 0) {
          this.starburstParticles.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.fillStyle = p.color;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.alpha * 6);
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
        ctx.restore();
      }

      this.snowAnimId = requestAnimationFrame(render);
    };

    render();
  }
}
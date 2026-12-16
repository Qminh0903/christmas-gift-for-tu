// js/album.js
// Điều khiển màn hình album 11 kỷ niệm + hiệu ứng tuyết rơi + bức thư cuối cùng

export class MemoryAlbum {
  constructor(sound, onBackToWorld) {
    this.sound = sound;
    this.onBackToWorld = onBackToWorld;

    this.overlayEl = document.getElementById('album-overlay');
    this.introEl = document.getElementById('album-intro');
    this.stageEl = document.getElementById('album-stage');
    this.letterEl = document.getElementById('final-letter-stage');

    this.photoEl = document.getElementById('album-photo');
    this.captionEl = document.getElementById('album-caption');
    this.progressEl = document.getElementById('album-progress');

    this.btnReplay = document.getElementById('btn-replay-album');
    this.btnBackWorld = document.getElementById('btn-back-world');

    // Đủ 11 ảnh trong assets/memories (1.jpg -> 9.jpg, 10.png, 11.png)
    this.memories = [
      { src: 'assets/memories/1.jpg', caption: 'Khoảnh khắc đầu tiên đáng nhớ của Tú và Minh' },
      { src: 'assets/memories/2.jpg', caption: 'Nụ cười của Tú làm bừng sáng cả mùa đông' },
      { src: 'assets/memories/3.jpg', caption: 'Những giây phút bình yên bên nhau' },
      { src: 'assets/memories/4.jpg', caption: 'Mỗi tấm ảnh là một kỷ niệm Minh trân trọng' },
      { src: 'assets/memories/5.jpg', caption: 'Cảm ơn Tú đã đến và mang theo yêu thương' },
      { src: 'assets/memories/6.jpg', caption: 'Thanh xuân rực rỡ nhất vì có Tú' },
      { src: 'assets/memories/7.jpg', caption: 'Cùng nhau lưu giữ thật nhiều mùa lễ hội' },
      { src: 'assets/memories/8.jpg', caption: 'Mãi thương Tú thật nhiều — Giáng Sinh ấm áp nhé!' },
      { src: 'assets/memories/9.jpg', caption: 'Giáng sinh an lành bên nhau' },
      { src: 'assets/memories/10.png', caption: 'kỉ niệm 1 tháng yêu nhau' },
      { src: 'assets/memories/11.png', caption: 'vk minh' }
    ];

    this.timers = [];
    this.currentIndex = 0;
    this.isPlaying = false;

    this.bindEvents();
    this.initSnowCanvas();
  }

  clearTimers() {
    this.timers.forEach(id => clearTimeout(id));
    this.timers = [];
    this.isPlaying = false;
  }

  bindEvents() {
    if (this.btnReplay) {
      this.btnReplay.addEventListener('click', () => {
        this.playSequence();
      });
    }

    if (this.btnBackWorld) {
      this.btnBackWorld.addEventListener('click', () => {
        this.close();
      });
    }
  }

  open() {
    if (!this.overlayEl) return;
    this.overlayEl.classList.remove('hidden');
    this.playSequence();
  }

  close() {
    this.clearTimers();
    if (this.overlayEl) {
      this.overlayEl.classList.add('hidden');
    }
    if (typeof this.onBackToWorld === 'function') {
      this.onBackToWorld();
    }
  }

  playSequence() {
    this.clearTimers();
    this.isPlaying = true;
    this.currentIndex = 0;

    if (this.introEl) this.introEl.classList.remove('hidden');
    if (this.stageEl) this.stageEl.classList.add('hidden');
    if (this.letterEl) this.letterEl.classList.add('hidden');

    if (this.photoEl) {
      this.photoEl.classList.remove(
        'photo-anim-fade',
        'photo-anim-zoom',
        'photo-anim-slide',
        'photo-shrink-star'
      );
    }

    // Tạo danh sách thứ tự tuần tự 0..10 không trùng lặp
    const orderedQueue = this.memories.map((_, idx) => idx);

    const tIntro = setTimeout(() => {
      if (!this.isPlaying) return;
      if (this.introEl) this.introEl.classList.add('hidden');
      if (this.stageEl) this.stageEl.classList.remove('hidden');
      this.showSlideAt(orderedQueue, 0);
    }, 2200);

    this.timers.push(tIntro);
  }

  showSlideAt(queue, index) {
    if (!this.isPlaying) return;

    this.currentIndex = index;

    if (index >= queue.length) {
      // Thu nhỏ thành ngôi sao rồi hiện lời chúc cuối cùng trong #final-letter-stage
      if (this.photoEl) {
        this.photoEl.classList.remove('photo-anim-fade', 'photo-anim-zoom', 'photo-anim-slide');
        this.photoEl.classList.add('photo-shrink-star');
      }

      const tEnd = setTimeout(() => {
        if (!this.isPlaying) return;
        if (this.stageEl) this.stageEl.classList.add('hidden');
        if (this.letterEl) this.letterEl.classList.remove('hidden');
        this.isPlaying = false;
      }, 900);

      this.timers.push(tEnd);
      return;
    }

    const memIndex = queue[index];
    const item = this.memories[memIndex];

    if (this.photoEl) {
      this.photoEl.classList.remove(
        'photo-anim-fade',
        'photo-anim-zoom',
        'photo-anim-slide',
        'photo-shrink-star'
      );
      void this.photoEl.offsetWidth;
      const animClasses = ['photo-anim-fade', 'photo-anim-zoom', 'photo-anim-slide'];
      this.photoEl.classList.add(animClasses[index % animClasses.length]);
      this.photoEl.src = item.src;
    }

    if (this.captionEl) {
      this.captionEl.textContent = item.caption;
    }

    if (this.progressEl) {
      this.progressEl.textContent = `${index + 1} / ${queue.length}`;
    }

    // Hiển thị mỗi ảnh ~3.8 giây
    const tNext = setTimeout(() => {
      this.showSlideAt(queue, index + 1);
    }, 3800);

    this.timers.push(tNext);
  }

  initSnowCanvas() {
    const canvas = document.getElementById('snow-canvas-album');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const flakes = Array.from({ length: 90 }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      r: 1.5 + Math.random() * 3,
      s: 0.8 + Math.random() * 1.6
    }));

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
      flakes.forEach(f => {
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
        f.y += f.s;
        f.x += Math.sin(f.y * 0.01) * 0.5;
        if (f.y > canvas.height) {
          f.y = -10;
          f.x = Math.random() * canvas.width;
        }
      });
      requestAnimationFrame(draw);
    };
    draw();
  }
}
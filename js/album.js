export class MemoryAlbum {
  constructor(sound, onBackToWorld) {
    this.sound = sound;
    this.onBackToWorld = onBackToWorld;

    this.overlay = document.getElementById('album-overlay');
    this.introEl = document.getElementById('album-intro');
    this.stageEl = document.getElementById('album-stage');
    this.letterEl = document.getElementById('final-letter-stage');

    this.photoEl = document.getElementById('album-photo');
    this.captionEl = document.getElementById('album-caption');
    this.progressEl = document.getElementById('album-progress');

    // Sử dụng đúng 8 bức ảnh trong assets/memories/1.jpg -> 8.jpg, không trùng lặp
    this.memories = [
      { src: 'assets/memories/1.jpg', caption: 'Khoảnh khắc đầu tiên đáng nhớ của Tú và Minh' },
      { src: 'assets/memories/2.jpg', caption: 'Nụ cười của Tú làm bừng sáng cả mùa đông' },
      { src: 'assets/memories/3.jpg', caption: 'Những giây phút bình yên bên nhau' },
      { src: 'assets/memories/4.jpg', caption: 'Mỗi tấm ảnh là một kỷ niệm Minh trân trọng' },
      { src: 'assets/memories/5.jpg', caption: 'Cảm ơn Tú đã đến và mang theo yêu thương' },
      { src: 'assets/memories/6.jpg', caption: 'Thanh xuân rực rỡ nhất vì có Tú' },
      { src: 'assets/memories/7.jpg', caption: 'Cùng nhau lưu giữ thật nhiều mùa lễ hội' },
      { src: 'assets/memories/8.jpg', caption: 'Mãi thương Tú thật nhiều — Giáng Sinh ấm áp nhé!' }
    ];

    this.timers = [];
    this.isPlaying = false;

    this.bindEvents();
    this.initSnowCanvas();
  }

  bindEvents() {
    document.getElementById('btn-replay-album').addEventListener('click', () => {
      this.playSequence();
    });

    document.getElementById('btn-back-world').addEventListener('click', () => {
      this.clearTimers();
      this.overlay.classList.add('hidden');
      if (this.onBackToWorld) this.onBackToWorld();
    });
  }

  clearTimers() {
    this.timers.forEach(id => clearTimeout(id));
    this.timers = [];
    this.isPlaying = false;
  }

  open() {
    this.overlay.classList.remove('hidden');
    this.playSequence();
  }

  playSequence() {
    this.clearTimers();
    this.isPlaying = true;

    this.introEl.classList.remove('hidden');
    this.stageEl.classList.add('hidden');
    this.letterEl.classList.add('hidden');

    // Tạo danh sách thứ tự tuần tự 0..7 không trùng lặp
    const orderedQueue = this.memories.map((_, idx) => idx);

    const tIntro = setTimeout(() => {
      this.introEl.classList.add('hidden');
      this.stageEl.classList.remove('hidden');
      this.showSlideAt(orderedQueue, 0);
    }, 2200);
    this.timers.push(tIntro);
  }

  showSlideAt(queue, index) {
    if (!this.isPlaying) return;

    if (index >= queue.length) {
      // Thu nhỏ thành ngôi sao rồi hiện lời chúc cuối cùng
      this.photoEl.classList.remove('photo-anim-fade', 'photo-anim-zoom', 'photo-anim-slide');
      this.photoEl.classList.add('photo-shrink-star');

      const tEnd = setTimeout(() => {
        this.stageEl.classList.add('hidden');
        this.letterEl.classList.remove('hidden');
        this.isPlaying = false;
      }, 900);
      this.timers.push(tEnd);
      return;
    }

    const memIndex = queue[index];
    const item = this.memories[memIndex];

    this.photoEl.classList.remove('photo-anim-fade', 'photo-anim-zoom', 'photo-anim-slide', 'photo-shrink-star');
    void this.photoEl.offsetWidth;

    const animClasses = ['photo-anim-fade', 'photo-anim-zoom', 'photo-anim-slide'];
    this.photoEl.classList.add(animClasses[index % animClasses.length]);
    this.photoEl.src = item.src;
    this.captionEl.textContent = item.caption;
    this.progressEl.textContent = `${index + 1} / ${queue.length}`;

    // Hiển thị mỗi ảnh ~3.8 giây
    const tNext = setTimeout(() => {
      this.showSlideAt(queue, index + 1);
    }, 3800);
    this.timers.push(tNext);
  }

  initSnowCanvas() {
    const canvas = document.getElementById('snow-canvas-album');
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
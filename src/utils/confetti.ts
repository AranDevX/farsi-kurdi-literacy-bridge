interface Particle {
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
  vx: number;
  vy: number;
  rot: number;
  vRot: number;
}

let particles: Particle[] = [];
let running = false;

function animateConfetti(): void {
  const canvas = document.getElementById('confettiCanvas') as HTMLCanvasElement | null;
  if (!canvas) {
    running = false;
    return;
  }
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    running = false;
    return;
  }

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  particles.forEach((p) => {
    p.x += p.vx;
    p.y += p.vy;
    p.rot += p.vRot;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate((p.rot * Math.PI) / 180);
    ctx.fillStyle = p.color;
    ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
    ctx.restore();
  });

  particles = particles.filter((p) => p.y < canvas.height + 40);
  if (particles.length > 0) {
    window.requestAnimationFrame(animateConfetti);
  } else {
    running = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  }
}

export function fireConfetti(): void {
  const canvas = document.getElementById('confettiCanvas') as HTMLCanvasElement | null;
  if (!canvas) return;
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  const colors = ['#f59e0b', '#ef4444', '#3b82f6', '#10b981', '#ec4899'];
  for (let i = 0; i < 70; i++) {
    particles.push({
      x: Math.random() * canvas.width,
      y: -20 - Math.random() * 100,
      w: 7 + Math.random() * 5,
      h: 10 + Math.random() * 5,
      color: colors[Math.floor(Math.random() * colors.length)],
      vx: (Math.random() - 0.5) * 4,
      vy: 2.5 + Math.random() * 4,
      rot: Math.random() * 360,
      vRot: (Math.random() - 0.5) * 10,
    });
  }
  if (!running) {
    running = true;
    animateConfetti();
  }
}

(() => {
  const canvas = document.getElementById('constellation');
  const ctx = canvas.getContext('2d');
  const settingsPanel = document.getElementById('settings');

  const speedRange = document.getElementById('speed');
  const speedNumber = document.getElementById('speedNumber');
  const countRange = document.getElementById('count');
  const countNumber = document.getElementById('countNumber');
  const opacityRange = document.getElementById('opacity');
  const opacityNumber = document.getElementById('opacityNumber');

  const MIN_DOTS = 30;
  const MAX_DOTS = 300;
  const MIN_SPEED = 0.2;
  const MAX_SPEED = 3;
  const MIN_OPACITY = 0.2;
  const MAX_OPACITY = 1;
  const MAX_DISTANCE = 120;
  const MAX_CONNECTIONS = 6;

  const DEFAULTS = {
    speed: 1,
    count: 140,
    opacity: 0.75,
  };

  let width = 0;
  let height = 0;
  let dpr = 1;

  const particles = [];
  let config = loadSettings();
  let menuOpen = false;

  function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
  }

  function safeParse(value, fallback) {
    const number = Number.parseFloat(value);
    return Number.isFinite(number) ? number : fallback;
  }

  function loadSettings() {
    try {
      const raw = localStorage.getItem('constellationSettings');
      if (!raw) {
        return { ...DEFAULTS };
      }
      const parsed = JSON.parse(raw);
      return {
        speed: clamp(safeParse(parsed.speed, DEFAULTS.speed), MIN_SPEED, MAX_SPEED),
        count: clamp(Math.round(safeParse(parsed.count, DEFAULTS.count)), MIN_DOTS, MAX_DOTS),
        opacity: clamp(safeParse(parsed.opacity, DEFAULTS.opacity), MIN_OPACITY, MAX_OPACITY),
      };
    } catch (error) {
      return { ...DEFAULTS };
    }
  }

  function saveSettings() {
    try {
      localStorage.setItem('constellationSettings', JSON.stringify(config));
    } catch (error) {
      // Ignore storage failures and keep running with defaults.
    }
  }

  function resizeCanvas() {
    dpr = window.devicePixelRatio || 1;
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function createParticle() {
    const angle = Math.random() * Math.PI * 2;
    const speed = 0.2 + Math.random() * 0.6;
    return {
      x: Math.random() * width,
      y: Math.random() * height,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius: 0.8 + Math.random() * 1.5,
    };
  }

  function setParticleCount(count) {
    const clamped = clamp(Math.round(count), MIN_DOTS, MAX_DOTS);
    if (clamped > particles.length) {
      const toAdd = clamped - particles.length;
      for (let i = 0; i < toAdd; i += 1) {
        particles.push(createParticle());
      }
    } else if (clamped < particles.length) {
      particles.splice(clamped, particles.length - clamped);
    }
    config.count = clamped;
  }

  function updateParticles() {
    const speed = config.speed;
    for (const particle of particles) {
      particle.x += particle.vx * speed;
      particle.y += particle.vy * speed;

      if (particle.x < -particle.radius) {
        particle.x = width + particle.radius;
      } else if (particle.x > width + particle.radius) {
        particle.x = -particle.radius;
      }

      if (particle.y < -particle.radius) {
        particle.y = height + particle.radius;
      } else if (particle.y > height + particle.radius) {
        particle.y = -particle.radius;
      }
    }
  }

  function buildGrid() {
    const grid = new Map();
    const cellSize = MAX_DISTANCE;
    for (let i = 0; i < particles.length; i += 1) {
      const particle = particles[i];
      const cellX = Math.floor(particle.x / cellSize);
      const cellY = Math.floor(particle.y / cellSize);
      const key = `${cellX},${cellY}`;
      if (!grid.has(key)) {
        grid.set(key, []);
      }
      grid.get(key).push(i);
    }
    return { grid, cellSize };
  }

  function drawConnections() {
    const { grid, cellSize } = buildGrid();
    const maxDistanceSq = MAX_DISTANCE * MAX_DISTANCE;
    const baseAlpha = clamp(config.opacity * 0.35, 0, 1);

    ctx.lineWidth = 1;

    for (let i = 0; i < particles.length; i += 1) {
      const particle = particles[i];
      const cellX = Math.floor(particle.x / cellSize);
      const cellY = Math.floor(particle.y / cellSize);
      let connections = 0;

      for (let offsetX = -1; offsetX <= 1; offsetX += 1) {
        for (let offsetY = -1; offsetY <= 1; offsetY += 1) {
          const key = `${cellX + offsetX},${cellY + offsetY}`;
          const bucket = grid.get(key);
          if (!bucket) {
            continue;
          }

          for (const j of bucket) {
            if (j <= i) {
              continue;
            }
            const other = particles[j];
            const dx = particle.x - other.x;
            const dy = particle.y - other.y;
            const distanceSq = dx * dx + dy * dy;
            if (distanceSq <= maxDistanceSq) {
              const distance = Math.sqrt(distanceSq);
              const fade = 1 - distance / MAX_DISTANCE;
              const alpha = baseAlpha * fade;
              ctx.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
              ctx.beginPath();
              ctx.moveTo(particle.x, particle.y);
              ctx.lineTo(other.x, other.y);
              ctx.stroke();
              connections += 1;
              if (connections >= MAX_CONNECTIONS) {
                break;
              }
            }
          }

          if (connections >= MAX_CONNECTIONS) {
            break;
          }
        }

        if (connections >= MAX_CONNECTIONS) {
          break;
        }
      }
    }

  }

  function drawParticles() {
    const dotAlpha = clamp(config.opacity, 0, 1);
    ctx.fillStyle = `rgba(255, 255, 255, ${dotAlpha})`;
    ctx.beginPath();
    for (const particle of particles) {
      ctx.moveTo(particle.x + particle.radius, particle.y);
      ctx.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
    }
    ctx.fill();
  }

  function render() {
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, width, height);

    updateParticles();
    drawConnections();
    drawParticles();

    requestAnimationFrame(render);
  }

  function syncControl(rangeEl, numberEl, value) {
    rangeEl.value = String(value);
    numberEl.value = String(value);
  }

  function setupControls() {
    speedRange.min = String(MIN_SPEED);
    speedRange.max = String(MAX_SPEED);
    speedRange.step = '0.1';
    speedNumber.min = String(MIN_SPEED);
    speedNumber.max = String(MAX_SPEED);
    speedNumber.step = '0.1';

    countRange.min = String(MIN_DOTS);
    countRange.max = String(MAX_DOTS);
    countRange.step = '5';
    countNumber.min = String(MIN_DOTS);
    countNumber.max = String(MAX_DOTS);
    countNumber.step = '1';

    opacityRange.min = String(MIN_OPACITY);
    opacityRange.max = String(MAX_OPACITY);
    opacityRange.step = '0.05';
    opacityNumber.min = String(MIN_OPACITY);
    opacityNumber.max = String(MAX_OPACITY);
    opacityNumber.step = '0.05';

    syncControl(speedRange, speedNumber, config.speed);
    syncControl(countRange, countNumber, config.count);
    syncControl(opacityRange, opacityNumber, config.opacity);

    speedRange.addEventListener('input', () => {
      const value = clamp(safeParse(speedRange.value, config.speed), MIN_SPEED, MAX_SPEED);
      config.speed = value;
      syncControl(speedRange, speedNumber, value);
      saveSettings();
    });

    speedNumber.addEventListener('input', () => {
      const value = clamp(safeParse(speedNumber.value, config.speed), MIN_SPEED, MAX_SPEED);
      config.speed = value;
      syncControl(speedRange, speedNumber, value);
      saveSettings();
    });

    countRange.addEventListener('input', () => {
      const value = clamp(safeParse(countRange.value, config.count), MIN_DOTS, MAX_DOTS);
      setParticleCount(value);
      syncControl(countRange, countNumber, config.count);
      saveSettings();
    });

    countNumber.addEventListener('input', () => {
      const value = clamp(safeParse(countNumber.value, config.count), MIN_DOTS, MAX_DOTS);
      setParticleCount(value);
      syncControl(countRange, countNumber, config.count);
      saveSettings();
    });

    opacityRange.addEventListener('input', () => {
      const value = clamp(safeParse(opacityRange.value, config.opacity), MIN_OPACITY, MAX_OPACITY);
      config.opacity = value;
      syncControl(opacityRange, opacityNumber, value);
      saveSettings();
    });

    opacityNumber.addEventListener('input', () => {
      const value = clamp(safeParse(opacityNumber.value, config.opacity), MIN_OPACITY, MAX_OPACITY);
      config.opacity = value;
      syncControl(opacityRange, opacityNumber, value);
      saveSettings();
    });
  }

  function setMenuState(open) {
    menuOpen = open;
    settingsPanel.classList.toggle('is-hidden', !open);
    settingsPanel.setAttribute('aria-hidden', String(!open));
  }

  function isTypingTarget(event) {
    const target = event.target;
    const active = document.activeElement;
    const element = active || target;
    if (!element) {
      return false;
    }
    const tagName = element.tagName;
    return (
      tagName === 'INPUT' ||
      tagName === 'TEXTAREA' ||
      tagName === 'SELECT' ||
      element.isContentEditable
    );
  }

  function setupMenuToggle() {
    document.addEventListener('keydown', (event) => {
      if (event.key.toLowerCase() !== 'm') {
        return;
      }
      if (isTypingTarget(event)) {
        return;
      }
      event.preventDefault();
      setMenuState(!menuOpen);
    });
  }

  function init() {
    resizeCanvas();
    setParticleCount(config.count);
    setupControls();
    setupMenuToggle();
    setMenuState(false);
    window.addEventListener('resize', resizeCanvas);
    requestAnimationFrame(render);
  }

  init();
})();

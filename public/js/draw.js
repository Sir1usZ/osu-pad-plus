(() => {
  const canvas = document.getElementById('draw-canvas');
  const ctx = canvas.getContext('2d');
  const clearBtn = document.getElementById('clearBtn');
  const toggleBtn = document.getElementById('toggleMode');
  const statusHint = document.getElementById('statusHint');

  let drawing = false;
  let drawingModeRemote = false; // false = drawing on canvas, true = touchpad mode
  let lastX = 0, lastY = 0;

  let ws = null;

  function connectWebSocket() {
    const origin = location.origin || 'http://localhost';
    // Convert HTTP to WS for same-origin connection
    const wsUrl = origin.replace(/^http/, 'ws') + '/ws';
    ws = new WebSocket(wsUrl);
    ws.onopen = () => {
      // Identify as pad
      ws.send(JSON.stringify({ role: 'pad' }));
    };
    ws.onmessage = (e) => {
      // Optional: handle server messages (e.g., ready)
    };
    ws.onclose = () => {
      // Try reconnect after a moment
      setTimeout(connectWebSocket, 1000);
    };
    ws.onerror = () => {
      ws.close();
    };
  }

  // Resize canvas to device pixel ratio for crisp drawing
  function resize() {
    const ratio = Math.max(window.devicePixelRatio || 1, 1);
    const w = Math.max(window.innerWidth, 320);
    const h = Math.max(window.innerHeight - (document.querySelector('header')?.offsetHeight || 0), 320);
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    // Reset transform to avoid compounding scales and apply a fresh scale
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    canvas.width = Math.floor(w * ratio);
    canvas.height = Math.floor(h * ratio);
    ctx.scale(ratio, ratio);
    // Fill with white background for visibility
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
  }

  function getPos(evt) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (evt.clientX - rect.left),
      y: (evt.clientY - rect.top)
    };
  }

  function startDraw(evt) {
    // Only start if the input is pen, finger, or mouse.
    if (evt.pointerType === 'pen' || evt.pointerType === 'mouse' || evt.pointerType === 'touch') {
      const p = getPos(evt);
      if (drawingModeRemote) {
        // Remote mode: signal press to desktop and do not draw locally
        if (ws && ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: 'press', button: 'left' }));
        }
        lastX = p.x;
        lastY = p.y;
      } else {
        // Local drawing mode
        drawing = true;
        lastX = p.x;
        lastY = p.y;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        // Default color and initial width
        ctx.strokeStyle = '#111';
        ctx.lineWidth = (evt.pressure && evt.pressure > 0) ? Math.max(1, evt.pressure * 6) : 2;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
      }
      evt.preventDefault();
    }
  }

  function draw(evt) {
    if (drawingModeRemote) {
      // Remote mode: send movement deltas
      if (ws && ws.readyState === WebSocket.OPEN) {
        const p = getPos(evt);
        const dx = p.x - lastX;
        const dy = p.y - lastY;
        ws.send(JSON.stringify({ type: 'move', dx, dy, pressure: evt.pressure }));
        lastX = p.x;
        lastY = p.y;
      }
      evt.preventDefault();
      return;
    }
    // Local drawing mode
    if (!drawing) return;
    const p = getPos(evt);
    // If pressure data available, adjust width dynamically
    const w = (evt.pressure && evt.pressure > 0) ? Math.max(1, evt.pressure * 6) : 2;
    ctx.lineWidth = w;
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    lastX = p.x;
    lastY = p.y;
    evt.preventDefault();
  }

  function endDraw(evt) {
    if (!drawingModeRemote) {
      if (drawing) {
        ctx.closePath();
      }
      drawing = false;
    } else {
      // Remote: signal release if needed
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'release', button: 'left' }));
      }
    }
    evt && evt.preventDefault();
  }

  // Initialize
  resize();
  window.addEventListener('resize', resize);

  // Initialize WebSocket for remote touchpad mode (if desired)
  connectWebSocket();

  // Pointer events provide Apple Pencil integration on iPad
  canvas.addEventListener('pointerdown', startDraw, { passive: false });
  canvas.addEventListener('pointermove', draw, { passive: false });
  window.addEventListener('pointerup', endDraw, { passive: false });
  window.addEventListener('pointercancel', endDraw, { passive: false });

  // Clear button
  clearBtn.addEventListener('click', () => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
  });
  // Mode toggle between drawing and touchpad (remote) mode
  toggleBtn.addEventListener('click', () => {
    drawingModeRemote = !drawingModeRemote;
    statusHint.textContent = drawingModeRemote ? '模式：触控板' : '模式：绘图';
  });
})();

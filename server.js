const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const { spawn } = require('child_process');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.static(path.join(__dirname, 'public')));

const server = http.createServer(app);
const io = new Server(server, {
  pingInterval: 25000,
  pingTimeout: 60000,
  transports: ['websocket', 'polling']
});

console.log(`Server starting...`);

// A single long-lived PowerShell process handles high-frequency cursor moves.
// Spawning a new process on every pointermove (60-120 Hz) overloaded the CPU
// and made the cursor lag badly, so we feed move commands over stdin instead.
let ps = null;

function startPowerShell() {
  ps = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', '-'], {
    stdio: ['pipe', 'ignore', 'ignore'],
    windowsHide: true
  });
  // Load the assemblies once for the lifetime of the process.
  ps.stdin.write('Add-Type -AssemblyName System.Windows.Forms\n');
  ps.stdin.write('Add-Type -AssemblyName System.Drawing\n');
  ps.on('error', (err) => {
    console.error('PowerShell error:', err.message);
  });
  ps.on('exit', () => {
    // Restart so a crashed helper does not silently break mouse control.
    ps = null;
    setTimeout(startPowerShell, 500);
  });
}
startPowerShell();

function moveMouse(dx, dy) {
  if (!ps || !ps.stdin.writable) return;
  const x = Math.round(dx);
  const y = Math.round(dy);
  if (x === 0 && y === 0) return;
  try {
    ps.stdin.write(
      `$p=[System.Windows.Forms.Cursor]::Position;` +
      `[System.Windows.Forms.Cursor]::Position=New-Object System.Drawing.Point(($p.X+(${x})),($p.Y+(${y})))\n`
    );
  } catch (err) {
    console.error('moveMouse failed:', err.message);
  }
}

function mouseClick() {
  spawn('powershell', ['-NoProfile', '-Command', 
    `Add-Type @"
using System;using System.Runtime.InteropServices;public class M{[DllImport("user32.dll")]public static extern void mouse_event(int dwFlags,int dx,int dy,int dwData,int dwExtraInfo);}
"@;[M]::mouse_event(0x00000002,0,0,0,0);Start-Sleep -Milliseconds 20;[M]::mouse_event(0x00000004,0,0,0,0);`
  ], { stdio: 'ignore', windowsHide: true });
}

io.on('connection', (socket) => {
  console.log('Client:', socket.id);

  socket.on('pointer', (data) => {
    if (!data || typeof data !== 'object') return;
    const { type } = data;

    if (type === 'move') {
      const dx = Number(data.dx) || 0;
      const dy = Number(data.dy) || 0;
      moveMouse(dx, dy);
    } else if (type === 'click') {
      mouseClick();
    }
  });

  socket.on('disconnect', (reason) => {
    console.log('Client disconnected:', socket.id, reason);
  });
});

const os = require('os');
function getLocalIP() {
  const nets = os.networkInterfaces();
  for (const name of Object.keys(nets)) {
    for (const net of nets[name]) {
      if (net.family === 'IPv4' && !net.internal) return net.address;
    }
  }
  return 'localhost';
}

server.listen(PORT, '0.0.0.0', () => {
  console.log(`http://${getLocalIP()}:${PORT}/`);
});

function shutdown() {
  if (ps) {
    ps.removeAllListeners('exit');
    try { ps.stdin.end(); } catch (e) { /* ignore */ }
  }
  process.exit(0);
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
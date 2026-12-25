import type { GameState } from './gameEngine';

function starPath(context: CanvasRenderingContext2D, x: number, y: number, outer: number, inner: number) {
  context.beginPath();
  for (let point = 0; point < 10; point += 1) {
    const radius = point % 2 === 0 ? outer : inner;
    const angle = -Math.PI / 2 + point * Math.PI / 5;
    const px = x + Math.cos(angle) * radius;
    const py = y + Math.sin(angle) * radius;
    if (point === 0) context.moveTo(px, py);
    else context.lineTo(px, py);
  }
  context.closePath();
}

function drawBackground(context: CanvasRenderingContext2D, width: number, height: number, elapsed: number, playerX: number, reducedMotion: boolean) {
  const sky = context.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, '#10152f');
  sky.addColorStop(0.62, '#201c42');
  sky.addColorStop(1, '#352649');
  context.fillStyle = sky;
  context.fillRect(0, 0, width, height);

  context.save();
  context.globalAlpha = 0.13;
  context.fillStyle = '#8e83d9';
  const auroraX = reducedMotion ? 0 : Math.sin(elapsed * 0.16) * 34 - (playerX - width / 2) * 0.025;
  context.beginPath();
  context.ellipse(width * 0.52 + auroraX, height * 0.12, width * 0.48, height * 0.22, -0.1, 0, Math.PI * 2);
  context.fill();
  context.restore();

  for (let index = 0; index < 58; index += 1) {
    const x = ((index * 137.5 + 29) % width + width) % width;
    const y = (index * 73.1 + 17) % (height * 0.78);
    const twinkle = reducedMotion ? 0.7 : 0.38 + (Math.sin(elapsed * 1.8 + index * 2.4) + 1) * 0.24;
    context.globalAlpha = twinkle;
    context.fillStyle = index % 7 === 0 ? '#ffdca0' : '#dce1ff';
    context.fillRect(x, y, index % 9 === 0 ? 2 : 1.4, index % 9 === 0 ? 2 : 1.4);
  }
  context.globalAlpha = 1;

  context.fillStyle = '#171a36';
  context.beginPath();
  context.moveTo(0, height * 0.73);
  for (let x = 0; x <= width + 30; x += 30) {
    const y = height * 0.71 + Math.sin(x * 0.018 + elapsed * 0.08) * 9;
    context.lineTo(x, y);
  }
  context.lineTo(width, height);
  context.lineTo(0, height);
  context.closePath();
  context.fill();

  context.fillStyle = '#0e172b';
  context.beginPath();
  context.moveTo(0, height * 0.83);
  for (let x = 0; x <= width + 22; x += 22) {
    const y = height * 0.8 + Math.sin(x * 0.025 + 2) * 7;
    context.lineTo(x, y);
  }
  context.lineTo(width, height);
  context.lineTo(0, height);
  context.closePath();
  context.fill();
  context.fillStyle = '#28344a';
  context.fillRect(0, height - 15, width, 15);
  context.fillStyle = '#647c73';
  for (let x = 8; x < width; x += 19) context.fillRect(x, height - 16 - (x % 3), 2, 3);
}

export function drawGame(context: CanvasRenderingContext2D, state: GameState, width: number, height: number, reducedMotion = false) {
  drawBackground(context, width, height, state.elapsedSeconds, state.player.x, reducedMotion);

  if (!state.discoveryMark.discovered) {
    const { x, y } = state.discoveryMark;
    context.save();
    context.globalAlpha = 0.38;
    context.strokeStyle = '#c9c4f6';
    context.lineWidth = 1;
    context.beginPath();
    context.moveTo(x - 22, y + 13); context.lineTo(x, y); context.lineTo(x + 20, y - 11);
    context.stroke();
    for (const [nodeX, nodeY, radius] of [[x - 22, y + 13, 2.2], [x, y, 5], [x + 20, y - 11, 2.2]]) {
      context.fillStyle = '#e7e0ff';
      context.beginPath(); context.arc(nodeX, nodeY, radius, 0, Math.PI * 2); context.fill();
    }
    context.restore();
  }

  for (const star of state.stars) {
    const pulse = reducedMotion ? 1 : 1 + Math.sin(state.elapsedSeconds * 3.2 + star.phase) * 0.12;
    context.save();
    context.shadowColor = '#ffe8a6';
    context.shadowBlur = 17;
    context.fillStyle = '#ffe8a6';
    starPath(context, star.x, star.y, star.radius * pulse, star.radius * 0.43 * pulse);
    context.fill();
    context.restore();
    context.fillStyle = '#fff9de';
    context.fillRect(star.x - 1, star.y - 1, 2, 2);
  }

  for (const hazard of state.hazards) {
    context.save();
    context.strokeStyle = '#ff9aab';
    context.lineWidth = 5;
    context.globalAlpha = 0.48;
    context.beginPath();
    context.moveTo(hazard.x - hazard.vx * 0.15, hazard.y - hazard.vy * 0.15);
    context.lineTo(hazard.x, hazard.y);
    context.stroke();
    context.globalAlpha = 1;
    context.shadowColor = '#ff759e';
    context.shadowBlur = 14;
    context.fillStyle = '#ff9aab';
    context.beginPath();
    context.arc(hazard.x, hazard.y, hazard.radius * 0.72, 0, Math.PI * 2);
    context.fill();
    context.shadowBlur = 0;
    context.fillStyle = '#512843';
    context.font = 'bold 13px monospace';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText('!', hazard.x, hazard.y + 1);
    context.restore();
  }

  const { x, y, invulnerable } = state.player;
  context.save();
  if (!reducedMotion && invulnerable > 0 && Math.floor(state.elapsedSeconds * 12) % 2 === 0) context.globalAlpha = 0.4;
  context.shadowColor = '#9ce6d1';
  context.shadowBlur = 18;
  context.fillStyle = '#9ce6d1';
  context.beginPath();
  context.arc(x, y, 13, 0, Math.PI * 2);
  context.fill();
  context.shadowBlur = 0;
  context.fillStyle = '#314e58';
  context.fillRect(x - 7, y - 5, 14, 13);
  context.fillStyle = '#f4f0ff';
  context.fillRect(x - 4, y - 2, 2, 2);
  context.fillRect(x + 3, y - 2, 2, 2);
  context.fillStyle = '#fa9bbd';
  context.fillRect(x - 10, y + 3, 4, 3);
  context.restore();

  context.save();
  context.globalAlpha = 0.7;
  context.fillStyle = '#d8d4ee';
  context.font = '10px monospace';
  context.textAlign = 'left';
  context.fillText('✦ FIND THE LIGHT', 14, 20);
  context.textAlign = 'right';
  context.fillText('☄ AVOID THE COMETS', width - 14, 20);
  context.restore();
}

// Everything the player reads: the HUD on top of the game, the stage banner,
// the title screen and the two end screens (escaped / caught). Big type and
// few words, so every screen still reads when the screenshot is shrunk.
import { WORLD_HEIGHT } from './world.js';

export function drawHUD(ctx, game) {
  const t = game.turkey;
  const w = ctx.canvas.width;

  // Top bar.
  ctx.fillStyle = 'rgba(20, 16, 10, 0.72)';
  ctx.fillRect(0, 0, w, 58);

  // Lives as hearts.
  ctx.font = '30px Trebuchet MS, Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  let hearts = '';
  for (let i = 0; i < 3; i++) hearts += i < t.lives ? '♥' : '♡';
  ctx.fillStyle = '#ff5a4e';
  ctx.fillText(hearts, 18, 30);

  // Score and distance.
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 28px Trebuchet MS, Verdana, sans-serif';
  ctx.fillText(`SCORE ${t.score}`, 150, 30);
  ctx.fillStyle = '#ffd76a';
  ctx.fillText(`${t.distanceM} m`, 330, 30);

  // Stage name, right side.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffb347';
  ctx.font = 'bold 24px Trebuchet MS, Verdana, sans-serif';
  ctx.fillText(game.stage.name, w - 18, 30);

  // Dash cooldown: a small bar under the hearts.
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(18, 46, 110, 7);
  const dashFrac = t.dashReady ? 1 : 1 - t.dashCooldown / 1.6;
  ctx.fillStyle = t.dashReady ? '#7ddc7d' : '#ffd76a';
  ctx.fillRect(18, 46, 110 * Math.max(0, Math.min(1, dashFrac)), 7);
  ctx.fillStyle = '#fff';
  ctx.font = '13px Trebuchet MS, Verdana, sans-serif';
  ctx.fillText(t.dashReady ? 'DASH READY' : 'DASH...', 134, 50);

  // Spotted warning across the middle when the farmer starts the chase.
  if (game.spottedFlash > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, game.spottedFlash);
    ctx.fillStyle = '#d63a2f';
    ctx.font = 'bold 44px Trebuchet MS, Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SPOTTED!', w / 2, 130);
    ctx.restore();
  }

  // Stage banner when the turkey crosses into a new stage.
  if (game.stageFlash > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, game.stageFlash);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 40px Trebuchet MS, Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = 'rgba(20,16,10,0.8)';
    ctx.lineWidth = 6;
    ctx.strokeText(game.stage.name, w / 2, WORLD_HEIGHT / 2 - 40);
    ctx.fillText(game.stage.name, w / 2, WORLD_HEIGHT / 2 - 40);
    ctx.restore();
  }
}

// Big centred title screen: the game's name, the stakes, the controls.
export function drawTitle(ctx, game) {
  const w = ctx.canvas.width;
  const h = WORLD_HEIGHT;

  ctx.fillStyle = 'rgba(30, 18, 8, 0.55)';
  ctx.fillRect(0, 0, w, h);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffb347';
  ctx.font = 'bold 84px Trebuchet MS, Verdana, sans-serif';
  ctx.fillText('TURKEY TROT', w / 2, 170);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 40px Trebuchet MS, Verdana, sans-serif';
  ctx.fillText('— The Great Escape —', w / 2, 228);

  ctx.font = '26px Trebuchet MS, Verdana, sans-serif';
  ctx.fillStyle = '#ffe9b0';
  ctx.fillText('Thanksgiving is coming. The farmer is coming faster.', w / 2, 300);
  ctx.fillText('Run from the farmyard to the forest gate. Dodge the', w / 2, 338);
  ctx.fillText('ovens and the carving knives. Eat corn. Stay free.', w / 2, 376);

  ctx.fillStyle = '#fff';
  ctx.font = 'bold 28px Trebuchet MS, Verdana, sans-serif';
  ctx.fillText('WASD / ARROWS — run      SPACE / CLICK — dash', w / 2, 452);
  ctx.fillText('Hide behind hay bales to break the farmer\'s sight', w / 2, 492);

  ctx.fillStyle = '#7ddc7d';
  ctx.font = 'bold 34px Trebuchet MS, Verdana, sans-serif';
  ctx.fillText(game.blinkOn ? '▶  PRESS ENTER OR CLICK TO RUN' : 'PRESS ENTER OR CLICK TO RUN', w / 2, 580);
}

// End screen, shared by the win and the loss: a big word, the run's numbers,
// and how to go again.
export function drawEnd(ctx, game) {
  const w = ctx.canvas.width;
  const h = WORLD_HEIGHT;
  const t = game.turkey;
  const won = game.screen === 'won';

  ctx.fillStyle = won ? 'rgba(20, 60, 20, 0.62)' : 'rgba(60, 10, 8, 0.62)';
  ctx.fillRect(0, 0, w, h);

  ctx.textAlign = 'center';
  ctx.fillStyle = won ? '#7ddc7d' : '#ff6a5e';
  ctx.font = 'bold 92px Trebuchet MS, Verdana, sans-serif';
  ctx.fillText(won ? 'ESCAPED!' : 'CAUGHT!', w / 2, 220);

  ctx.fillStyle = '#fff';
  ctx.font = '32px Trebuchet MS, Verdana, sans-serif';
  ctx.fillText(
    won ? 'You made it to the forest. Thanksgiving is cancelled!' : 'Thanksgiving dinner it is... the farmer wins this time.',
    w / 2,
    290,
  );

  ctx.font = 'bold 40px Trebuchet MS, Verdana, sans-serif';
  ctx.fillStyle = '#ffd76a';
  ctx.fillText(`SCORE ${t.score}      ${t.distanceM} m      ${t.cornEaten} CORN`, w / 2, 380);

  ctx.fillStyle = '#fff';
  ctx.font = 'bold 30px Trebuchet MS, Verdana, sans-serif';
  ctx.fillText(game.blinkOn ? '▶  PRESS R TO RUN AGAIN' : 'PRESS R TO RUN AGAIN', w / 2, 480);
}

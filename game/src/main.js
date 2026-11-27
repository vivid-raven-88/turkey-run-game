// Turkey Trot — The Great Escape: bootstrap, game loop, input, camera,
// collisions and the scene picker the screenshots use. The game runs in a
// desktop browser from static files, no network, keyboard and mouse.
import { SoundFX } from './audio.js';
import { Farmer } from './farmer.js';
import { Turkey } from './turkey.js';
import { drawEnd, drawHUD, drawTitle } from './ui.js';
import { GATE_X, WORLD_HEIGHT, WORLD_WIDTH, buildWorld, circleHitsRect, stageAt, updateHazards } from './world.js';

const VIEW_W = 1280;
const VIEW_H = 720;
const FIXED_SEED = 20261127;

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.sfx = new SoundFX();
    this.input = { left: false, right: false, up: false, down: false };
    this.screen = 'title'; // title | playing | won | caught
    this.cameraX = 0;
    this.time = 0;
    this.stage = stageAt(130);
    this.stageFlash = 0;
    this.spottedFlash = 0;
    this.blinkOn = true;
    this.blinkTime = 0;
    this.world = buildWorld(FIXED_SEED);
    this.turkey = new Turkey(this.world.start.x, this.world.start.y);
    this.turkey.cornEaten = 0;
    this.farmer = new Farmer(60, WORLD_HEIGHT - 80);
    this.demoRun = false; // screenshot scenes: the turkey runs on its own
    this.lastTime = 0;
    this.bindInput();
  }

  // Fresh run: same farm when a seed is given, a new farm otherwise.
  resetRun(seed) {
    this.world = buildWorld(seed === undefined ? (Math.random() * 1e9) | 0 : seed);
    this.turkey.reset(this.world.start.x, this.world.start.y);
    this.turkey.cornEaten = 0;
    // The farmer starts in the far bottom corner, blind for 2 seconds: the
    // turkey always gets a fair head start before the hunt begins.
    this.farmer.reset(60, WORLD_HEIGHT - 80);
    this.farmer.graceTime = 2.0;
    this.screen = 'playing';
    this.stage = stageAt(this.turkey.x);
    this.stageFlash = 1.6;
    this.spottedFlash = 0;
    this.cameraX = 0;
  }

  // Keyboard and mouse: WASD/arrows run, Space or click dashes, Enter starts,
  // R runs again from an end screen.
  bindInput() {
    const keys = {
      ArrowLeft: 'left', KeyA: 'left',
      ArrowRight: 'right', KeyD: 'right',
      ArrowUp: 'up', KeyW: 'up',
      ArrowDown: 'down', KeyS: 'down',
    };
    window.addEventListener('keydown', (e) => {
      if (keys[e.code] !== undefined) {
        this.input[keys[e.code]] = true;
        e.preventDefault();
      }
      if (e.code === 'Space') {
        e.preventDefault();
        this.pressAction();
      }
      if (e.code === 'Enter') this.pressAction();
      if (e.code === 'KeyR' && (this.screen === 'won' || this.screen === 'caught')) {
        this.sfx.unlock();
        this.resetRun();
      }
      this.sfx.unlock();
    });
    window.addEventListener('keyup', (e) => {
      if (keys[e.code] !== undefined) this.input[keys[e.code]] = false;
    });
    this.canvas.addEventListener('pointerdown', () => {
      this.sfx.unlock();
      this.pressAction();
    });
  }

  // One action button: start from the title, dash while playing, restart
  // from an end screen.
  pressAction() {
    if (this.screen === 'title') {
      this.resetRun();
      return;
    }
    if (this.screen === 'playing') {
      if (this.turkey.dash()) this.sfx.dash();
      return;
    }
    if (this.screen === 'won' || this.screen === 'caught') this.resetRun();
  }

  // One frame: advance the world when playing, then draw everything.
  frame(now) {
    const dt = Math.min(0.033, Math.max(0.001, (now - this.lastTime) / 1000 || 0.016));
    this.lastTime = now;
    this.time += dt;
    this.blinkTime += dt;
    if (this.blinkTime > 0.55) {
      this.blinkTime = 0;
      this.blinkOn = !this.blinkOn;
    }
    if (this.stageFlash > 0) this.stageFlash -= dt;
    if (this.spottedFlash > 0) this.spottedFlash -= dt;

    if (this.screen === 'playing') this.update(dt);
    updateHazards(this.world, dt, this.time);
    this.render();
    requestAnimationFrame((t) => this.frame(t));
  }

  // Advance the chase: turkey, farmer, corn, ovens, knives, the gate.
  update(dt) {
    const input = this.demoRun
      ? { left: false, right: true, up: false, down: false }
      : this.input;
    this.turkey.update(input, this.world, dt);

    const stage = stageAt(this.turkey.x);
    if (stage.name !== this.stage.name) {
      this.stage = stage;
      this.stageFlash = 1.8;
    }

    const caught = this.farmer.update(this.turkey, this.world, dt);
    if (this.farmer.spotted) {
      this.spottedFlash = 1.2;
      this.sfx.spotted();
    }
    if (caught === 'caught') {
      this.sfx.hit();
      if (!this.turkey.takeHit(this.farmer.x, this.farmer.y)) {
        this.endRun(false);
        return;
      }
    }

    // Corn: +50 and a chirp each.
    for (const c of this.world.corn) {
      if (!c.taken && Math.hypot(c.x - this.turkey.x, c.y - this.turkey.y) < 34) {
        c.taken = true;
        this.turkey.score += 50;
        this.turkey.cornEaten += 1;
        this.sfx.pickup();
      }
    }

    // Ovens burn: touching a hot oven costs a life.
    for (const o of this.world.ovens) {
      if (circleHitsRect(this.turkey.x, this.turkey.y, this.turkey.radius - 6, o)) {
        this.sfx.hit();
        if (!this.turkey.takeHit(o.x + o.w / 2, o.y + o.h / 2)) {
          this.endRun(false);
          return;
        }
      }
    }

    // Carving knives sweep their lanes: touching a blade costs a life.
    for (const k of this.world.knives) {
      if (Math.hypot(k.x - this.turkey.x, k.y - this.turkey.y) < 30) {
        this.sfx.hit();
        if (!this.turkey.takeHit(k.x, k.y)) {
          this.endRun(false);
          return;
        }
      }
    }

    // The forest gate: reaching it wins the run.
    if (this.turkey.x >= GATE_X) {
      this.turkey.score += 500;
      this.endRun(true);
      return;
    }

    // Camera follows the turkey, clamped to the farm.
    this.cameraX = Math.max(0, Math.min(WORLD_WIDTH - VIEW_W, this.turkey.x - 420));
  }

  endRun(won) {
    this.screen = won ? 'won' : 'caught';
    if (won) this.sfx.win();
    else this.sfx.lose();
  }

  // Draw the floor, the farm, the bird, the farmer, then the HUD or a screen.
  render() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, VIEW_W, VIEW_H);
    this.drawFloor(ctx);
    this.drawGate(ctx);
    this.drawObstacles(ctx);
    this.drawOvens(ctx);
    this.drawKnives(ctx);
    this.drawCorn(ctx);
    this.turkey.draw(ctx, this.cameraX);
    this.farmer.draw(ctx, this.cameraX);
    if (this.screen === 'playing') drawHUD(ctx, this);
    if (this.screen === 'title') drawTitle(ctx, this);
    if (this.screen === 'won' || this.screen === 'caught') drawEnd(ctx, this);
  }

  // The floor: one band per stage, checker tiles in the kitchen, a few
  // grass tufts and floorboards for texture. Only the visible strip is drawn.
  drawFloor(ctx) {
    const x0 = Math.max(0, this.cameraX - 40);
    const x1 = Math.min(WORLD_WIDTH, this.cameraX + VIEW_W + 40);
    for (const s of [stageAt(x0), stageAt(x1)]) {
      const from = Math.max(s.from, x0);
      const to = Math.min(s.to, x1);
      if (to <= from) continue;
      ctx.fillStyle = s.floor;
      ctx.fillRect(from - this.cameraX, 0, to - from, VIEW_H);
      if (s.name === 'KITCHEN') {
        ctx.fillStyle = s.floorAlt;
        for (let x = Math.floor(from / 90) * 90; x < to; x += 90) {
          for (let y = 0; y < VIEW_H; y += 90) {
            if (((x / 90) | 0) % 2 === ((y / 90) | 0) % 2) ctx.fillRect(x - this.cameraX, y, 90, 90);
          }
        }
      } else {
        ctx.fillStyle = s.floorAlt;
        for (let x = Math.floor(from / 130) * 130; x < to; x += 130) {
          ctx.fillRect(x - this.cameraX, 0, 60, VIEW_H);
        }
      }
    }
    // Stage divider posts.
    for (const s of [{ x: 1500 }, { x: 3000 }, { x: 4500 }]) {
      if (s.x < x0 || s.x > x1) continue;
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.fillRect(s.x - this.cameraX - 3, 0, 6, VIEW_H);
    }
  }

  drawGate(ctx) {
    const g = this.world.gate;
    const x = g.x - this.cameraX;
    if (x < -120 || x > VIEW_W + 120) return;
    // Trees flanking the gate.
    for (const t of this.world.trees) {
      const tx = t.x - this.cameraX;
      if (tx < -60 || tx > VIEW_W + 60) continue;
      ctx.fillStyle = '#2e5d2a';
      ctx.beginPath();
      ctx.arc(tx, t.y - 20, t.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#6b4423';
      ctx.fillRect(tx - 5, t.y + 8, 10, 22);
    }
    // Wooden arch.
    ctx.fillStyle = '#7a4a26';
    ctx.fillRect(x - 14, g.y - 30, 18, g.h + 30);
    ctx.fillRect(x + g.w - 4, g.y - 30, 18, g.h + 30);
    ctx.fillRect(x - 14, g.y - 30, g.w + 28, 20);
    // Sign.
    ctx.fillStyle = '#f2c14e';
    ctx.fillRect(x - 8, g.y - 78, g.w + 16, 40);
    ctx.fillStyle = '#3a2a18';
    ctx.font = 'bold 22px Trebuchet MS, Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('FOREST', x + g.w / 2, g.y - 50);
  }

  drawObstacles(ctx) {
    for (const o of this.world.obstacles) {
      const x = o.x - this.cameraX;
      if (x + o.w < 0 || x > VIEW_W) continue;
      if (o.kind === 'hay') {
        ctx.fillStyle = '#e8c95a';
        ctx.beginPath();
        ctx.ellipse(x + o.w / 2, o.y + o.h / 2, o.w / 2, o.h / 2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#b8932e';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(x + o.w / 2, o.y + o.h / 2, o.w / 2 - 12, o.h / 2 - 12, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (o.kind === 'fence') {
        ctx.fillStyle = '#a9803e';
        ctx.fillRect(x, o.y, o.w, o.h);
        ctx.fillStyle = '#8a6b30';
        for (let px = x + 8; px < x + o.w; px += 26) ctx.fillRect(px, o.y - 8, 6, o.h + 16);
      } else if (o.kind === 'crate') {
        ctx.fillStyle = '#b08a54';
        ctx.fillRect(x, o.y, o.w, o.h);
        ctx.strokeStyle = '#7a5a30';
        ctx.lineWidth = 3;
        ctx.strokeRect(x + 3, o.y + 3, o.w - 6, o.h - 6);
        ctx.beginPath();
        ctx.moveTo(x, o.y);
        ctx.lineTo(x + o.w, o.y + o.h);
        ctx.moveTo(x + o.w, o.y);
        ctx.lineTo(x, o.y + o.h);
        ctx.stroke();
      } else {
        // Kitchen table.
        ctx.fillStyle = '#8a5a2b';
        ctx.fillRect(x, o.y, o.w, o.h);
        ctx.fillStyle = '#e8dcc8';
        ctx.fillRect(x + 8, o.y + 8, o.w - 16, o.h - 16);
        ctx.fillStyle = '#d63a2f';
        ctx.beginPath();
        ctx.arc(x + o.w / 2, o.y + o.h / 2, 12, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  drawOvens(ctx) {
    for (const o of this.world.ovens) {
      const x = o.x - this.cameraX;
      if (x + o.w < 0 || x > VIEW_W) continue;
      // Heat glow on the floor.
      ctx.fillStyle = `rgba(255, 110, 30, ${0.18 + o.heat * 0.12})`;
      ctx.fillRect(x - 16, o.y - 10, o.w + 32, o.h + 26);
      // Oven body and glowing door.
      ctx.fillStyle = '#5a5a60';
      ctx.fillRect(x, o.y, o.w, o.h);
      ctx.fillStyle = `rgba(255, ${Math.floor(120 + o.heat * 80)}, 30, 0.95)`;
      ctx.fillRect(x + 18, o.y + 22, o.w - 36, o.h - 40);
      ctx.fillStyle = '#2b2b2e';
      ctx.fillRect(x + 18, o.y + 8, o.w - 36, 8);
      // Warning stripes.
      ctx.fillStyle = '#f2c14e';
      for (let i = 0; i < 4; i++) ctx.fillRect(x + 10 + i * 36, o.y + o.h + 4, 18, 8);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 20px Trebuchet MS, Verdana, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('HOT!', x + o.w / 2, o.y + o.h + 34);
    }
  }

  drawKnives(ctx) {
    for (const k of this.world.knives) {
      const x = k.x - this.cameraX;
      if (x < -40 || x > VIEW_W + 40) continue;
      // Faint lane line.
      ctx.strokeStyle = 'rgba(255,255,255,0.25)';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.moveTo(x, k.y1);
      ctx.lineTo(x, k.y2);
      ctx.stroke();
      ctx.setLineDash([]);
      // Blade: silver triangle with a dark handle, pointing down the lane.
      ctx.save();
      ctx.translate(x, k.y);
      ctx.rotate(Math.PI / 2);
      ctx.fillStyle = '#d7dde3';
      ctx.beginPath();
      ctx.moveTo(0, -26);
      ctx.lineTo(9, 10);
      ctx.lineTo(-9, 10);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#3a2a18';
      ctx.fillRect(-4, 10, 8, 14);
      ctx.restore();
    }
  }

  drawCorn(ctx) {
    for (const c of this.world.corn) {
      if (c.taken) continue;
      const x = c.x - this.cameraX;
      if (x < -30 || x > VIEW_W + 30) continue;
      ctx.fillStyle = '#f2c14e';
      ctx.beginPath();
      ctx.ellipse(x, c.y, 12, 8, 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4e9a3d';
      ctx.beginPath();
      ctx.moveTo(x - 12, c.y + 4);
      ctx.lineTo(x - 20, c.y + 12);
      ctx.lineTo(x - 8, c.y + 10);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Start the loop, then set up a screenshot scene when the URL asks for one:
  // ?scene=chase | kitchen | won | caught (fixed seed, real game states).
  start() {
    const params = new URLSearchParams(window.location.search);
    const scene = params.get('scene');
    const seed = Number(params.get('seed') || FIXED_SEED);
    if (scene === 'chase' || scene === 'kitchen') {
      this.resetRun(seed);
      this.demoRun = true;
      if (scene === 'chase') {
        this.turkey.x = 700;
        this.turkey.y = 360;
        this.turkey.bestX = 700;
        this.turkey.score = 320;
        this.turkey.cornEaten = 4;
        this.farmer.x = 470;
        this.farmer.y = 400;
        this.farmer.state = 'chase';
        this.farmer.lastSeenX = 700;
        this.farmer.lastSeenY = 360;
      } else {
        this.turkey.x = 3380;
        this.turkey.y = 360;
        this.turkey.bestX = 3380;
        this.turkey.score = 780;
        this.turkey.cornEaten = 9;
        this.farmer.x = 3240;
        this.farmer.y = 300;
        this.farmer.state = 'chase';
        this.farmer.lastSeenX = 3380;
        this.farmer.lastSeenY = 360;
        this.stage = stageAt(3380);
      }
      this.cameraX = Math.max(0, Math.min(WORLD_WIDTH - VIEW_W, this.turkey.x - 420));
    } else if (scene === 'won' || scene === 'caught') {
      this.resetRun(seed);
      this.demoRun = false;
      this.turkey.x = scene === 'won' ? 4960 : 1200;
      this.turkey.y = 360;
      this.turkey.bestX = scene === 'won' ? 4980 : 1200;
      this.turkey.score = scene === 'won' ? 1240 : 860;
      this.turkey.cornEaten = scene === 'won' ? 12 : 7;
      this.turkey.lives = scene === 'won' ? 2 : 0;
      this.farmer.x = this.turkey.x - 40;
      this.farmer.y = 370;
      this.farmer.state = 'pause';
      this.cameraX = Math.max(0, Math.min(WORLD_WIDTH - VIEW_W, this.turkey.x - 420));
      this.screen = scene;
    }
    requestAnimationFrame((t) => this.frame(t));
  }
}

// Boot: one canvas, one game, and a small debug handle the playtest reads.
const canvas = document.getElementById('game');
const game = new Game(canvas);
window.TurkeyTrot = {
  game,
  state() {
    return {
      screen: game.screen,
      score: game.turkey.score,
      lives: game.turkey.lives,
      distanceM: game.turkey.distanceM,
      cornEaten: game.turkey.cornEaten,
      stage: game.stage.name,
      turkeyX: Math.round(game.turkey.x),
      turkeyY: Math.round(game.turkey.y),
      farmerState: game.farmer.state,
      farmerX: Math.round(game.farmer.x),
    };
  },
};
game.start();

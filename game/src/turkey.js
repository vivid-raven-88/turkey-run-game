// The turkey: a runaway Thanksgiving bird. Walks with WASD or the arrow
// keys, dashes with Space or a mouse click, collects corn, and loses a life
// whenever the farmer, an oven or a knife catches it. Three lives, then the
// farmer has its dinner.
import { moveWithCollisions } from './world.js';

export const TURKEY_SPEED = 238;
export const DASH_SPEED = 540;
export const DASH_TIME = 0.22;
export const DASH_COOLDOWN = 1.6;
export const TURKEY_RADIUS = 24;

export class Turkey {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.radius = TURKEY_RADIUS;
    this.vx = 0;
    this.vy = 0;
    this.facing = 1; // 1 = right, -1 = left
    this.lives = 3;
    this.score = 0;
    this.bestX = x; // furthest x reached: drives distance and score
    this.dashTime = 0;
    this.dashCooldown = 0;
    this.invuln = 0; // seconds of flashing safety after a hit
    this.stepPhase = 0; // waddle animation
    this.moving = false;
  }

  reset(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.facing = 1;
    this.lives = 3;
    this.score = 0;
    this.bestX = x;
    this.dashTime = 0;
    this.dashCooldown = 0;
    this.invuln = 0;
  }

  // Distance run in metres: 20 pixels is one metre of farm.
  get distanceM() {
    return Math.max(0, Math.floor((this.bestX - 130) / 20));
  }

  get dashReady() {
    return this.dashCooldown <= 0;
  }

  // Ask for a dash: only when the cooldown has cleared and the bird moves.
  dash() {
    if (this.dashCooldown > 0 || this.dashTime > 0) return false;
    this.dashTime = DASH_TIME;
    this.dashCooldown = DASH_COOLDOWN;
    return true;
  }

  // One step: read the keys, move (or dash), track the best distance.
  update(input, world, dt) {
    let mx = 0;
    let my = 0;
    if (input.left) mx -= 1;
    if (input.right) mx += 1;
    if (input.up) my -= 1;
    if (input.down) my += 1;
    if (mx !== 0 || my !== 0) {
      const len = Math.hypot(mx, my);
      mx /= len;
      my /= len;
      this.facing = mx !== 0 ? Math.sign(mx) : this.facing;
      this.moving = true;
    } else {
      this.moving = false;
    }

    const speed = this.dashTime > 0 ? DASH_SPEED : TURKEY_SPEED;
    this.vx = mx * speed;
    this.vy = my * speed;
    moveWithCollisions(this, this.vx * dt, this.vy * dt, world.obstacles);

    if (this.dashTime > 0) this.dashTime -= dt;
    if (this.dashCooldown > 0) this.dashCooldown -= dt;
    if (this.invuln > 0) this.invuln -= dt;
    if (this.moving) this.stepPhase += dt * 11;

    if (this.x > this.bestX) {
      this.score += Math.floor((this.x - this.bestX) / 25);
      this.bestX = this.x;
    }
  }

  // Take one hit: lose a life, get knocked back, flash invulnerable.
  // Returns false when the turkey is out of lives.
  takeHit(fromX, fromY) {
    if (this.invuln > 0) return this.lives > 0;
    this.lives -= 1;
    this.invuln = 1.6;
    const dx = this.x - fromX;
    const dy = this.y - fromY;
    const len = Math.hypot(dx, dy) || 1;
    this.x += (dx / len) * 46;
    this.y += (dy / len) * 46;
    return this.lives > 0;
  }

  // Draw the turkey: brown body, fanned tail, red wattle, orange beak.
  // Flashes while invulnerable so the player sees the safety window.
  draw(ctx, cameraX) {
    const x = this.x - cameraX;
    const y = this.y;
    if (this.invuln > 0 && Math.floor(this.invuln * 12) % 2 === 0) return;
    const bob = this.moving ? Math.sin(this.stepPhase) * 2 : 0;
    const dir = this.facing;

    ctx.save();
    ctx.translate(x, y + bob);

    // Fanned tail feathers behind the body.
    ctx.fillStyle = '#8a5a2b';
    for (let i = -2; i <= 2; i++) {
      ctx.save();
      ctx.rotate(i * 0.38 * dir);
      ctx.beginPath();
      ctx.ellipse(-14 * dir, -14 + Math.abs(i) * 3, 7, 17, i * 0.32 * dir, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Tail feather tips.
    ctx.fillStyle = '#e8b23a';
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.arc(-14 * dir + Math.sin(i * 0.38) * 12, -30 + Math.abs(i) * 3, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Body.
    ctx.fillStyle = '#6b4423';
    ctx.beginPath();
    ctx.ellipse(0, 0, 24, 19, 0, 0, Math.PI * 2);
    ctx.fill();
    // Wing.
    ctx.fillStyle = '#54331a';
    ctx.beginPath();
    ctx.ellipse(-4, 2, 13, 9, -0.3, 0, Math.PI * 2);
    ctx.fill();

    // Head and neck.
    ctx.fillStyle = '#7a4a26';
    ctx.beginPath();
    ctx.arc(16 * dir, -18, 11, 0, Math.PI * 2);
    ctx.fill();
    // Beak.
    ctx.fillStyle = '#f08c1e';
    ctx.beginPath();
    ctx.moveTo(24 * dir, -20);
    ctx.lineTo(34 * dir, -16);
    ctx.lineTo(24 * dir, -13);
    ctx.closePath();
    ctx.fill();
    // Wattle.
    ctx.fillStyle = '#d63a2f';
    ctx.beginPath();
    ctx.arc(22 * dir, -9, 4.5, 0, Math.PI * 2);
    ctx.fill();
    // Eye.
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(19 * dir, -21, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1c1c1c';
    ctx.beginPath();
    ctx.arc(20 * dir, -21, 1.8, 0, Math.PI * 2);
    ctx.fill();

    // Little running legs.
    ctx.strokeStyle = '#f08c1e';
    ctx.lineWidth = 3;
    const legSwing = this.moving ? Math.sin(this.stepPhase) * 6 : 0;
    ctx.beginPath();
    ctx.moveTo(-6, 16);
    ctx.lineTo(-6 + legSwing, 26);
    ctx.moveTo(6, 16);
    ctx.lineTo(6 - legSwing, 26);
    ctx.stroke();

    ctx.restore();
  }
}

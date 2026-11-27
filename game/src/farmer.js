// The farmer: the turkey's problem. He patrols his farm, chases the turkey
// the moment he sees it, searches the last place he saw it when it breaks
// line of sight, and corners it when he gets close. He gets faster in every
// stage, so the escape gets harder from the farmyard to the kitchen.
import { hasLineOfSight, moveWithCollisions, stageAt } from './world.js';

export const FARMER_RADIUS = 26;
const SIGHT_RANGE = 430;
const CATCH_RANGE = 30;

export class Farmer {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.radius = FARMER_RADIUS;
    this.state = 'patrol'; // patrol | chase | search | pause
    this.facing = 1;
    this.lastSeenX = x;
    this.lastSeenY = y;
    this.loseSightTime = 0;
    this.searchTime = 0;
    this.pauseTime = 0;
    this.patrolTarget = { x: x + 200, y };
    this.stepPhase = 0;
    this.spotted = false; // true on the frame the chase begins
    this.graceTime = 0; // seconds after a run starts when the farmer is blind
  }

  reset(x, y) {
    this.x = x;
    this.y = y;
    this.state = 'patrol';
    this.facing = 1;
    this.lastSeenX = x;
    this.lastSeenY = y;
    this.loseSightTime = 0;
    this.searchTime = 0;
    this.pauseTime = 0;
    this.patrolTarget = { x: x + 200, y };
    this.spotted = false;
    this.graceTime = 0;
  }

  // One step of the hunt. Returns 'caught' when the farmer grabs the turkey.
  update(turkey, world, dt) {
    this.spotted = false;
    // Grace: for the first moments of a run the farmer is blind and cannot
    // catch, so the turkey always gets a fair head start.
    const grace = this.graceTime > 0;
    if (grace) this.graceTime -= dt;
    const stage = stageAt(this.x);
    const dist = Math.hypot(turkey.x - this.x, turkey.y - this.y);
    const sees = !grace && dist < SIGHT_RANGE && hasLineOfSight(this.x, this.y, turkey.x, turkey.y, world.obstacles);

    if (this.state === 'pause') {
      this.pauseTime -= dt;
      if (this.pauseTime <= 0) this.state = 'patrol';
      return 'none';
    }

    if (sees) {
      this.lastSeenX = turkey.x;
      this.lastSeenY = turkey.y;
      this.loseSightTime = 0;
      if (this.state !== 'chase') {
        this.state = 'chase';
        this.spotted = true;
      }
    } else if (this.state === 'chase') {
      this.loseSightTime += dt;
      if (this.loseSightTime > 2.5) {
        this.state = 'search';
        this.searchTime = 0;
      }
    }

    let speed = 0;
    let tx = this.x;
    let ty = this.y;
    if (this.state === 'chase') {
      speed = stage.farmerSpeed;
      tx = turkey.x;
      ty = turkey.y;
    } else if (this.state === 'search') {
      speed = 132;
      tx = this.lastSeenX;
      ty = this.lastSeenY;
      this.searchTime += dt;
      if (Math.hypot(tx - this.x, ty - this.y) < 24 || this.searchTime > 4) {
        this.state = 'patrol';
        this.patrolTarget = { x: this.x + (this.facing > 0 ? 220 : -220), y: this.y };
      }
    } else {
      speed = 92;
      tx = this.patrolTarget.x;
      ty = this.patrolTarget.y;
      if (Math.hypot(tx - this.x, ty - this.y) < 20) {
        this.facing *= -1;
        this.patrolTarget = { x: this.x + this.facing * 240, y: this.y };
      }
    }

    const dx = tx - this.x;
    const dy = ty - this.y;
    const len = Math.hypot(dx, dy);
    if (len > 1) {
      this.facing = dx !== 0 ? Math.sign(dx) : this.facing;
      moveWithCollisions(this, (dx / len) * speed * dt, (dy / len) * speed * dt, world.obstacles);
      this.stepPhase += dt * 9;
    }

    if (dist < CATCH_RANGE && !grace) {
      this.state = 'pause';
      this.pauseTime = 0.9;
      return 'caught';
    }
    return 'none';
  }

  // Draw the farmer: straw hat, red shirt, blue overalls, pitchfork in hand
  // when he chases. A red "!" pops over his head the moment he spots the bird.
  draw(ctx, cameraX) {
    const x = this.x - cameraX;
    const y = this.y;
    const walk = Math.sin(this.stepPhase) * 3;
    const dir = this.facing;

    ctx.save();
    ctx.translate(x, y);

    // Legs (blue overalls).
    ctx.strokeStyle = '#2f4d8f';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-6, 8);
    ctx.lineTo(-6 + walk, 26);
    ctx.moveTo(6, 8);
    ctx.lineTo(6 - walk, 26);
    ctx.stroke();

    // Body: red shirt under blue overalls.
    ctx.fillStyle = '#b3372c';
    ctx.fillRect(-14, -14, 28, 26);
    ctx.fillStyle = '#2f4d8f';
    ctx.fillRect(-14, -2, 28, 14);
    ctx.fillStyle = '#f2c14e';
    ctx.fillRect(-3, -2, 6, 6); // overall button

    // Arms.
    ctx.strokeStyle = '#b3372c';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-13, -8);
    ctx.lineTo(-20, 6 + walk * 0.5);
    ctx.moveTo(13, -8);
    ctx.lineTo(20, 6 - walk * 0.5);
    ctx.stroke();

    // Pitchfork in the right hand while chasing.
    if (this.state === 'chase' || this.state === 'search') {
      ctx.strokeStyle = '#8a6b3a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(20 * dir, 8);
      ctx.lineTo(30 * dir, -26);
      ctx.stroke();
      ctx.strokeStyle = '#c9c9c9';
      ctx.lineWidth = 2;
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo((30 + i * 5) * dir, -26);
        ctx.lineTo((30 + i * 5) * dir, -36);
        ctx.stroke();
      }
    }

    // Head.
    ctx.fillStyle = '#e8b88a';
    ctx.beginPath();
    ctx.arc(0, -22, 11, 0, Math.PI * 2);
    ctx.fill();
    // Angry brows while chasing.
    if (this.state === 'chase') {
      ctx.strokeStyle = '#3a2a18';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-8, -26);
      ctx.lineTo(-2, -23);
      ctx.moveTo(8, -26);
      ctx.lineTo(2, -23);
      ctx.stroke();
    }
    // Eyes.
    ctx.fillStyle = '#1c1c1c';
    ctx.beginPath();
    ctx.arc(-4, -22, 1.8, 0, Math.PI * 2);
    ctx.arc(4, -22, 1.8, 0, Math.PI * 2);
    ctx.fill();
    // Moustache.
    ctx.fillStyle = '#6b4423';
    ctx.fillRect(-6, -16, 12, 3);
    // Straw hat.
    ctx.fillStyle = '#e8c95a';
    ctx.beginPath();
    ctx.ellipse(0, -30, 17, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-8, -40, 16, 11);
    ctx.fillStyle = '#b3372c';
    ctx.fillRect(-8, -32, 16, 3);

    // Spotted marker.
    if (this.state === 'chase') {
      ctx.fillStyle = '#d63a2f';
      ctx.font = 'bold 30px Trebuchet MS, Verdana, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('!', 0, -52);
    }

    ctx.restore();
  }
}

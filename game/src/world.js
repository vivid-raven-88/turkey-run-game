// The farm the turkey runs through: stages, obstacles, ovens, knives, corn
// and the forest gate, all rebuilt from one seed so a screenshot scene and a
// fresh run see the same farm. The world is one long strip the camera scrolls
// across: farmyard, then barn, then kitchen, then the forest gate.
import { mulberry32, rollFloat, rollInt } from './rng.js';

export const WORLD_WIDTH = 5200;
export const WORLD_HEIGHT = 720;
export const GATE_X = 4980;

// Stage bands, in world x. The stage sets the floor, the farmer's speed and
// how many dangers the turkey meets.
export const STAGES = [
  { name: 'FARMYARD', from: 0, to: 1500, floor: '#8aa864', floorAlt: '#7d9b58', farmerSpeed: 168 },
  { name: 'BARN', from: 1500, to: 3000, floor: '#b08a54', floorAlt: '#a37e4b', farmerSpeed: 182 },
  { name: 'KITCHEN', from: 3000, to: 4500, floor: '#e6d9bd', floorAlt: '#dccfae', farmerSpeed: 196 },
  { name: 'FOREST EDGE', from: 4500, to: WORLD_WIDTH, floor: '#5d8a4e', floorAlt: '#548247', farmerSpeed: 210 },
];

export function stageAt(x) {
  for (const s of STAGES) if (x >= s.from && x < s.to) return s;
  return STAGES[STAGES.length - 1];
}

// A solid rectangle the turkey and the farmer cannot walk through. `kind`
// decides how it is drawn: hay (hides the turkey), fence, crate, table.
function makeRect(kind, x, y, w, h) {
  return { kind, x, y, w, h };
}

// Build the whole world from a seed: obstacles, ovens, knife lanes, corn.
export function buildWorld(seed) {
  const next = mulberry32(seed);
  const obstacles = [];
  const ovens = [];
  const knives = [];
  const corn = [];

  // Farmyard: fences along the top and bottom edges with gaps, hay bales to
  // hide behind, a few crates.
  for (let x = 260; x < 1400; x += 260) {
    obstacles.push(makeRect('fence', x, 24, 130, 26));
    obstacles.push(makeRect('fence', x + 60, WORLD_HEIGHT - 50, 130, 26));
  }
  obstacles.push(makeRect('hay', 480, 180, 90, 90));
  obstacles.push(makeRect('hay', 900, 480, 90, 90));
  obstacles.push(makeRect('hay', 1180, 220, 90, 90));
  obstacles.push(makeRect('crate', 640, 560, 70, 70));

  // Barn: crates stacked as a maze and hay bales for cover.
  obstacles.push(makeRect('crate', 1700, 120, 80, 80));
  obstacles.push(makeRect('crate', 1780, 120, 80, 80));
  obstacles.push(makeRect('crate', 1740, 200, 80, 80));
  obstacles.push(makeRect('hay', 2100, 520, 90, 90));
  obstacles.push(makeRect('hay', 2450, 140, 90, 90));
  obstacles.push(makeRect('crate', 2700, 420, 80, 80));
  obstacles.push(makeRect('crate', 2780, 420, 80, 80));

  // Kitchen: tables to dodge around, ovens glowing along the walls.
  obstacles.push(makeRect('table', 3150, 130, 170, 80));
  obstacles.push(makeRect('table', 3600, 520, 170, 80));
  obstacles.push(makeRect('table', 4050, 130, 170, 80));
  ovens.push({ x: 3300, y: 40, w: 150, h: 90, heat: 0 });
  ovens.push({ x: 3850, y: WORLD_HEIGHT - 130, w: 150, h: 90, heat: 0 });
  ovens.push({ x: 4250, y: 40, w: 150, h: 90, heat: 0 });

  // Carving knives sweep up and down their lanes: two in the barn, three in
  // the kitchen. Each lane is a vertical run the blade patrols.
  knives.push({ x: 1950, y1: 120, y2: 600, y: 300, dir: 1, speed: 150 });
  knives.push({ x: 2550, y1: 120, y2: 600, y: 500, dir: -1, speed: 170 });
  knives.push({ x: 3450, y1: 140, y2: 580, y: 200, dir: 1, speed: 190 });
  knives.push({ x: 3950, y1: 140, y2: 580, y: 480, dir: -1, speed: 210 });
  knives.push({ x: 4400, y1: 140, y2: 580, y: 300, dir: 1, speed: 230 });

  // Corn scattered along the run, a little denser where the farmer is slow.
  for (let i = 0; i < 26; i++) {
    const x = 320 + i * 180 + rollFloat(next, -40, 40);
    const y = rollFloat(next, 90, WORLD_HEIGHT - 90);
    if (!hitsObstacle(x, y, 30, obstacles)) corn.push({ x, y, taken: false });
  }

  // Decorative trees guarding the forest gate.
  const trees = [];
  for (let i = 0; i < 14; i++) {
    trees.push({ x: 4600 + rollFloat(next, 0, 480), y: rollFloat(next, 60, WORLD_HEIGHT - 60), r: rollInt(next, 26, 40) });
  }

  return {
    seed,
    obstacles,
    ovens,
    knives,
    corn,
    trees,
    gate: { x: GATE_X, y: 190, w: 60, h: 340 },
    start: { x: 130, y: WORLD_HEIGHT / 2 },
  };
}

// True when the point (with radius) touches any solid obstacle.
export function hitsObstacle(x, y, radius, obstacles) {
  for (const o of obstacles) {
    if (circleHitsRect(x, y, radius, o)) return true;
  }
  return false;
}

// Circle against an axis-aligned rectangle.
export function circleHitsRect(cx, cy, r, rect) {
  const nx = Math.max(rect.x, Math.min(cx, rect.x + rect.w));
  const ny = Math.max(rect.y, Math.min(cy, rect.y + rect.h));
  const dx = cx - nx;
  const dy = cy - ny;
  return dx * dx + dy * dy < r * r;
}

// Move a circle by (dx, dy) one axis at a time, sliding along obstacles
// instead of stopping dead. Returns the actually moved delta.
export function moveWithCollisions(body, dx, dy, obstacles) {
  const r = body.radius;
  let movedX = 0;
  let movedY = 0;
  const tryX = body.x + dx;
  if (!hitsObstacle(tryX, body.y, r, obstacles)) {
    body.x = tryX;
    movedX = dx;
  }
  const tryY = body.y + dy;
  if (!hitsObstacle(body.x, tryY, r, obstacles)) {
    body.y = tryY;
    movedY = dy;
  }
  body.x = Math.max(r, Math.min(WORLD_WIDTH - r, body.x));
  body.y = Math.max(r, Math.min(WORLD_HEIGHT - r, body.y));
  return { x: movedX, y: movedY };
}

// True when nothing solid blocks the straight line between two points. Hay
// bales block sight (the turkey can hide); fences, crates and tables do too.
export function hasLineOfSight(x1, y1, x2, y2, obstacles) {
  const steps = Math.ceil(Math.hypot(x2 - x1, y2 - y1) / 18);
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const x = x1 + (x2 - x1) * t;
    const y = y1 + (y2 - y1) * t;
    for (const o of obstacles) {
      if (x >= o.x && x <= o.x + o.w && y >= o.y && y <= o.y + o.h) return false;
    }
  }
  return true;
}

// Advance the knife blades and the oven glow by dt seconds.
export function updateHazards(world, dt, time) {
  for (const k of world.knives) {
    k.y += k.dir * k.speed * dt;
    if (k.y > k.y2) {
      k.y = k.y2;
      k.dir = -1;
    } else if (k.y < k.y1) {
      k.y = k.y1;
      k.dir = 1;
    }
  }
  for (const o of world.ovens) o.heat = 0.6 + 0.4 * Math.sin(time * 6 + o.x);
}

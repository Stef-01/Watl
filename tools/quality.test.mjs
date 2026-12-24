import assert from "node:assert/strict";

import { createGovernor } from "../src/scene/quality.js";

const LADDER = [{ ratio: 1.5, fps: 60 }, { ratio: 1.12, fps: 60 }, { ratio: 1.12, fps: 30 }, { ratio: 0.8, fps: 30 }];

/** Draw for `seconds` on a device that manages `rates[rung]`, and list every rung visited. */
function run(rates, seconds, governor = createGovernor(LADDER, 1), from = 1) {
  const visited = [];
  let now = from;
  let rung = governor.frame(now);
  while (now < from + seconds) {
    now += 1 / Math.min(rates[rung], LADDER[rung].fps);
    const next = governor.frame(now);
    if (next !== rung) visited.push(next);
    rung = next;
  }
  return { rung, visited, governor, now };
}

// A fast device climbs to the top and never leaves it.
{
  const { rung, visited } = run([60, 60, 60, 60], 600);
  assert.equal(rung, 0);
  assert.deepEqual(visited, [0]);
}

// A device that cannot hold the sharpest rung tries it twice, then settles.
{
  const { rung, visited } = run([35, 60, 60, 60], 600);
  assert.equal(rung, 1);
  assert.deepEqual(visited, [0, 1, 0, 1]);
}

// A slow device reaches a rung it can hold and stays there.
{
  const { rung, visited } = run([12, 20, 30, 30], 600);
  assert.equal(rung, 2);
  assert.ok(visited.length <= 4, `settled after ${visited.length} changes`);
}

// Nothing is below the last rung, however slow the device.
assert.equal(run([5, 6, 7, 8], 600).rung, 3);

// One bad spell does not cost a good device its sharpness.
{
  const first = run([60, 60, 60, 60], 10);
  const spell = run([20, 60, 60, 60], 3, first.governor, first.now);
  assert.equal(spell.rung, 1);
  assert.equal(run([60, 60, 60, 60], 10, first.governor, spell.now).rung, 0);
}

// A pause between frames is not a slow frame.
{
  const governor = createGovernor(LADDER, 0);
  for (let now = 1; now < 300; now += 3) assert.equal(governor.frame(now), 0);
}

console.log("quality governor: ok");

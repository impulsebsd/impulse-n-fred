import { describe, expect, it } from 'vitest';
import { PHYSICS, createEmptyInputFrame } from '../src/contracts';
import { buildSignalSpireLevel } from '../src/data/signalSpireLevel';
import { createSimState, stepSim } from '../src/sim';

function jumpVy(mode: 'signal_spire' | 'coop_mountain', gap: number): number {
  const level = buildSignalSpireLevel();
  const state = createSimState(level, { seed: 3 });
  state.mode = mode;
  state.p1.x = 3;
  state.p1.y = 6;
  state.p1.prevX = 3;
  state.p1.prevY = 6;
  state.p1.grounded = true;
  state.p1.action = 'Idle';
  state.p2.x = 3 + gap;
  state.p2.y = 6;
  state.p2.prevX = 3 + gap;
  state.p2.prevY = 6;
  state.p2.grounded = true;
  state.p2.action = 'Anchor';
  state.rope.currentDistance = gap;
  state.rope.maxDistance = PHYSICS.ROPE_MAX_DISTANCE;
  state.rope.tension = gap > 2 ? 0.8 : 0;
  const input = createEmptyInputFrame();
  input.p1.jump = true;
  input.p1.jumpPressed = true;
  stepSim(state, level, input);
  return state.p1.vy;
}

describe('Signal Spire impulse tether', () => {
  it('builds a climb that stays in the forest band', () => {
    const level = buildSignalSpireLevel();
    expect(level.mode).toBe('signal_spire');
    expect(level.summitY).toBeLessThan(91);
    expect(level.tileList.length).toBeGreaterThan(40);
    expect(level.signs.length).toBeGreaterThan(2);
  });

  it('launches a taut jump and leaves a close jump ordinary', () => {
    const taut = jumpVy('signal_spire', 2.3);
    const close = jumpVy('signal_spire', 0.6);
    expect(taut).toBeGreaterThan(close + 3);
    expect(close).toBeLessThan(PHYSICS.JUMP_FORCE);
  });

  it('does not change mountain jumps', () => {
    const mountain = jumpVy('coop_mountain', 2.3);
    expect(mountain).toBeLessThan(PHYSICS.JUMP_FORCE);
  });
});

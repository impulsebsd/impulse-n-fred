import type { LevelData } from '../contracts';
import { LevelBuilder } from './tileBuilder';

/**
 * Signal Spire — a shorter climb built around the Impulse tether.
 * Rises of ~4 units need a taut rope; easier lips teach the grove.
 * Stays under the mines altitude so the forest backdrop remains.
 */
export function buildSignalSpireLevel(): LevelData {
  const b = new LevelBuilder({
    id: 'signal_spire',
    name: 'Signal Spire',
    mode: 'signal_spire',
    summitY: 74,
    bounds: { minX: -2, maxX: 14, minY: -4, maxY: 86 },
  });

  b.setSpawn({ x: 4.1, y: 2.05 }, { x: 5.5, y: 2.05 });
  b.setSummitZone(3, 73, 5, 3, 74);

  b.fillRect(0, 0, 12, 1, 'SNOW');
  for (let y = 0; y < 80; y++) {
    b.setTile(0, y, 'SOLID', 'DIRT', false);
    b.setTile(11, y, 'SOLID', 'DIRT', false);
  }

  b.addSign({
    x: 4.6,
    y: 2.3,
    title: 'SIGNAL SPIRE',
    text: 'Stand apart until the rope is tight, then jump. A taut tether launches an Impulse.',
  });

  b.addOneWay(2, 4, 3, 'SNOW');
  b.addOneWay(6, 7, 3, 'SNOW');

  b.fillRect(1, 12, 2, 1, 'SNOW');
  b.fillRect(5, 12, 2, 1, 'SNOW');
  b.addSign({
    x: 4.2,
    y: 13.3,
    title: 'IMPULSE',
    text: 'These pads sit at the rope’s limit. Jump while stretched to clear the lip above.',
  });
  b.fillRect(3, 16, 5, 1, 'SNOW');

  b.fillIce(2, 22, 7, 1);
  b.addSign({
    x: 5,
    y: 23.4,
    title: 'ICE',
    text: 'Ice keeps your slide. Anchor with the anchor button so your partner can climb.',
  });

  b.fillRect(1, 27, 3, 1, 'DIRT');
  b.fillRect(7, 31, 3, 1, 'DIRT');
  b.fillRect(1, 35, 3, 1, 'SNOW');
  for (let y = 28; y < 37; y++) {
    b.setTile(1, y, 'SOLID', 'DIRT', true);
    b.setTile(9, y, 'SOLID', 'DIRT', true);
  }

  b.addDarkZone({ minX: 0, maxX: 12, minY: 40, maxY: 52 });
  b.addFallingBlock({ id: 'spire_fb1', x: 2, y: 44, w: 3, h: 0.6, terrain: 'DIRT' });
  b.addFallingBlock({ id: 'spire_fb2', x: 6.5, y: 44, w: 3, h: 0.6, terrain: 'DIRT' });
  b.addSign({
    x: 5,
    y: 45.2,
    title: 'CRUMBLE',
    text: 'These slabs shake, then fall. Cross together or one of you gets left in the dark.',
  });

  b.addColorPlatform({ id: 'spire_k', x: 1.2, y: 50, w: 3, h: 0.7, owner: 'krunked' });
  b.addColorPlatform({ id: 'spire_f', x: 6.6, y: 50, w: 3, h: 0.7, owner: 'fred' });
  b.addSign({
    x: 5,
    y: 51.2,
    title: 'COLORS',
    text: 'Pink holds Impulse. Emerald holds N-Fred. Each bloom only carries its penguin.',
  });

  b.addSwingPlatform({
    id: 'spire_swing',
    pivotX: 6,
    pivotY: 60,
    w: 3,
    h: 0.45,
    radius: 3.2,
    maxDisplacement: 1.3,
    swingTime: 2.2,
    windDriven: false,
  });

  b.fillRect(1, 63, 3, 1, 'SNOW');
  b.fillRect(7, 67, 3, 1, 'SNOW');
  b.addWindZone({
    id: 'spire_gale',
    minX: 0,
    maxX: 12,
    minY: 60,
    maxY: 73,
    dir: 1,
    activeTime: 3,
    waitTime: 2.4,
    constant: false,
    strength: 1,
  });

  b.fillRect(2, 72, 8, 1, 'SNOW');
  b.addSign({
    x: 6,
    y: 73.5,
    title: 'BEACON',
    text: 'The spire beacon is lit. Step into the banner to finish the ascent.',
  });

  const waypoints = [];
  for (let y = 3; y <= 74; y += 4) {
    waypoints.push({ x: y % 8 < 4 ? 3.2 : 7.2, y });
  }
  b.addWaypoints(waypoints);

  return b.build();
}

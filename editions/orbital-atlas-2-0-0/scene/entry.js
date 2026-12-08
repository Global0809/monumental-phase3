import { makePhase3Player } from './archive-engine.js';
import { ArchiveGL } from './webgl.js';
import { OrbitalField } from './orbital-field.js';
window.createPhase3Player = async function (records) {
  const field=await OrbitalField.load();
  const player = makePhase3Player(records,ArchiveGL);
  player.renderer.field=field;
  player.renderer.records=records;
  {
    // Use the real tracker with the same camera, placement matrices, reticle and timing.
    player.drawTracker = delta => {
      const mode = player.isDragging && player.pressDistance >= 6 ? 'drag' : player.hasLink ? 'hover' : 'idle';
      player.tracker.update({
        camera: { position: player.camera, viewProjection: player.viewProjection },
        cursor: mode, delta, getMatrix: player.tower.getWorldMatrix,
        isFocused: Boolean(player.focused), isHovering: Boolean(player.hover),
        pointer: player.isPointerInside && !player.isTouch && !player.isOverInterface
          ? { x: (player.pointerTarget.x + 1) * 0.5 * innerWidth,
              y: (1 - player.pointerTarget.y) * 0.5 * innerHeight } : undefined,
      });
    };
  }
  return player;
};

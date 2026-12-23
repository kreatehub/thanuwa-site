import type { ComponentChildren } from 'preact';
import { Scene3D } from '../../ui/Scene3D';
import type { SceneKind } from '../../ui/three/stage';
import { Wave } from '../../ui/Wave';

/** The coloured page header band with its realistic 3D scene and the wave underneath. */
export function Band({
  colour,
  title,
  lead,
  art,
  scene = 'guitar',
}: {
  colour: string;
  title: string;
  lead: ComponentChildren;
  art?: ComponentChildren;
  scene?: SceneKind;
}) {
  return (
    <>
      <div class="band" style={`--c:${colour}`}>
        <div class="wrap">
          <div>
            <h2>{title}</h2>
            {lead}
          </div>
          {art ?? (
            <div class="band3d">
              <Scene3D kind={scene} />
            </div>
          )}
        </div>
      </div>
      <Wave colour={colour} />
    </>
  );
}

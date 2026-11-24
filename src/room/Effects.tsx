import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing';

/**
 * The postprocessing pass, kept out of the main room chunk. Bloom is optional
 * (weak GPUs and touch devices skip it), so the library should not be
 * downloaded by those visitors at all. Room.tsx loads this with React.lazy.
 */
export function BloomEffects({
  threshold,
  intensity,
  vignette,
}: {
  threshold: number;
  intensity: number;
  vignette: number;
}) {
  return (
    // multisampling: with the composer on, the canvas's own antialias no
    // longer applies, and every 1px outline in the room turns to stair-steps.
    <EffectComposer multisampling={4}>
      <Bloom luminanceThreshold={threshold} luminanceSmoothing={0.28} intensity={intensity} mipmapBlur />
      <Vignette offset={0.32} darkness={vignette} eskil={false} />
    </EffectComposer>
  );
}

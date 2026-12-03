import * as React from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import {
  ContactShadows,
  Edges,
  Html,
  OrbitControls,
  Text,
  useDetectGPU,
  useTexture,
} from '@react-three/drei';
import * as THREE from 'three';
import {
  CAUTION_BOARD,
  EASTER_EGG_FACT,
  HINTS,
  NAV_LABEL,
  POLAROID_NOTES,
  SECTION_ORDER,
  SITE_URL,
  type SectionId,
} from './content';
import { LOGOS } from './logos';

/**
 * Bloom is a separate chunk: low-tier and touch devices never enable it, so
 * they should never pay to download the postprocessing library either.
 */
const BloomEffects = React.lazy(() =>
  import('./Effects').then((m) => ({ default: m.BloomEffects })),
);

/** troika (drei's Text) cannot read woff2 — this is the self-hosted TTF. */
const FONT_MONO = '/fonts/dmmono-500.ttf';

/* ------------------------------------------------------------------ *
 * Palette. The room is drawn, not photographed: matte surfaces, and an
 * outline on every edge so objects read as marker strokes in 3D.
 *
 * Two of them. Only what the light changes lives here — walls, floor,
 * outline, sky, the lights themselves. Books, notes and logos are the same
 * objects by day as by night, so they keep their own colours.
 * ------------------------------------------------------------------ */
export type Theme = 'night' | 'day';

const NIGHT = {
  wall: '#141D24',
  wallBack: '#111A20',
  ceiling: '#0B1217',
  floor: '#10181E',
  /** the outline every box is drawn with */
  edge: '#EDE9E0',
  edgeOpacity: 0.78,
  chalk: '#EDE9E0',
  amber: '#F0B457',
  wood: '#2A2119',
  woodTop: '#33291E',
  woodShelf: '#3A2E22',
  woodBack: '#241C15',
  board: '#D9D3C4',
  cork: '#6B4E32',
  flare: '#FF6B5B',
  cool: '#6FD3E0',
  rug: ['#332419', '#4A3524', '#3A2A1D'] as [string, string, string],
  sky: '#1B4257',
  skyline: '#050B0E',
  orb: '#F5E4B8',
  orbGlow: 1.8,
  bg: '#080D10',
  ambient: { intensity: 0.7, color: '#8FA6B4' },
  sun: { intensity: 0.62, color: '#7FB6DA' },
  windowLight: { intensity: 2.6, color: '#79B0D2' },
  shaft: { color: '#79B0D2', opacity: 0.055, pool: 'rgba(120,175,215,0.8)', poolOpacity: 0.3 },
  lampOn: true,
  screenGlow: 0.5,
  bloom: { threshold: 0.72, intensity: 0.85 },
  vignette: 0.55,
  contact: 0.55,
  floorSeam: 'rgba(0,0,0,0.85)',
  floorShine: 'rgba(237,233,224,0.075)',
};

type Palette = typeof NIGHT;

const DAY: Palette = {
  wall: '#E4DED3',
  wallBack: '#ECE7DE',
  ceiling: '#F2EEE7',
  floor: '#B9976F',
  edge: '#26323A',
  edgeOpacity: 0.82,
  chalk: '#EDE9E0',
  amber: '#E09A2E',
  wood: '#5A4532',
  woodTop: '#7A5D42',
  woodShelf: '#8A6A4C',
  woodBack: '#6A513B',
  board: '#F4F1EA',
  cork: '#A47A50',
  flare: '#F2604F',
  cool: '#4FBFCF',
  rug: ['#C7B59A', '#9C7F5E', '#D6C6AC'],
  sky: '#8CC4E8',
  skyline: '#6E8798',
  orb: '#FFF2C9',
  orbGlow: 1.2,
  bg: '#E9E4DA',
  ambient: { intensity: 1.15, color: '#FFF7EC' },
  sun: { intensity: 1.5, color: '#FFE6C2' },
  windowLight: { intensity: 2.2, color: '#FFE2B0' },
  shaft: { color: '#FFE2A8', opacity: 0.14, pool: 'rgba(255,226,170,0.9)', poolOpacity: 0.32 },
  lampOn: false,
  screenGlow: 0.35,
  bloom: { threshold: 0.92, intensity: 0.4 },
  vignette: 0.22,
  contact: 0.35,
  floorSeam: 'rgba(60,40,20,0.45)',
  floorShine: 'rgba(255,255,255,0.18)',
};

const PALETTES: Record<Theme, Palette> = { night: NIGHT, day: DAY };
const PaletteContext = React.createContext<Palette>(NIGHT);
const usePalette = () => React.useContext(PaletteContext);

/** Where the camera sits, and what it looks at, for every focusable object. */
type Pose = { pos: [number, number, number]; target: [number, number, number] };

/** Camera flight duration. The drawer and canvas shift use the same figure and
 *  the same curve in room.css, so the three read as one gesture. */
const FLIGHT_SECONDS = 0.75;

const HOME: Pose = { pos: [0.55, 1.66, 4.75], target: [0.45, 1.44, -2.0] };
/** Portrait screens get their own framing — see the note in Rig. Aimed at
 *  the middle of the back wall (roadmap, polaroids, desk) and pulled back with
 *  a wider lens, so a phone sees the room rather than a crop of it. */
const HOME_PORTRAIT: Pose = { pos: [-0.2, 2.1, 5.6], target: [-0.2, 1.55, -2.9] };
/** The guided tour pans from one spot: the camera turns, it does not travel. */
const PANORAMA_POS: [number, number, number] = [0.55, 1.95, 5.4];
const FOV = 42;
const FOV_PORTRAIT = 52;

const POSES: Record<SectionId, Pose> = {
  whiteboard: { pos: [-1.0, 2.0, 0.5], target: [-1.0, 2.0, -2.9] },
  corkboard: { pos: [2.85, 2.25, 0.8], target: [2.85, 2.25, -2.9] },
  pegboard: { pos: [2.85, 1.1, 1.0], target: [2.85, 1.02, -2.9] },
  shelf: { pos: [-3.5, 1.38, 0.1], target: [-3.5, 1.28, -2.85] },
  bookcase: { pos: [4.3, 1.25, -0.45], target: [4.3, 1.05, -2.7] },
  camera: { pos: [-3.3, 1.02, -1.15], target: [-3.3, 0.7, -2.35] },
  polaroids: { pos: [1.05, 2.2, 0.35], target: [1.05, 2.2, -2.9] },
  laptop: { pos: [-0.35, 1.24, 0.55], target: [-0.35, 1.02, -1.02] },
  phone: { pos: [0.9, 1.1, 0.35], target: [0.9, 0.79, -0.7] },
};

/* ------------------------------------------------------------------ *
 * Building blocks
 * ------------------------------------------------------------------ */

type BoxProps = {
  position?: [number, number, number];
  rotation?: [number, number, number];
  size: [number, number, number];
  color?: string;
  edge?: string | false;
  emissive?: string;
  emissiveIntensity?: number;
  roughness?: number;
  metalness?: number;
  shadow?: boolean;
};

/**
 * A box with a chalk outline — the unit the whole room is drawn from.
 *
 * Deliberately NOT bevelled. A RoundedBox has no hard edges left for
 * <Edges> to find, so the outline shatters into floating dashes across every
 * bevel facet. The outline is the whole look; the bevel was the thing that
 * had to go.
 *
 * The faces are pushed back a hair with polygonOffset. Without it the outline
 * sits exactly on its own face, the two tie in the depth buffer, and the line
 * breaks into dashes wherever the face wins — worst on thin and distant boxes.
 */
const FACE_OFFSET = { polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 };

function Outline({ threshold, color }: { threshold: number; color?: string }) {
  const C = usePalette();
  return (
    <Edges
      threshold={threshold}
      color={color ?? C.edge}
      lineWidth={1.15}
      transparent
      opacity={C.edgeOpacity}
    />
  );
}

function Box({
  position,
  rotation,
  size,
  color,
  edge,
  emissive,
  emissiveIntensity = 1,
  roughness = 0.9,
  metalness = 0,
  shadow = false,
}: BoxProps) {
  const C = usePalette();
  return (
    <mesh position={position} rotation={rotation} castShadow={shadow} receiveShadow={shadow}>
      <boxGeometry args={size} />
      <meshStandardMaterial
        color={color ?? C.wood}
        roughness={roughness}
        metalness={metalness}
        emissive={emissive ?? '#000000'}
        emissiveIntensity={emissive ? emissiveIntensity : 0}
        {...FACE_OFFSET}
      />
      {edge !== false && <Outline threshold={15} color={edge} />}
    </mesh>
  );
}

function Cylinder({
  position,
  rotation,
  size,
  color,
  edge,
  metalness = 0,
  roughness = 0.9,
  shadow = false,
}: {
  position: [number, number, number];
  rotation?: [number, number, number];
  /** [radiusTop, radiusBottom, height, segments] */
  size: [number, number, number, number];
  color?: string;
  edge?: string | false;
  metalness?: number;
  roughness?: number;
  shadow?: boolean;
}) {
  const C = usePalette();
  return (
    <mesh position={position} rotation={rotation} castShadow={shadow} receiveShadow={shadow}>
      <cylinderGeometry args={size} />
      <meshStandardMaterial
        color={color ?? C.wood}
        roughness={roughness}
        metalness={metalness}
        {...FACE_OFFSET}
      />
      {edge !== false && <Outline threshold={20} color={edge} />}
    </mesh>
  );
}

/* ------------------------------------------------------------------ *
 * Surfaces and light shapes, painted to canvases
 * ------------------------------------------------------------------ */

/**
 * Module-level ramp definitions. A new array on every render would rebuild the
 * canvas texture each time Atmosphere re-renders (every drawer open/close).
 */
const CONE_RAMP: [number, string][] = [
  [0, 'rgba(0,0,0,0)'],
  [0.55, 'rgba(120,120,120,1)'],
  [1, 'rgba(255,255,255,1)'],
];
const SHAFT_RAMP: [number, string][] = [
  [0, 'rgba(0,0,0,0)'],
  [0.35, 'rgba(90,90,90,1)'],
  [1, 'rgba(255,255,255,1)'],
];
/** Steam is faint at the mug, fades in, then vanishes before the ceiling. */
const STEAM_RAMP: [number, string][] = [
  [0, 'rgba(255,255,255,0)'],
  [0.4, 'rgba(255,255,255,0.7)'],
  [1, 'rgba(255,255,255,0)'],
];
/** One shared warm colour, so the rug pool texture is never rebuilt. */
const RUG_POOL = 'rgba(240,180,87,0.6)';

/** A vertical alpha ramp. Light with a hard edge reads as a solid object. */
function useRampTexture(stops: [number, string][]) {
  const texture = React.useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 4;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    const grad = ctx.createLinearGradient(0, 128, 0, 0);
    for (const [at, colour] of stops) grad.addColorStop(at, colour);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 4, 128);
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [stops]);
  React.useEffect(() => () => texture?.dispose(), [texture]);
  return texture;
}

/** A radial pool, for where light lands. */
function usePoolTexture(colour: string) {
  const texture = React.useMemo(() => {
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grad.addColorStop(0, colour);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [colour]);
  React.useEffect(() => () => texture?.dispose(), [texture]);
  return texture;
}

/** Floorboards, drawn the way the rest of the room is: lines, not photographs. */
function useFloorTexture() {
  const C = usePalette();
  const texture = React.useMemo(() => {
    const w = 96;
    const h = 256;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.fillStyle = C.floor;
    ctx.fillRect(0, 0, w, h);
    // the seam between planks, and one butt joint per board
    ctx.strokeStyle = C.floorSeam;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(1, 0);
    ctx.lineTo(1, h);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.moveTo(0, 1);
    ctx.lineTo(w, 1);
    ctx.stroke();
    // a faint highlight so a board has a top and a bottom
    ctx.strokeStyle = C.floorShine;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(3, 0);
    ctx.lineTo(3, h);
    ctx.stroke();
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(26, 5);
    t.anisotropy = 8;
    return t;
  }, [C]);
  React.useEffect(() => () => texture?.dispose(), [texture]);
  return texture;
}

/* ------------------------------------------------------------------ *
 * Hotspot — anything clickable in the room
 * ------------------------------------------------------------------ */

function Hotspot({
  id,
  labelAt,
  active,
  tourFocus,
  reducedMotion,
  onOpen,
  children,
}: {
  id: SectionId;
  /** where the floating label hangs, in world space */
  labelAt: [number, number, number];
  active: SectionId | null;
  tourFocus?: SectionId | null;
  reducedMotion: boolean;
  onOpen: (id: SectionId) => void;
  children: React.ReactNode;
}) {
  const [hovered, setHovered] = React.useState(false);
  const group = React.useRef<THREE.Group>(null);
  const lift = React.useRef<THREE.Group>(null);
  const lit = hovered || active === id || tourFocus === id;
  const C = usePalette();

  // A few centimetres of lift is enough to say "this is alive" without
  // disturbing the object's place on the wall or desk.
  useFrame((_, delta) => {
    if (!lift.current) return;
    if (reducedMotion) {
      lift.current.position.y = lit ? 0.055 : 0;
      return;
    }
    const t = 1 - Math.exp(-12 * delta);
    lift.current.position.y += ((lit ? 0.055 : 0) - lift.current.position.y) * t;
  });

  // Walk the subtree and warm every outline. Cheaper than threading a
  // colour prop through every primitive, and it catches nested meshes.
  // drei's Edges is a LineSegments2 (fat lines), not a three LineSegments —
  // checking for the latter is why hover used to tint nothing at all.
  // Runs after the palette changes too, so a theme switch cannot leave a
  // stale highlight colour behind.
  React.useEffect(() => {
    const g = group.current;
    if (!g) return;
    g.traverse((o) => {
      if (!(o as unknown as { isLineSegments2?: boolean }).isLineSegments2) return;
      const mat = (o as THREE.Mesh).material as THREE.Material & { color?: THREE.Color; opacity: number };
      if (!mat?.color) return;
      mat.color.set(lit ? C.amber : C.edge);
      mat.opacity = lit ? 1 : C.edgeOpacity;
    });
  }, [lit, C]);

  React.useEffect(() => {
    document.body.style.cursor = hovered ? 'pointer' : 'auto';
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, [hovered]);

  return (
    <group
      ref={group}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
      }}
      onPointerOut={() => setHovered(false)}
      onClick={(e) => {
        e.stopPropagation();
        onOpen(id);
      }}
    >
      <group ref={lift}>{children}</group>
      {/* Kept mounted and hidden with CSS. Unmounting nine drei portals in the
          same frame the drawer opens cost a ~65ms hitch — the visible glitch.
          The label is a real button: it names the object, so clicking it should
          do what clicking the object does, and that also gives the room nine
          keyboard-reachable entry points it did not have before. */}
      <Html position={labelAt} center zIndexRange={[20, 0]} wrapperClass="room-label-wrap">
        <button
          type="button"
          className={`room-label${lit ? ' is-lit' : ''}${active ? ' is-away' : ''}`}
          tabIndex={active ? -1 : 0}
          aria-label={`${NAV_LABEL[id]}. ${HINTS[id]}`}
          onClick={(e) => {
            e.stopPropagation();
            onOpen(id);
          }}
          onPointerEnter={() => setHovered(true)}
          onPointerLeave={() => setHovered(false)}
          onFocus={() => setHovered(true)}
          onBlur={() => setHovered(false)}
        >
          {NAV_LABEL[id]}
          <span className="room-hint" aria-hidden="true">{HINTS[id]}</span>
        </button>
      </Html>
    </group>
  );
}

/* ------------------------------------------------------------------ *
 * A clock on the back wall, always showing Dhaka time
 * ------------------------------------------------------------------ */

const DHAKA_TIME = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Dhaka',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

function WallClock() {
  const C = usePalette();
  const [time, setTime] = React.useState(() => DHAKA_TIME.format(new Date()));
  React.useEffect(() => {
    const tick = () => setTime(DHAKA_TIME.format(new Date()));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, []);

  const [hours, minutes] = time.split(':').map(Number);
  const hourAngle = -((hours % 12) + minutes / 60) * (Math.PI / 6);
  const minuteAngle = -minutes * (Math.PI / 30);

  return (
    // Above and to the right of the bookcase: the Education label sits well
    // below it, so the two never collide.
    <group position={[4.4, 2.6, WALL_Z + 0.1]}>
      {/* brass case and cream face */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.25, 0.25, 0.06, 40]} />
        <meshStandardMaterial
          color="#B8894A"
          metalness={0.55}
          roughness={0.4}
          emissive="#8A5A22"
          emissiveIntensity={0.25}
        />
        <Outline threshold={40} color={C.edge} />
      </mesh>
      <mesh position={[0, 0, 0.032]}>
        <circleGeometry args={[0.215, 40]} />
        <meshStandardMaterial
          color="#F4EADA"
          emissive="#C9BFA8"
          emissiveIntensity={0.35}
          roughness={0.7}
        />
      </mesh>
      {/* hour numerals and the remaining tick marks */}
      <Ink position={[0, 0.15, 0.036]} size={0.055} color="#1E2A31" anchorX="center">12</Ink>
      <Ink position={[0.15, 0, 0.036]} size={0.055} color="#1E2A31" anchorX="center">3</Ink>
      <Ink position={[-0.15, 0, 0.036]} size={0.055} color="#1E2A31" anchorX="center">9</Ink>
      {Array.from({ length: 12 }, (_, i) => {
        if (i % 3 === 0) return null;
        const a = (i / 12) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.sin(a) * 0.18, Math.cos(a) * 0.18, 0.036]} rotation={[0, 0, -a]}>
            <planeGeometry args={[0.008, 0.022]} />
            <meshBasicMaterial color="#6B6355" />
          </mesh>
        );
      })}
      <group rotation={[0, 0, hourAngle]}>
        <Box position={[0, 0.055, 0.042]} size={[0.02, 0.11, 0.008]} color="#1E2A31" edge={false} />
      </group>
      <group rotation={[0, 0, minuteAngle]}>
        <Box position={[0, 0.085, 0.046]} size={[0.012, 0.17, 0.008]} color="#1E2A31" edge={false} />
      </group>
      <mesh position={[0, 0, 0.05]}>
        <sphereGeometry args={[0.022, 10, 8]} />
        <meshStandardMaterial color="#D6542F" metalness={0.3} roughness={0.5} />
      </mesh>
      {/* Both on the face: a label below the dial would collide with the
          Education pill now that the clock sits lower. */}
      <Ink position={[0, -0.09, 0.038]} size={0.032} color="#1E2A31" anchorX="center">
        {`${time} DHAKA`}
      </Ink>
    </group>
  );
}

/* ------------------------------------------------------------------ *
 * A folding floor sign: work in progress, updates coming soon
 * ------------------------------------------------------------------ */

function CautionBoard() {
  const C = usePalette();
  const title = CAUTION_BOARD.title.split('\n');
  const footer = CAUTION_BOARD.footer.split('\n');
  // A lamp-lit night room needs the sign to carry its own light; in day it
  // should just be paper-bright, not glowing.
  const glow = C.lampOn ? 0.35 : 0.05;
  const planks = [
    { x: -0.225, c: '#A9743F' },
    { x: 0, c: '#B98650' },
    { x: 0.225, c: '#9E6B39' },
  ];
  return (
    <group position={[2.4, 0, 0.6]} rotation={[0, -0.42, 0]} scale={0.78}>
      {/* a framed wooden placard: three planks, a dark rail and nail heads */}
      <Box position={[0, 0.58, 0]} size={[0.72, 1.14, 0.035]} color="#3E2B1B" emissive="#2A1B10" emissiveIntensity={glow} shadow />
      {planks.map((p) => (
        <Box
          key={p.x}
          position={[p.x, 0.58, 0.021]}
          size={[0.215, 1.06, 0.012]}
          color={p.c}
          emissive="#8A5A2A"
          emissiveIntensity={glow}
          edge={false}
        />
      ))}
      {[-0.3, 0.3].map((x) => (
        <Box
          key={`strut-${x}`}
          position={[x, 0.5, -0.24]}
          rotation={[-0.32, 0, 0]}
          size={[0.045, 1.0, 0.025]}
          color="#5A3B23"
          emissive="#3A2416"
          emissiveIntensity={glow}
        />
      ))}
      <Box position={[-0.31, 0.025, 0.02]} size={[0.13, 0.05, 0.13]} color="#4A3020" />
      <Box position={[0.31, 0.025, 0.02]} size={[0.13, 0.05, 0.13]} color="#4A3020" />
      {[-0.28, 0.28].map((x) =>
        [0.18, 0.98].map((y) => (
          <mesh key={`nail-${x}-${y}`} position={[x, y, 0.03]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.011, 0.011, 0.008, 10]} />
            <meshStandardMaterial color="#9AA3A6" metalness={0.7} roughness={0.35} />
          </mesh>
        )),
      )}

      <group
        position={[0, 0, 0.03]}
        onClick={(e) => e.stopPropagation()}
        onPointerOver={(e) => e.stopPropagation()}
      >
        <Ink position={[0, 1.0, 0]} size={0.085} color="#F4EADA" anchorX="center" bold>
          {CAUTION_BOARD.headline}
        </Ink>
        {/* crossed wrench and screwdriver in a painted circular badge */}
        <mesh position={[0, 0.71, 0]}>
          <ringGeometry args={[0.13, 0.15, 32]} />
          <meshBasicMaterial color="#F0B457" side={THREE.DoubleSide} />
        </mesh>
        <group position={[0, 0.71, 0.002]}>
          <Box rotation={[0, 0, 0.62]} size={[0.022, 0.18, 0.003]} color="#F4EADA" emissive="#F4EADA" emissiveIntensity={0.55} edge={false} />
          <Box position={[0.052, 0.072, 0]} rotation={[0, 0, 0.62]} size={[0.055, 0.02, 0.003]} color="#F4EADA" emissive="#F4EADA" emissiveIntensity={0.55} edge={false} />
          <Box rotation={[0, 0, -0.62]} size={[0.018, 0.17, 0.003]} color="#F0B457" emissive="#F0B457" emissiveIntensity={0.6} edge={false} />
          <Box position={[-0.048, -0.07, 0]} rotation={[0, 0, -0.62]} size={[0.03, 0.028, 0.003]} color="#F0B457" emissive="#F0B457" emissiveIntensity={0.6} edge={false} />
        </group>
        {title.map((line, i) => (
          <Ink key={`title-${i}`} position={[0, 0.42 - i * 0.09, 0]} size={0.062} color="#F4EADA" anchorX="center" bold>
            {line}
          </Ink>
        ))}
        {footer.map((line, i) => (
          <Ink key={`footer-${i}`} position={[0, 0.15 - i * 0.075, 0]} size={0.048} color="#F4EADA" anchorX="center" bold>
            {line}
          </Ink>
        ))}
      </group>
    </group>
  );
}

/* ------------------------------------------------------------------ *
 * The room
 * ------------------------------------------------------------------ */

const WALL_Z = -3;

function Shell() {
  const C = usePalette();
  const boards = useFloorTexture();
  return (
    <group>
      {/* floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[14, 10]} />
        <meshStandardMaterial color={C.floor} roughness={1} map={boards ?? undefined} />
      </mesh>
      {/* back wall */}
      <mesh position={[0, 2, WALL_Z - 0.05]} receiveShadow>
        <planeGeometry args={[14, 6]} />
        <meshStandardMaterial color={C.wallBack} roughness={1} />
      </mesh>
      {/* left wall */}
      <mesh rotation={[0, Math.PI / 2, 0]} position={[-5.2, 2, 0]}>
        <planeGeometry args={[10, 6]} />
        <meshStandardMaterial color={C.wall} roughness={1} />
      </mesh>
      {/* right wall */}
      <mesh rotation={[0, -Math.PI / 2, 0]} position={[5.2, 2, 0]}>
        <planeGeometry args={[10, 6]} />
        <meshStandardMaterial color={C.wall} roughness={1} />
      </mesh>
      {/*
        Ceiling. Front face points down, so it closes the box from inside and is
        simply culled from above — which matters, because at maxDistance and
        minPolarAngle the camera sits well above y=3.2, and a double-sided
        ceiling would hide the entire room from there.
      */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 3.2, -0.4]}>
        <planeGeometry args={[14, 10]} />
        <meshStandardMaterial color={C.ceiling} roughness={1} />
      </mesh>

      {/* skirting on all three walls, not just the back, so the floor meets
          something everywhere it is visible */}
      {/* each stands a few cm proud of its wall: flush against it, the wall
          and the box's back face tie in the depth buffer and the outline
          flickers along the whole run */}
      <Box position={[0, 0.06, WALL_Z + 0.03]} size={[10.3, 0.12, 0.06]} color={C.wall} />
      <Box position={[-5.12, 0.06, -0.4]} size={[0.06, 0.12, 5.2]} color={C.wall} />
      <Box position={[5.12, 0.06, -0.4]} size={[0.06, 0.12, 5.2]} color={C.wall} />
      {/* and a line where wall meets ceiling */}
      <Box position={[0, 3.13, WALL_Z + 0.05]} size={[10.3, 0.05, 0.05]} color={C.wall} />

      {/* rug: a border and a lighter field, so it reads as a thing on the floor
          rather than a slightly different shade of dark */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.2, 0.012, 0.35]}>
        <circleGeometry args={[2.9, 44]} />
        <meshStandardMaterial color={C.rug[0]} roughness={1} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.2, 0.014, 0.35]}>
        <ringGeometry args={[2.62, 2.72, 44]} />
        <meshStandardMaterial color={C.rug[1]} roughness={1} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.2, 0.014, 0.35]}>
        <circleGeometry args={[2.3, 40]} />
        <meshStandardMaterial color={C.rug[2]} roughness={1} />
      </mesh>
    </group>
  );
}

/**
 * A few lit windows in the city. Each brightens on its own slow cycle, so the
 * skyline feels occupied without turning into a screensaver. Nine tiny quads,
 * one useFrame, and nothing at all in day mode.
 */
function SkylineLights({
  buildings,
  still,
}: {
  buildings: { x: number; h: number }[];
  still: boolean;
}) {
  const mats = React.useRef<(THREE.MeshBasicMaterial | null)[]>([]);
  useFrame((state) => {
    if (still) return;
    const t = state.clock.elapsedTime;
    mats.current.forEach((m, i) => {
      if (!m) return;
      const phase = t * (0.3 + (i % 4) * 0.08) + i * 1.9;
      m.opacity = 0.16 + Math.max(0, Math.sin(phase)) * 0.52;
    });
  });
  return (
    <group>
      {buildings.map((b, i) => (
        <mesh key={i} position={[b.x * 0.74 + 0.025, -0.575 + b.h * 0.55, 0.021]}>
          <planeGeometry args={[0.02, 0.015]} />
          <meshBasicMaterial
            ref={(m) => {
              mats.current[i] = m;
            }}
            color="#F0B457"
            transparent
            opacity={0.4}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      ))}
    </group>
  );
}

/** Night city outside, so the room is somewhere and not nowhere. */
function Window({ still }: { still: boolean }) {
  const C = usePalette();
  const buildings = React.useMemo(
    () =>
      Array.from({ length: 9 }, (_, i) => ({
        x: -0.95 + i * 0.24,
        h: 0.25 + ((i * 37) % 11) / 16,
      })),
    [],
  );
  return (
    <group position={[-3.5, 2.35, WALL_Z + 0.04]}>
      <mesh>
        <planeGeometry args={[1.8, 1.15]} />
        <meshStandardMaterial color={C.sky} emissive={C.sky} emissiveIntensity={0.95} />
      </mesh>
      {buildings.map((b, i) => (
        <mesh key={i} position={[b.x * 0.74, -0.575 + (b.h * 0.7) / 2, 0.02]}>
          <planeGeometry args={[0.14, b.h * 0.7]} />
          <meshStandardMaterial color={C.skyline} />
        </mesh>
      ))}
      {C.lampOn && <SkylineLights buildings={buildings} still={still} />}
      <mesh position={[0.52, 0.3, 0.03]}>
        <circleGeometry args={[0.14, 20]} />
        <meshStandardMaterial color={C.orb} emissive={C.orb} emissiveIntensity={C.orbGlow} />
      </mesh>
      {/* Frame as four bars — a solid panel here would board the window up. */}
      <Box position={[0, 0.615, 0.03]} size={[1.94, 0.09, 0.07]} color={C.wall} />
      <Box position={[0, -0.615, 0.03]} size={[1.94, 0.09, 0.07]} color={C.wall} />
      <Box position={[-0.925, 0, 0.03]} size={[0.09, 1.32, 0.07]} color={C.wall} />
      <Box position={[0.925, 0, 0.03]} size={[0.09, 1.32, 0.07]} color={C.wall} />
      {/* mullions */}
      <Box position={[0, 0, 0.03]} size={[0.05, 1.15, 0.05]} color={C.wall} />
      <Box position={[0, 0, 0.03]} size={[1.8, 0.05, 0.05]} color={C.wall} />
      {/* the sky spills a little light back into the room */}
      <pointLight
        position={[0, -0.3, 1.1]}
        intensity={C.windowLight.intensity}
        distance={7}
        decay={2}
        color={C.windowLight.color}
      />
    </group>
  );
}

/** Ink on a light surface. Shared by every label written on an object. */
function Ink({
  children,
  position,
  rotation,
  size = 0.05,
  color = '#1E2A31',
  anchorX = 'left',
  maxWidth,
  bold = false,
}: {
  children: string;
  position: [number, number, number];
  /** Small text lying flat on a surface needs to face up, not at the camera. */
  rotation?: [number, number, number];
  size?: number;
  color?: string;
  anchorX?: 'left' | 'center' | 'right';
  maxWidth?: number;
  /** The self-hosted mono TTF has no bold face; a hairline second pass does it. */
  bold?: boolean;
}) {
  const pass = (dx: number, key?: string) => (
    <Text
      key={key}
      font={FONT_MONO}
      position={[position[0] + dx, position[1], position[2]]}
      rotation={rotation}
      fontSize={size}
      color={color}
      anchorX={anchorX}
      anchorY="middle"
      maxWidth={maxWidth}
      letterSpacing={0.04}
      raycast={() => null}
    >
      {children}
    </Text>
  );
  return bold ? (
    <>
      {pass(0, 'a')}
      {pass(0.004, 'b')}
    </>
  ) : (
    pass(0)
  );
}

/** Months since Jan 2023, the left edge of the roadmap's time axis. */
const monthsSince2023 = (y: number, m: number) => (y - 2023) * 12 + (m - 1);
function nowMonth() {
  const d = new Date();
  return monthsSince2023(d.getFullYear(), d.getMonth() + 1) + 1;
}
/**
 * The axis grows with the calendar so the current role's bar keeps moving
 * right instead of freezing at a hard-coded 2026 edge. A little headroom keeps
 * the live bar off the right margin.
 */
const AXIS_MONTHS = Math.max(48, nowMonth() + 6);
const AXIS_YEARS = Math.ceil(AXIS_MONTHS / 12);

function Whiteboard() {
  const C = usePalette();
  // Swimlanes: one bar per role, placed on a real time axis — each starts the
  // month the role did and ends the month it ended, so the wall tells the true
  // story (Sheba first, Riseup PM now) before you ever click it. Dates mirror
  // the Experience entries in content.ts.
  const [hoveredBar, setHoveredBar] = React.useState<number | null>(null);
  const end = nowMonth();
  const lanes = [
    { from: monthsSince2023(2025, 12), to: end, c: C.amber, label: 'RISEUP LABS · PM, B2B', when: 'Dec 2025 — now' },
    { from: monthsSince2023(2024, 10), to: monthsSince2023(2025, 11), c: C.cool, label: 'SHEBA · PRODUCT MANAGER', when: 'Oct 2024 — Nov 2025' },
    { from: monthsSince2023(2024, 4), to: monthsSince2023(2024, 9), c: C.cool, label: 'SHEBA · APM', when: 'Apr 2024 — Sep 2024' },
    // Six-month trainee programme, per the Experience entry in content.ts.
    { from: monthsSince2023(2023, 1), to: monthsSince2023(2023, 7), c: C.flare, label: 'RISEUP LABS · QA', when: 'Jan 2023 — Jun 2023' },
  ];
  const AX0 = -1.12;
  const AXW = 2.12;
  const x = (month: number) => AX0 + (month / AXIS_MONTHS) * AXW;
  const ys = [0.34, 0.1, -0.14, -0.38];

  return (
    <group position={[-1.0, 2.0, WALL_Z + 0.04]}>
      <Box
        size={[2.6, 1.5, 0.07]}
        color={C.board}
        roughness={1}
        emissive={C.board}
        emissiveIntensity={0.3}
      />
      <Ink position={[AX0, 0.62, 0.05]} size={0.09}>
        ROADMAP
      </Ink>
      <Ink position={[AX0, 0.52, 0.05]} size={0.042} color="#4A5A62">
        WHAT I OWNED, AND WHEN
      </Ink>

      {/* faint year gridlines, so a bar's start and end can be read */}
      {Array.from({ length: AXIS_YEARS + 1 }, (_, i) => (
        <mesh key={`g${i}`} position={[x(i * 12), -0.04, 0.045]}>
          <planeGeometry args={[0.004, 0.94]} />
          <meshStandardMaterial color="#B9B2A3" />
        </mesh>
      ))}

      {lanes.map((l, i) => {
        const x0 = x(l.from);
        const w = Math.max(x(l.to) - x0, 0.04);
        // a short bar's label would overrun into the next year; anchor it to
        // the right end of the bar instead when the bar sits far right
        const rightAnchored = x0 > 0.2;
        return (
          <group key={i}>
            <Ink
              position={[rightAnchored ? x0 + w : x0, ys[i] + 0.085, 0.05]}
              size={0.046}
              anchorX={rightAnchored ? 'right' : 'left'}
            >
              {l.label}
            </Ink>
            <mesh
              position={[x0 + w / 2, ys[i], 0.05]}
              onPointerOver={(e) => {
                e.stopPropagation();
                setHoveredBar(i);
              }}
              onPointerOut={() => setHoveredBar((current) => (current === i ? null : current))}
            >
              <planeGeometry args={[w, 0.075]} />
              <meshStandardMaterial
                color={l.c}
                emissive={l.c}
                emissiveIntensity={hoveredBar === i ? 0.9 : 0.45}
              />
            </mesh>
            {hoveredBar === i && (
              <Html
                position={[x0 + w / 2, ys[i] + 0.15, 0.07]}
                center
                zIndexRange={[20, 0]}
                wrapperClass="room-label-wrap"
              >
                <div className="room-tip">{l.when}</div>
              </Html>
            )}
          </group>
        );
      })}

      {/* time axis */}
      <mesh position={[AX0 + AXW / 2, -0.53, 0.05]}>
        <planeGeometry args={[AXW, 0.008]} />
        <meshStandardMaterial color="#6E7A80" />
      </mesh>
      {Array.from({ length: AXIS_YEARS }, (_, i) => (
        <Ink key={`y${i}`} position={[x(i * 12 + 6), -0.6, 0.05]} size={0.044} color="#4A5A62" anchorX="center">
          {String(2023 + i)}
        </Ink>
      ))}

      {/* marker tray */}
      <Box position={[0, -0.8, 0.06]} size={[0.8, 0.05, 0.12]} color={C.wall} />
    </group>
  );
}

function Corkboard() {
  const C = usePalette();
  // One note per real project, named. A wall of blank colour said nothing.
  const notes = [
    { x: -0.66, y: 0.25, c: C.amber, r: -0.05, name: 'SHEBA PAY', sub: '10 Cr+/day' },
    { x: 0.0, y: 0.28, c: C.cool, r: 0.03, name: 'SHEBA MANAGER', sub: '10k users' },
    { x: 0.66, y: 0.24, c: C.flare, r: -0.02, name: 'GRAPHOSKOP', sub: '12 modules' },
    { x: -0.66, y: -0.26, c: C.cool, r: 0.04, name: 'LOAN ENGINE', sub: '15 workflows' },
    { x: 0.0, y: -0.28, c: C.amber, r: -0.03, name: 'PMOPS', sub: 'AI workspace' },
    { x: 0.66, y: -0.25, c: C.board, r: 0.02, name: 'MIDNIGHT ARCADE', sub: '30 levels' },
  ];
  return (
    <group position={[2.85, 2.25, WALL_Z + 0.04]}>
      <Box size={[2.0, 1.15, 0.07]} color={C.cork} roughness={1} />
      {notes.map((n, i) => (
        <group key={i} position={[n.x, n.y, 0.05]} rotation={[0, 0, n.r]}>
          <mesh>
            <planeGeometry args={[0.5, 0.38]} />
            <meshStandardMaterial color={n.c} emissive={n.c} emissiveIntensity={0.3} />
          </mesh>
          <Ink position={[0, 0.02, 0.01]} size={0.042} anchorX="center" maxWidth={0.46}>
            {n.name}
          </Ink>
          <Ink position={[0, -0.11, 0.01]} size={0.036} color="#2E3B42" anchorX="center">
            {n.sub}
          </Ink>
          <mesh position={[0, 0.14, 0.01]}>
            <circleGeometry args={[0.019, 12]} />
            <meshStandardMaterial color="#1A1206" />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** The twelve the pegboard hangs, chosen for recognisability at this size. */
const PEG_TOOLS = [
  'JIRA', 'Figma', 'Notion', 'Miro', 'Confluence', 'Trello',
  'ClickUp', 'GitHub', 'Postman', 'Claude', 'Cursor', 'Gemini',
];

/**
 * Brand marks painted to small canvases, one per logo.
 *
 * simple-icons ships each mark as a single 24x24 path, which Path2D draws
 * directly — no SVG parsing, no loader, no files to fetch. Marks that are
 * black or near-black by brand (Notion, Cursor, GitHub) would vanish against a
 * dark pegboard, so those are drawn in chalk instead: the room is unlit, and a
 * logo nobody can see is not a logo.
 */
function useLogoTextures(names: string[]) {
  const C = usePalette();
  const textures = React.useMemo(() => {
    const size = 128;
    return names
      .map((name) => {
        const logo = LOGOS[name];
        if (!logo) return null;

        const int = parseInt(logo.hex, 16);
        const [r, g, b] = [(int >> 16) & 255, (int >> 8) & 255, int & 255];
        const luminance = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;

        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) return null;
        ctx.scale(size / 24, size / 24);
        ctx.fillStyle = luminance < 0.28 ? C.chalk : `#${logo.hex}`;
        ctx.fill(new Path2D(logo.path));

        const texture = new THREE.CanvasTexture(canvas);
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = 4;
        return { name, texture };
      })
      .filter(Boolean) as { name: string; texture: THREE.CanvasTexture }[];
  }, [names]);

  React.useEffect(() => () => textures.forEach((t) => t.texture.dispose()), [textures]);
  return textures;
}

function Pegboard() {
  const C = usePalette();
  const holes = React.useMemo(() => {
    const out: [number, number][] = [];
    for (let r = 0; r < 4; r++) for (let c = 0; c < 9; c++) out.push([-0.72 + c * 0.18, 0.28 - r * 0.19]);
    return out;
  }, []);
  const logos = useLogoTextures(PEG_TOOLS);

  return (
    <group position={[2.85, 1.02, WALL_Z + 0.04]} scale={0.9}>
      <Box size={[2.0, 1.0, 0.07]} color="#37444C" roughness={0.85} />
      <Ink position={[-0.86, 0.42, 0.05]} size={0.055} color="#9FB0B8">
        TOOLS OF THE TRADE
      </Ink>
      {holes.map(([x, y], i) => (
        <mesh key={i} position={[x, y, 0.045]}>
          <circleGeometry args={[0.014, 8]} />
          <meshStandardMaterial color="#0D1418" />
        </mesh>
      ))}
      {logos.map(({ name, texture }, i) => {
        const col = i % 6;
        const row = Math.floor(i / 6);
        return (
          <group key={name} position={[-0.75 + col * 0.3, 0.06 - row * 0.34, 0.055]}>
            {/* a peg to hang it from, so the marks sit on the board rather
                than floating in front of it */}
            <mesh position={[0, 0.14, 0]}>
              <circleGeometry args={[0.016, 10]} />
              <meshStandardMaterial color="#8C949A" metalness={0.6} roughness={0.4} />
            </mesh>
            <mesh>
              <planeGeometry args={[0.2, 0.2]} />
              {/* unlit: a brand colour should be its brand colour, not whatever
                  the lamp across the room makes of it */}
              <meshBasicMaterial map={texture} transparent toneMapped={false} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

function Shelf() {
  const C = usePalette();
  return (
    <group position={[-3.5, 1.28, WALL_Z + 0.24]}>
      {/* plank + brackets */}
      <Box size={[1.8, 0.06, 0.42]} color={C.woodShelf} />
      <Box position={[-0.7, -0.11, 0]} size={[0.05, 0.16, 0.3]} color={C.wall} />
      <Box position={[0.7, -0.11, 0]} size={[0.05, 0.16, 0.3]} color={C.wall} />

      {/* trophy */}
      <group position={[-0.52, 0.03, 0]}>
        <Cylinder position={[0, 0.19, 0]} size={[0.11, 0.07, 0.2, 12]} color={C.amber} roughness={0.22} metalness={0.85} shadow />
        <Cylinder position={[0, 0.06, 0]} size={[0.022, 0.022, 0.08, 8]} color={C.amber} roughness={0.22} metalness={0.85} />
        <Box position={[0, 0.02, 0]} size={[0.16, 0.04, 0.14]} color="#5B4620" />
      </group>

      {/* books */}
      {[
        { x: 0.02, h: 0.3, c: '#B8503C' },
        { x: 0.09, h: 0.34, c: '#3F7D9E' },
        { x: 0.16, h: 0.27, c: '#6A8F4E' },
        { x: 0.23, h: 0.32, c: '#8A5BA8' },
      ].map((b, i) => (
        <Box key={i} position={[b.x, 0.03 + b.h / 2, 0]} size={[0.055, b.h, 0.26]} color={b.c} />
      ))}

      {/* framed certificate */}
      <Box position={[0.6, 0.19, -0.05]} size={[0.34, 0.26, 0.03]} color={C.board} />
    </group>
  );
}

/* ---- new objects ------------------------------------------------- */

/** Education & certifications. Fills the empty right corner with the
 *  vertical mass the composition was missing. */
function Bookcase() {
  const C = usePalette();
  const shelves = [0.42, 0.94, 1.46];
  const books = [
    { y: 0.42, items: [['#B8503C', 0.3], ['#3F7D9E', 0.34], ['#6A8F4E', 0.27], ['#8A5BA8', 0.32], ['#C97B3E', 0.29]] },
    { y: 0.94, items: [['#3F7D9E', 0.31], ['#B8503C', 0.26], ['#6A8F4E', 0.33], ['#D6C9A8', 0.28]] },
    { y: 1.46, items: [['#8A5BA8', 0.28], ['#C97B3E', 0.32], ['#3F7D9E', 0.3]] },
  ] as const;

  return (
    <group position={[4.3, 0, WALL_Z + 0.32]}>
      {/* carcass */}
      <Box position={[-0.46, 1.0, 0]} size={[0.05, 2.0, 0.44]} color={C.woodShelf} shadow />
      <Box position={[0.46, 1.0, 0]} size={[0.05, 2.0, 0.44]} color={C.woodShelf} shadow />
      <Box position={[0, 0.02, 0]} size={[0.97, 0.05, 0.44]} color={C.woodShelf} shadow />
      <Box position={[0, 1.99, 0]} size={[0.97, 0.05, 0.44]} color={C.woodShelf} shadow />
      <Box position={[0, 1.0, -0.21]} size={[0.97, 2.0, 0.03]} color={C.woodBack} />
      {shelves.map((y) => (
        <Box key={y} position={[0, y, 0]} size={[0.9, 0.04, 0.42]} color={C.woodShelf} shadow />
      ))}

      {books.map((row) =>
        row.items.map(([c, h], i) => (
          <Box
            key={`${row.y}-${i}`}
            position={[-0.38 + i * 0.075, row.y + 0.02 + (h as number) / 2, 0]}
            rotation={[0, 0, i === row.items.length - 1 ? 0.14 : 0]}
            size={[0.06, h as number, 0.28]}
            color={c as string}
            shadow
          />
        )),
      )}

      {/* graduation cap, top shelf */}
      <group position={[0.24, 1.52, 0.02]}>
        <Cylinder position={[0, 0.03, 0]} size={[0.09, 0.1, 0.07, 12]} color="#1C242A" shadow />
        <Box position={[0, 0.08, 0]} rotation={[0, 0.5, 0]} size={[0.28, 0.015, 0.28]} color="#151C21" shadow />
        <Cylinder position={[0.09, 0.045, 0.09]} size={[0.006, 0.006, 0.09, 6]} color={C.amber} edge={false} />
      </group>

      {/* framed degree, leaning on the middle shelf */}
      <Box
        position={[0.22, 1.14, 0.04]}
        rotation={[0, 0, 0.04]}
        size={[0.3, 0.36, 0.025]}
        color={C.board}
        shadow
      />
      <Box position={[0.22, 1.14, 0.056]} size={[0.24, 0.29, 0.005]} color="#C9BFA6" edge={false} />
    </group>
  );
}

/** Creative & film — the other career, sitting in its own corner. */
function CameraTable() {
  const C = usePalette();
  return (
    <group position={[-3.3, 0, -2.35]}>
      {/* side table */}
      <Box position={[0, 0.6, 0]} size={[0.86, 0.05, 0.5]} color={C.woodTop} shadow />
      <Box position={[-0.37, 0.3, -0.19]} size={[0.05, 0.6, 0.05]} color={C.wood} shadow />
      <Box position={[0.37, 0.3, -0.19]} size={[0.05, 0.6, 0.05]} color={C.wood} shadow />
      <Box position={[-0.37, 0.3, 0.19]} size={[0.05, 0.6, 0.05]} color={C.wood} shadow />
      <Box position={[0.37, 0.3, 0.19]} size={[0.05, 0.6, 0.05]} color={C.wood} shadow />

      {/* camera body + lens, the one place metal belongs */}
      <group position={[-0.13, 0.72, 0.02]} rotation={[0, 0.45, 0]}>
        <Box size={[0.3, 0.19, 0.16]} color="#232A2F" roughness={0.45} metalness={0.55} shadow />
        <Box position={[0, 0.115, 0]} size={[0.13, 0.05, 0.1]} color="#232A2F" roughness={0.45} metalness={0.55} />
        <Cylinder
          position={[0.02, 0.0, 0.15]}
          rotation={[Math.PI / 2, 0, 0]}
          size={[0.078, 0.085, 0.16, 20]}
          color="#12181C"
          roughness={0.3}
          metalness={0.7}
          shadow
        />
        <Cylinder
          position={[0.02, 0.0, 0.232]}
          rotation={[Math.PI / 2, 0, 0]}
          size={[0.056, 0.056, 0.01, 20]}
          color="#7FC8DA"
          edge={false}
          roughness={0.05}
          metalness={0.2}
        />
        <Box position={[-0.1, 0.09, -0.07]} size={[0.03, 0.02, 0.02]} color={C.flare} edge={false} />
      </group>

      {/* film reel, lying flat */}
      <group position={[0.26, 0.64, -0.04]}>
        <Cylinder position={[0, 0.015, 0]} size={[0.16, 0.16, 0.025, 24]} color="#2C3439" roughness={0.4} metalness={0.5} shadow />
        <Cylinder position={[0, 0.032, 0]} size={[0.035, 0.035, 0.02, 12]} color="#151B1F" edge={false} />
        {[0, 1, 2, 3, 4].map((i) => (
          <Cylinder
            key={i}
            position={[Math.cos((i / 5) * Math.PI * 2) * 0.1, 0.033, Math.sin((i / 5) * Math.PI * 2) * 0.1]}
            size={[0.026, 0.026, 0.006, 10]}
            color="#0E1418"
            edge={false}
          />
        ))}
      </group>

      {/* a strip of film curling off the table edge */}
      <Box position={[0.3, 0.628, 0.2]} rotation={[0, 0.2, 0]} size={[0.09, 0.004, 0.3]} color="#4A2E22" />
    </group>
  );
}

/** Community & organising — pinned, not framed. These are snapshots. */
type Shot = { x: number; y: number; r: number; c: string; cap: string };

/** One polaroid. Click it to turn it over and read the note on the back. */
function Polaroid({
  shot,
  flipped,
  onFlip,
}: {
  shot: Shot;
  flipped: boolean;
  onFlip: () => void;
}) {
  const C = usePalette();
  const card = React.useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (!card.current) return;
    const diff = Math.atan2(
      Math.sin((flipped ? Math.PI : 0) - card.current.rotation.y),
      Math.cos((flipped ? Math.PI : 0) - card.current.rotation.y),
    );
    card.current.rotation.y += diff * (1 - Math.exp(-11 * delta));
  });
  return (
    <group
      position={[shot.x, shot.y, 0.01]}
      rotation={[0, 0, shot.r]}
      onClick={(e) => {
        e.stopPropagation();
        onFlip();
      }}
    >
      <group ref={card}>
        {/* polaroid: white border, image inset high, caption space below */}
        <Box size={[0.36, 0.42, 0.012]} color="#EFEAE0" roughness={0.95} shadow />
        <mesh position={[0, 0.045, 0.008]}>
          <planeGeometry args={[0.3, 0.28]} />
          <meshStandardMaterial color={shot.c} roughness={0.9} />
        </mesh>
        <Ink position={[0, -0.155, 0.01]} size={0.032} anchorX="center" maxWidth={0.34}>
          {shot.cap}
        </Ink>
        <Box position={[0, 0.23, 0.012]} size={[0.035, 0.035, 0.012]} color={C.flare} edge={false} />
        {/* the back, with a sentence about what the snapshot meant */}
        <mesh position={[0, 0, -0.008]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[0.34, 0.4]} />
          <meshStandardMaterial color="#D8D2C6" roughness={1} />
        </mesh>
        <Ink position={[0, 0, -0.01]} rotation={[0, Math.PI, 0]} size={0.024} anchorX="center" maxWidth={0.29} color="#1E2A31">
          {POLAROID_NOTES[shot.cap] ?? shot.cap}
        </Ink>
      </group>
    </group>
  );
}

function Polaroids() {
  const [flipped, setFlipped] = React.useState<number | null>(null);
  const shots: Shot[] = [
    { x: -0.46, y: 0.24, r: -0.07, c: '#7FA8B8', cap: 'HULT PRIZE' },
    { x: 0.0, y: 0.3, r: 0.05, c: '#C89A6A', cap: 'IEEE' },
    { x: 0.46, y: 0.23, r: -0.04, c: '#89A87E', cap: 'BANGLALINK' },
    { x: -0.44, y: -0.28, r: 0.06, c: '#B08398', cap: 'JOYODDHONEY' },
    { x: 0.02, y: -0.32, r: -0.05, c: '#8E96C0', cap: 'PITHA UTSHAB' },
    { x: 0.47, y: -0.27, r: 0.03, c: '#C0A05E', cap: 'SPRIHA' },
  ];
  return (
    <group position={[1.05, 2.2, WALL_Z + 0.04]}>
      {/* string the photos hang from */}
      <Box position={[0, 0.52, 0]} size={[1.34, 0.008, 0.008]} color="#6B6257" edge={false} />
      {shots.map((s, i) => (
        <Polaroid
          key={i}
          shot={s}
          flipped={flipped === i}
          onFlip={() => setFlipped((current) => (current === i ? null : i))}
        />
      ))}
    </group>
  );
}

/** The one photograph in the room. Uses the profile image the old site shipped. */
function FramedPhoto() {
  const C = usePalette();
  const map = useTexture('/profile.jpg');
  return (
    <group position={[-1.36, 0.79, -1.16]} rotation={[0, 0.42, 0]}>
      <Box position={[0, 0.16, 0]} size={[0.26, 0.32, 0.02]} color={C.woodShelf} shadow />
      <mesh position={[0, 0.17, 0.012]}>
        <planeGeometry args={[0.2, 0.24]} />
        <meshStandardMaterial map={map} roughness={0.85} toneMapped={false} />
      </mesh>
      {/* little easel leg */}
      <Box position={[0, 0.09, -0.05]} rotation={[0.34, 0, 0]} size={[0.03, 0.2, 0.012]} color={C.woodShelf} />
    </group>
  );
}

function Desk() {
  const C = usePalette();
  return (
    <group>
      <Box position={[0, 0.75, -0.9]} size={[3.2, 0.08, 1.2]} color={C.woodTop} shadow />
      <Box position={[-1.5, 0.37, -0.9]} size={[0.09, 0.75, 1.1]} color={C.wood} shadow />
      <Box position={[1.5, 0.37, -0.9]} size={[0.09, 0.75, 1.1]} color={C.wood} shadow />
      <Box position={[0, 0.5, -1.38]} size={[3.0, 0.06, 0.06]} color={C.wood} shadow />
      {/* papers */}
      <Box position={[-1.15, 0.8, -0.75]} rotation={[0, 0.22, 0]} size={[0.42, 0.012, 0.3]} color={C.board} />
      <Box position={[-1.1, 0.815, -0.72]} rotation={[0, -0.1, 0]} size={[0.42, 0.012, 0.3]} color={C.board} />
      {/* mug */}
      <Cylinder position={[0.42, 0.85, -0.6]} size={[0.075, 0.065, 0.13, 14]} color="#D8D2C6" shadow />

      {/* keyboard and mouse, in front of the laptop where hands would be */}
      <group position={[-0.35, 0.795, -0.42]}>
        <Box size={[0.56, 0.018, 0.17]} color="#20272C" shadow />
        {Array.from({ length: 4 }, (_, r) =>
          Array.from({ length: 13 }, (_, c) => (
            <Box
              key={`${r}-${c}`}
              position={[-0.25 + c * 0.0417, 0.013, -0.055 + r * 0.037]}
              size={[0.032, 0.006, 0.026]}
              color="#39434A"
              edge={false}
            />
          )),
        )}
      </group>
      <Box position={[0.14, 0.807, -0.42]} size={[0.075, 0.026, 0.115]} color="#20272C" shadow />

      {/* cable, falling off the back of the desk */}
      <Box position={[1.02, 0.62, -1.44]} size={[0.012, 0.28, 0.012]} color="#171D21" edge={false} />
      <Box position={[1.02, 0.48, -1.5]} size={[0.012, 0.012, 0.14]} color="#171D21" edge={false} />

      {/* stacked books, lying flat */}
      <Box position={[1.16, 0.815, -1.12]} rotation={[0, 0.12, 0]} size={[0.3, 0.04, 0.23]} color="#3F5E77" shadow />
      <Box position={[1.16, 0.852, -1.1]} rotation={[0, -0.06, 0]} size={[0.29, 0.035, 0.22]} color="#7A4A54" shadow />

      {/* an open notebook behind the papers, with a pen laid across it */}
      <Box position={[-1.05, 0.802, -1.07]} rotation={[0, -0.16, 0]} size={[0.36, 0.012, 0.27]} color="#D8D2C6" />
      <Box position={[-1.05, 0.81, -1.07]} rotation={[0, -0.16, 0]} size={[0.34, 0.006, 0.25]} color="#F1ECE0" edge={false} />
      <Cylinder
        position={[-1.04, 0.82, -1.06]}
        rotation={[0, 0, Math.PI / 2.6]}
        size={[0.006, 0.006, 0.27, 8]}
        color="#B8894A"
        edge={false}
      />
    </group>
  );
}

/** The room's only warm light, and the reason it feels like a room. */
function Lamp({ coarse }: { coarse: boolean }) {
  const C = usePalette();
  return (
    <group position={[1.3, 0.79, -1.25]}>
      <Cylinder position={[0, 0.02, 0]} size={[0.14, 0.16, 0.04, 16]} color="#2E3940" shadow />
      <Box position={[0, 0.28, 0]} size={[0.035, 0.52, 0.035]} color="#2E3940" shadow />
      <mesh position={[0, 0.56, 0.02]}>
        <coneGeometry args={[0.2, 0.24, 18, 1, true]} />
        <meshStandardMaterial
          color="#E8C98A"
          emissive={C.amber}
          emissiveIntensity={C.lampOn ? 0.85 : 0.05}
          side={THREE.DoubleSide}
          roughness={0.7}
        />
      </mesh>
      {/* the bulb itself, so bloom has something small and hot to bleed from */}
      <mesh position={[0, 0.48, 0.02]}>
        <sphereGeometry args={[0.045, 12, 10]} />
        <meshStandardMaterial color="#FFF0CE" emissive="#FFD79A" emissiveIntensity={C.lampOn ? 3.2 : 0} />
      </mesh>
      {/* switched off by day: a lit lamp in a sunny room reads as a mistake */}
      {C.lampOn && <LampCone />}
      <pointLight
        position={[0, 0.44, 0.06]}
        intensity={C.lampOn ? 5.2 : 0}
        distance={7}
        decay={2}
        color="#FFC978"
        castShadow={!coarse}
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.004}
        shadow-normalBias={0.02}
      />
    </group>
  );
}

/**
 * Bloom is what makes a night scene look lit rather than merely dark: the lamp
 * bulb, the two screens and the window bleed light instead of stopping at their
 * own polygons. It is also the first thing to cost frames, so weak GPUs and
 * touch devices render the plain scene.
 */
type GpuInfo = ReturnType<typeof useDetectGPU>;

function Glow({ coarse, gpu }: { coarse: boolean; gpu: GpuInfo }) {
  const C = usePalette();
  // ?fx=1 / ?fx=0 forces the effect on or off. Headless browsers report a low
  // GPU tier, so without this the screenshot tests could never see bloom at all.
  const forced =
    typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('fx') : null;
  const enabled =
    forced === '1' || (forced !== '0' && !coarse && !gpu.isMobile && (gpu.tier ?? 0) >= 2);
  if (!enabled) return null;
  return (
    <React.Suspense fallback={null}>
      <BloomEffects
        threshold={C.bloom.threshold}
        intensity={C.bloom.intensity}
        vignette={C.vignette}
      />
    </React.Suspense>
  );
}

function Plant({ still }: { still: boolean }) {
  const leaves = React.useRef<THREE.Group>(null);
  useFrame((state) => {
    if (still || !leaves.current) return;
    // Derived from elapsed time, never accumulated, so the sway is the same
    // at 30fps and 120fps and never drifts away from the pot.
    const t = state.clock.elapsedTime;
    leaves.current.rotation.z = Math.sin(t * 0.55) * 0.045;
    leaves.current.rotation.x = Math.cos(t * 0.42) * 0.025;
  });
  return (
    <group position={[-4.1, 0, -0.3]}>
      <Cylinder position={[0, 0.22, 0]} size={[0.26, 0.19, 0.44, 14]} color="#7A4A32" />
      <Cylinder position={[0, 0.58, 0]} size={[0.025, 0.03, 0.32, 8]} color="#3E6B42" edge={false} />
      <group ref={leaves}>
        {[
          [0.2, 0.86, 0.34],
          [-0.22, 0.92, -0.3],
          [0.05, 1.05, 0.1],
        ].map(([x, y, z], i) => (
          <mesh key={i} position={[x, y, z]} rotation={[0.4 * i, i, 0.3]}>
            <sphereGeometry args={[0.24, 8, 6]} />
            <meshStandardMaterial color="#3E6B42" flatShading roughness={1} {...FACE_OFFSET} />
            <Outline threshold={40} color="#5E9463" />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function Laptop() {
  const C = usePalette();
  return (
    <group position={[-0.35, 0.79, -1.0]}>
      <Box position={[0, 0.01, 0.1]} size={[0.62, 0.025, 0.42]} color="#242C31" shadow />
      <group position={[0, 0.22, -0.14]} rotation={[-0.22, 0, 0]}>
        <Box size={[0.62, 0.42, 0.02]} color="#242C31" shadow />
        <mesh position={[0, 0, 0.015]}>
          <planeGeometry args={[0.56, 0.36]} />
          <meshStandardMaterial color="#0E3A44" emissive={C.cool} emissiveIntensity={C.screenGlow} />
        </mesh>
        {[0.11, 0.04, -0.03, -0.1].map((y, i) => (
          <mesh key={i} position={[-0.11 + i * 0.02, y, 0.02]}>
            <planeGeometry args={[0.3 - i * 0.05, 0.022]} />
            <meshStandardMaterial color="#BFF2F7" emissive="#BFF2F7" emissiveIntensity={0.35} />
          </mesh>
        ))}
      </group>
      <pointLight position={[0, 0.3, 0.15]} intensity={1.1} distance={2} decay={2} color="#7FE0EC" />
    </group>
  );
}

function Phone() {
  return (
    <group position={[0.9, 0.79, -0.7]} rotation={[0, -0.3, 0]}>
      <Box position={[0, 0.012, 0]} size={[0.16, 0.02, 0.3]} color="#1B2227" shadow />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.024, 0]}>
        <planeGeometry args={[0.13, 0.26]} />
        <meshStandardMaterial color="#123A2C" emissive="#4FD199" emissiveIntensity={0.5} />
      </mesh>
    </group>
  );
}

/* ------------------------------------------------------------------ *
 * A small thing to find, not a tenth section
 * ------------------------------------------------------------------ */

function FlyingPlane({
  still,
  active,
  tourFocus,
}: {
  still: boolean;
  active: SectionId | null;
  tourFocus: SectionId | null;
}) {
  const [found, setFound] = React.useState(false);
  const plane = React.useRef<THREE.Group>(null);
  const propeller = React.useRef<THREE.Group>(null);

  // Moving to another section dismisses the note — it belongs to the plane,
  // not to whatever you are reading next.
  React.useEffect(() => setFound(false), [active, tourFocus]);

  useFrame((state, delta) => {
    if (!plane.current) return;
    const t = still ? 0 : state.clock.elapsedTime * 0.42;
    const x = 0.2 + Math.cos(t) * 1.7;
    const z = 1.2 + Math.sin(t) * 0.5;
    const heading = Math.atan2(-1.7 * Math.sin(t), 0.5 * Math.cos(t));
    plane.current.position.set(x, 0.8 + (still ? 0 : Math.sin(t * 4) * 0.02), z);
    plane.current.rotation.set(still ? 0 : -0.05, heading, still ? 0 : -0.1);
    if (propeller.current && !still) propeller.current.rotation.z += delta * 22;
  });

  return (
    <group ref={plane} position={[1.9, 0.8, 1.2]}>
      <group
        onClick={(e) => {
          e.stopPropagation();
          setFound((v) => !v);
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'auto';
        }}
      >
        {/* Emissive surfaces keep the little plane legible in the dark room;
            the same shapes still read as paper and wood in day mode. */}
        <Box
          position={[0, 0, 0]}
          size={[0.11, 0.1, 0.54]}
          color="#F4EADA"
          emissive="#8A6F49"
          emissiveIntensity={0.45}
          shadow
        />
        <Box
          position={[0, 0.058, 0.02]}
          size={[0.68, 0.016, 0.15]}
          color="#F0B457"
          emissive="#F0B457"
          emissiveIntensity={0.55}
        />
        <Box
          position={[0, 0.052, -0.21]}
          size={[0.34, 0.014, 0.09]}
          color="#F0B457"
          emissive="#F0B457"
          emissiveIntensity={0.5}
        />
        <Box
          position={[0, 0.105, -0.23]}
          size={[0.014, 0.13, 0.1]}
          color="#F0B457"
          emissive="#F0B457"
          emissiveIntensity={0.5}
        />
        {/* a painted stripe and a little cockpit window give it a face */}
        <Box
          position={[0, 0.055, 0.02]}
          size={[0.1, 0.02, 0.24]}
          color="#D6542F"
          emissive="#D6542F"
          emissiveIntensity={0.4}
          edge={false}
        />
        <Box
          position={[0, 0.055, -0.06]}
          size={[0.07, 0.02, 0.09]}
          color="#6FD3E0"
          emissive="#6FD3E0"
          emissiveIntensity={0.55}
          edge={false}
        />
        <mesh position={[0, 0, 0.3]} rotation={[-Math.PI / 2, 0, 0]}>
          <coneGeometry args={[0.052, 0.1, 14]} />
          <meshStandardMaterial
            color="#FF6B5B"
            emissive="#FF6B5B"
            emissiveIntensity={0.6}
            roughness={0.6}
          />
          <Outline threshold={40} color="#1A1206" />
        </mesh>
        <group ref={propeller} position={[0, 0, 0.36]}>
          <Box size={[0.28, 0.014, 0.008]} color="#F4EADA" emissive="#8A6F49" emissiveIntensity={0.4} edge={false} />
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.022, 0.022, 0.02, 10]} />
            <meshStandardMaterial color="#2E3940" />
          </mesh>
        </group>
        <Box position={[0, -0.08, 0.08]} size={[0.032, 0.045, 0.032]} color="#2E3940" edge={false} />
      </group>
      {found && (
        <Html position={[0, 0.55, 0]} center zIndexRange={[21, 0]} wrapperClass="room-label-wrap">
          <div className="room-tip is-dismissable" role="status" style={{ maxWidth: 250, whiteSpace: 'normal' }}>
            <span>{EASTER_EGG_FACT}</span>
            <button
              type="button"
              aria-label="Close note"
              onClick={(e) => {
                e.stopPropagation();
                setFound(false);
              }}
            >
              ✕
            </button>
          </div>
        </Html>
      )}
    </group>
  );
}

/* ------------------------------------------------------------------ *
 * The portfolio, bound in hardback, lying on the desk
 * ------------------------------------------------------------------ */

/**
 * A tenth clickable thing, but not a tenth section: it opens the live site
 * rather than a drawer, and is deliberately absent from SECTION_ORDER so the
 * arrow keys still walk the same nine CV sections.
 */
function PortfolioBook({ active }: { active: SectionId | null }) {
  const C = usePalette();
  const [hovered, setHovered] = React.useState(false);

  React.useEffect(() => {
    document.body.style.cursor = hovered ? 'pointer' : 'auto';
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, [hovered]);

  const visit = () => {
    window.open(SITE_URL, '_blank', 'noopener,noreferrer');
  };
  const over = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    setHovered(true);
  };
  const out = () => setHovered(false);

  return (
    <group
      position={[0.58, 0.79, -0.4]}
      rotation={[0, -0.2, 0]}
      onClick={(e) => {
        e.stopPropagation();
        visit();
      }}
      onPointerOver={over}
      onPointerOut={out}
    >
      {/* pages, boards and a dark cloth spine */}
      <Box position={[0, 0.026, 0]} size={[0.3, 0.052, 0.22]} color="#E8E2D4" />
      <Box position={[0, 0.055, 0]} size={[0.312, 0.01, 0.232]} color={hovered ? '#B8894A' : '#6E3F2E'} />
      <Box position={[-0.152, 0.028, 0]} size={[0.014, 0.056, 0.222]} color="#4A2C24" />
      {/* amber band and a ribbon poking out of the far edge */}
      <Box position={[0, 0.061, -0.045]} size={[0.312, 0.003, 0.03]} color={C.amber} edge={false} />
      <Box position={[0.095, 0.061, 0.135]} size={[0.016, 0.002, 0.055]} color="#C0793F" edge={false} />
      <Ink rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.063, 0.03]} size={0.026} color="#F4EFE4" anchorX="center">
        PORTFOLIO
      </Ink>
      <Ink rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.063, 0.075]} size={0.012} color="#CDBFA8" anchorX="center">
        misbahsakin.vercel.app
      </Ink>

      {/* Nudged over the book's left edge: a centred label collides with the
          phone's Contact pill at every viewport width. */}
      <Html position={[-0.24, 0.3, 0]} center zIndexRange={[20, 0]} wrapperClass="room-label-wrap">
        <button
          type="button"
          className={`room-label is-live${active ? ' is-away' : ''}`}
          tabIndex={active ? -1 : 0}
          aria-label="Open the live portfolio at misbahsakin.vercel.app in a new tab"
          onClick={(e) => {
            e.stopPropagation();
            visit();
          }}
          onPointerEnter={() => setHovered(true)}
          onPointerLeave={() => setHovered(false)}
          onFocus={() => setHovered(true)}
          onBlur={() => setHovered(false)}
        >
          Live
        </button>
      </Html>
    </group>
  );
}

/* ------------------------------------------------------------------ *
 * Atmosphere — the light made visible
 *
 * All of it is additive, depth-write off, and deliberately faint. Bloom is
 * already running over the top, so anything bright enough to look right
 * without it will blow out with it.
 * ------------------------------------------------------------------ */

/** The lamp's cone. What turns "a dark room" into "a room lit by one lamp". */
function LampCone() {
  const ramp = useRampTexture(CONE_RAMP);
  if (!ramp) return null;
  return (
    <mesh position={[0, 0.28, 0.02]} renderOrder={2}>
      {/* open-ended and tapered: the shade's mouth down to a pool on the desk */}
      <cylinderGeometry args={[0.19, 0.62, 0.56, 24, 1, true]} />
      <meshBasicMaterial
        color="#FFC978"
        transparent
        opacity={0.075}
        alphaMap={ramp}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
        side={THREE.DoubleSide}
        toneMapped={false}
      />
    </mesh>
  );
}

/** Where the lamp lands: the desk should look lit by it, not merely near it. */
function DeskBounce() {
  const pool = usePoolTexture('rgba(255,190,110,0.85)');
  if (!pool) return null;
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[1.28, 0.796, -1.15]} renderOrder={1}>
      <planeGeometry args={[2.1, 1.7]} />
      <meshBasicMaterial
        map={pool}
        transparent
        opacity={0.5}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
        toneMapped={false}
      />
    </mesh>
  );
}

/** Steam from the mug on the desk: three faint ribbons, not a particle system. */
function Steam({ still }: { still: boolean }) {
  const ramp = useRampTexture(STEAM_RAMP);
  const ribbons = React.useRef<(THREE.Mesh | null)[]>([]);
  const mats = React.useRef<(THREE.MeshBasicMaterial | null)[]>([]);
  useFrame((state) => {
    if (still) return;
    const t = state.clock.elapsedTime;
    for (let i = 0; i < 3; i++) {
      const mesh = ribbons.current[i];
      const mat = mats.current[i];
      if (!mesh || !mat) continue;
      const phase = (t * 0.26 + i * 0.34) % 1;
      mesh.position.y = 0.96 + phase * 0.3;
      mesh.position.x = 0.42 + Math.sin(t * 0.7 + i * 2) * 0.018 * phase;
      mat.opacity = 0.17 * Math.sin(phase * Math.PI);
    }
  });
  if (!ramp) return null;
  return (
    <group>
      {[0, 1, 2].map((i) => (
        <mesh
          key={i}
          ref={(el) => {
            ribbons.current[i] = el;
          }}
          position={[0.42, 0.96, -0.6]}
          renderOrder={3}
        >
          <planeGeometry args={[0.075, 0.26]} />
          <meshBasicMaterial
            ref={(m) => {
              mats.current[i] = m;
            }}
            color="#DCE6E4"
            transparent
            opacity={0.1}
            alphaMap={ramp}
            side={THREE.DoubleSide}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      ))}
    </group>
  );
}

/** A warm spill on the rug beneath the lamp, tying the furniture to the light. */
function RugPool() {
  const pool = usePoolTexture(RUG_POOL);
  if (!pool) return null;
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[1.0, 0.02, 0.15]} renderOrder={1}>
      <planeGeometry args={[2.5, 2.1]} />
      <meshBasicMaterial
        map={pool}
        transparent
        opacity={0.2}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
        toneMapped={false}
      />
    </mesh>
  );
}

/**
 * The window's shaft, and the pool where it lands.
 *
 * Held as a screen-facing plane rather than a slab angled through the room:
 * angled correctly in 3D it is seen edge-on from the home camera and all but
 * disappears, which is the opposite of the point.
 */
function WindowShaft() {
  const C = usePalette();
  const ramp = useRampTexture(SHAFT_RAMP);
  const pool = usePoolTexture(C.shaft.pool);
  if (!ramp || !pool) return null;
  return (
    <group>
      <mesh position={[-3.15, 1.3, -2.2]} rotation={[0, 0, -0.3]} renderOrder={2}>
        <planeGeometry args={[1.7, 2.5]} />
        <meshBasicMaterial
          color={C.shaft.color}
          transparent
          opacity={C.shaft.opacity}
          alphaMap={ramp}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          side={THREE.DoubleSide}
          toneMapped={false}
        />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-2.75, 0.02, -1.6]} renderOrder={1}>
        <planeGeometry args={[2.6, 2.2]} />
        <meshBasicMaterial
          map={pool}
          transparent
          opacity={C.shaft.poolOpacity}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

/** Dust in the lamp beam. Nothing says "air" like something floating in it. */
function Dust({ count, still }: { count: number; still: boolean }) {
  const points = React.useRef<THREE.Points>(null);

  const { geometry, seeds, base } = React.useMemo(() => {
    const positions = new Float32Array(count * 3);
    const seeds = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      // loosely inside the lamp's cone, a little wider so it does not look
      // like the motes are trapped in a glass
      const t = Math.random();
      const radius = 0.18 + t * 0.75;
      const angle = Math.random() * Math.PI * 2;
      positions[i * 3] = 1.3 + Math.cos(angle) * radius * Math.random();
      positions[i * 3 + 1] = 0.82 + (1 - t) * 0.62;
      positions[i * 3 + 2] = -1.25 + Math.sin(angle) * radius * Math.random();
      seeds[i] = Math.random() * Math.PI * 2;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    // keep the starting points: the drift is an offset from them, not an
    // accumulation, so motes wander around a home rather than away forever
    return { geometry, seeds, base: positions.slice() };
  }, [count]);

  React.useEffect(() => () => geometry.dispose(), [geometry]);

  useFrame((state) => {
    if (still || !points.current) return;
    const attr = points.current.geometry.getAttribute('position') as THREE.BufferAttribute;
    const array = attr.array as Float32Array;
    const time = state.clock.elapsedTime;
    for (let i = 0; i < count; i++) {
      // Position derived from elapsed time, not nudged each frame: a per-frame
      // delta runs at whatever speed the display happens to refresh at, and
      // accumulates, so the motes slowly leave the room.
      const seed = seeds[i];
      array[i * 3] = base[i * 3] + Math.sin(time * 0.24 + seed) * 0.045;
      array[i * 3 + 1] = base[i * 3 + 1] + Math.cos(time * 0.19 + seed * 1.7) * 0.055;
      array[i * 3 + 2] = base[i * 3 + 2] + Math.sin(time * 0.16 + seed * 2.3) * 0.035;
    }
    attr.needsUpdate = true;
  });

  if (count === 0) return null;
  return (
    <points ref={points} geometry={geometry} renderOrder={3}>
      <pointsMaterial
        size={0.012}
        sizeAttenuation
        color="#FFD9A0"
        transparent
        opacity={0.55}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
        toneMapped={false}
      />
    </points>
  );
}

/**
 * The whole atmosphere pack. The meshes are a handful of transparent quads and
 * stay on everywhere; only the dust count scales, since that is the part with a
 * per-frame cost.
 */
function Atmosphere({ coarse, still, gpu }: { coarse: boolean; still: boolean; gpu: GpuInfo }) {
  const C = usePalette();
  const forced =
    typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('fx') : null;
  const tier = forced === '1' ? 3 : forced === '0' ? 0 : gpu.tier ?? 0;
  const count = coarse ? 0 : tier >= 3 ? 260 : tier >= 2 ? 140 : 0;
  return (
    <>
      {C.lampOn && <DeskBounce />}
      {C.lampOn && <RugPool />}
      <WindowShaft />
      {C.lampOn && <Steam still={still} />}
      {C.lampOn && <Dust count={count} still={still} />}
    </>
  );
}

/* ------------------------------------------------------------------ *
 * Desk toy — a click-to-swing Newton's cradle
 * ------------------------------------------------------------------ */

const TOY_X = [-0.188, -0.094, 0, 0.094, 0.188];
const TOY_STRING = 0.34;
const TOY_PIVOT = 0.42;
const TOY_POS: [number, number, number] = [1.28, 0.79, -0.5];

let toyAudio: AudioContext | null = null;
/** A soft tick on impact. Created on the first click, so autoplay rules are fine. */
function toyTick() {
  try {
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    toyAudio ??= new Ctor();
    if (toyAudio.state === 'suspended') void toyAudio.resume();
    const ctx = toyAudio;
    const at = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(920, at);
    osc.frequency.exponentialRampToValueAtTime(340, at + 0.055);
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(0.05, at + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.075);
    osc.connect(gain).connect(ctx.destination);
    osc.start(at);
    osc.stop(at + 0.08);
  } catch {
    /* sound is a bonus; a blocked AudioContext must not break the toy */
  }
}

/**
 * A real desk toy, not a tenth section: pointer-only, like dragging to look
 * around. Its pointer handlers stop propagation so a click here opens no
 * drawer — and, more importantly, never reaches the canvas's onPointerMissed
 * and closes one that is already open.
 */
function DeskToy({ still }: { still: boolean }) {
  const C = usePalette();
  const pivots = React.useRef<(THREE.Group | null)[]>([]);
  const swing = React.useRef({ side: -1, t: Math.PI / 2, amp: 0.34, running: false });
  const [hovered, setHovered] = React.useState(false);

  React.useEffect(() => {
    document.body.style.cursor = hovered ? 'pointer' : 'auto';
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, [hovered]);

  // A pose derived from the swing state, never accumulated: the same at any
  // frame rate. Under reduced motion it is simply held still.
  const setPose = React.useCallback(() => {
    const s = swing.current;
    pivots.current.forEach((g, i) => {
      if (!g) return;
      g.rotation.z = i === (s.side < 0 ? 0 : 4) ? s.side * s.amp * Math.sin(s.t) : 0;
    });
  }, []);

  const strike = React.useCallback(
    (ball: number) => {
      const s = swing.current;
      s.side = ball <= 2 ? -1 : 1;
      s.amp = 0.34;
      s.t = Math.PI / 2;
      s.running = !still;
      setPose();
      toyTick();
    },
    [setPose, still],
  );

  useFrame((_, delta) => {
    const s = swing.current;
    if (!s.running || still) return;
    s.t += Math.min(delta, 0.05) * 2.6;
    if (s.t >= Math.PI) {
      s.t -= Math.PI;
      s.amp *= 0.82;
      s.side = s.side < 0 ? 1 : -1;
      toyTick();
      if (s.amp < 0.03) {
        s.running = false;
        s.amp = 0;
      }
    }
    setPose();
  });

  const over = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    setHovered(true);
  };
  const out = () => setHovered(false);

  return (
    <group
      position={TOY_POS}
      onClick={(e) => {
        e.stopPropagation();
        strike(2);
      }}
      onPointerOver={over}
      onPointerOut={out}
    >
      {/* base and two A-frames */}
      <Box size={[0.5, 0.02, 0.2]} position={[0, 0.01, 0]} color="#2E3940" />
      {[-0.085, 0.085].map((z) => (
        <group key={z}>
          <Box position={[-0.22, 0.21, z]} rotation={[0, 0, 0.09]} size={[0.014, 0.42, 0.014]} color="#2E3940" />
          <Box position={[0.22, 0.21, z]} rotation={[0, 0, -0.09]} size={[0.014, 0.42, 0.014]} color="#2E3940" />
          <Box position={[0, TOY_PIVOT, z]} size={[0.45, 0.012, 0.012]} color="#3C4A53" />
        </group>
      ))}
      {/* Transparent catch plane behind the balls: clicking the frame still
          counts as a hit, so it cannot close an open drawer. */}
      <mesh
        position={[0, 0.22, -0.11]}
        onClick={(e) => {
          e.stopPropagation();
          strike(2);
        }}
        onPointerOver={over}
        onPointerOut={out}
      >
        <planeGeometry args={[0.5, 0.44]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      {TOY_X.map((x, i) => (
        <group
          key={i}
          position={[x, TOY_PIVOT, 0]}
          ref={(el) => {
            pivots.current[i] = el;
          }}
        >
          <Cylinder
            position={[0, -TOY_STRING / 2, 0]}
            size={[0.0025, 0.0025, TOY_STRING, 6]}
            color={C.chalk}
            edge={false}
          />
          <mesh
            position={[0, -TOY_STRING, 0]}
            onClick={(e) => {
              e.stopPropagation();
              strike(i);
            }}
            onPointerOver={over}
            onPointerOut={out}
          >
            <sphereGeometry args={[0.045, 10, 7]} />
            <meshStandardMaterial
              color="#C9A24A"
              metalness={0.35}
              roughness={0.5}
              emissive={hovered ? C.amber : '#000000'}
              emissiveIntensity={hovered ? 0.35 : 0}
              {...FACE_OFFSET}
            />
            <Outline threshold={25} color={C.edge} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/* ------------------------------------------------------------------ *
 * Camera rig
 * ------------------------------------------------------------------ */

function Rig({
  focus,
  panorama,
  instant,
  controls,
}: {
  focus: SectionId | null;
  /** A tour stop: hold position and only turn the view. */
  panorama: boolean;
  instant: boolean;
  controls: React.MutableRefObject<any>;
}) {
  const { camera, size } = useThree();
  const wantPos = React.useRef(new THREE.Vector3(...HOME.pos));
  const wantTarget = React.useRef(new THREE.Vector3(...HOME.target));
  const fromPos = React.useRef(new THREE.Vector3());
  const fromTarget = React.useRef(new THREE.Vector3());
  const elapsed = React.useRef(0);
  const flying = React.useRef(false);
  const aspect = size.width / size.height;

  React.useEffect(() => {
    const portrait = aspect < 1;
    const cam = camera as THREE.PerspectiveCamera;
    const fov = portrait ? FOV_PORTRAIT : FOV;
    if (cam.fov !== fov) {
      cam.fov = fov;
      cam.updateProjectionMatrix();
    }
    // The room is wide and short, so a landscape home pose leaves a portrait
    // screen mostly empty. Looking down the room instead spends the tall frame
    // on wall, desk and floor rather than on void.
    const pose = focus ? POSES[focus] : portrait ? HOME_PORTRAIT : HOME;
    const target = new THREE.Vector3(...pose.target);
    const pos = panorama
      ? new THREE.Vector3(...PANORAMA_POS)
      : new THREE.Vector3(...pose.pos);

    // Focus poses are still framed for a wide screen; ease them back a little
    // when the screen is narrow so the subject is not cropped on both sides.
    // A panorama stop has no drawer, so none of this applies to it.
    if (focus && !panorama) {
      const pull = THREE.MathUtils.clamp(1.5 / aspect, 1, 1.35);
      pos.sub(target).multiplyScalar(pull).add(target);

      // The drawer covers the right of the screen, so the subject has to sit
      // left of centre. This used to be a CSS translate on the whole canvas,
      // which meant the room slid sideways *while* the camera flew — two
      // separate motions on the same pixels, and the thing that read as a
      // lurch mid-open. Moving the camera instead makes it one motion.
      const vw = size.width;
      const drawer = vw >= 981 ? Math.min(560, vw) : 0;
      if (drawer > 0) {
        const dist = pos.distanceTo(target);
        const visibleWidth = 2 * dist * Math.tan(((camera as THREE.PerspectiveCamera).fov * Math.PI) / 360) * aspect;
        const dx = (visibleWidth * (drawer / vw)) / 2;
        pos.x += dx;
        target.x += dx;
      }
    }

    wantPos.current.copy(pos);
    wantTarget.current.copy(target);

    if (instant) {
      camera.position.copy(wantPos.current);
      controls.current?.target.copy(wantTarget.current);
      controls.current?.update();
      flying.current = false;
      return;
    }

    // Snapshot where the flight starts, so it can be interpolated on a curve
    // rather than chased. Starting from the live camera means a flight
    // interrupted mid-way continues smoothly from wherever it had got to.
    fromPos.current.copy(camera.position);
    if (controls.current) fromTarget.current.copy(controls.current.target);
    elapsed.current = 0;
    flying.current = true;
    // The user dragging mid-flight fights the tween; hand control back on land.
    if (controls.current) controls.current.enabled = false;
  }, [focus, panorama, instant, camera, controls, aspect, size.width]);

  useFrame((_, dt) => {
    if (!flying.current || !controls.current) return;

    elapsed.current += dt;
    const u = Math.min(elapsed.current / (panorama ? 0.95 : FLIGHT_SECONDS), 1);
    // Ease in AND out. A plain per-frame lerp is fastest on its very first
    // frame and decays from there, which is exactly what reads as a jump: the
    // camera leaves at full speed and then crawls in.
    // Quadratic rather than cubic: cubic's first ~100ms is so close to
    // stationary that the click feels ignored before anything moves.
    const e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;

    camera.position.lerpVectors(fromPos.current, wantPos.current, e);
    controls.current.target.lerpVectors(fromTarget.current, wantTarget.current, e);
    controls.current.update();

    if (u >= 1) {
      flying.current = false;
      controls.current.enabled = true;
    }
  });

  return null;
}

/** Reactive pointer type: hybrid devices can switch between mouse and touch. */
function useCoarsePointer() {
  const [coarse, setCoarse] = React.useState(
    () => typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches,
  );
  React.useEffect(() => {
    const mq = window.matchMedia('(pointer: coarse)');
    const onChange = () => setCoarse(mq.matches);
    onChange();
    if (mq.addEventListener) mq.addEventListener('change', onChange);
    else mq.addListener(onChange);
    return () => {
      if (mq.removeEventListener) mq.removeEventListener('change', onChange);
      else mq.removeListener(onChange);
    };
  }, []);
  return coarse;
}

/* ------------------------------------------------------------------ *
 * Scene
 * ------------------------------------------------------------------ */

export function Room({
  active,
  tourFocus,
  onOpen,
  onDismiss,
  reducedMotion,
  theme = 'night',
}: {
  active: SectionId | null;
  /** Tour stop: highlight and pan only, never a drawer or a URL change. */
  tourFocus: SectionId | null;
  onOpen: (id: SectionId) => void;
  onDismiss: () => void;
  reducedMotion: boolean;
  theme?: Theme;
}) {
  const C = PALETTES[theme];
  const controls = React.useRef<any>(null);
  const isCoarse = useCoarsePointer();
  // One detection for the whole scene, passed down to the two consumers.
  const gpu = useDetectGPU();

  // Opening a drawer changes `active`, which re-renders this component. Holding
  // the geometry in stable elements lets React bail out of all nine object
  // subtrees instead of reconciling every box in the room on the same frame the
  // panel is trying to animate.
  const objects = React.useMemo(
    () => ({
      whiteboard: <Whiteboard />,
      corkboard: <Corkboard />,
      pegboard: <Pegboard />,
      shelf: <Shelf />,
      bookcase: <Bookcase />,
      camera: <CameraTable />,
      polaroids: <Polaroids />,
      laptop: <Laptop />,
      phone: <Phone />,
    }),
    [],
  );
  const scenery = React.useMemo(
    () => (
      <>
        <Shell />
        <Window still={reducedMotion} />
        <Desk />
        <Lamp coarse={isCoarse} />
        <Plant still={reducedMotion} />
        <WallClock />
        <React.Suspense fallback={null}>
          <FramedPhoto />
        </React.Suspense>
      </>
    ),
    [isCoarse, reducedMotion],
  );

  return (
    <Canvas
      role="group"
      aria-label="Interactive 3D room. Use the section buttons to open each part of the CV, or the arrow keys to walk through them."
      dpr={isCoarse ? 1 : [1, 1.8]}
      performance={{ min: 0.5 }}
      shadows={isCoarse ? false : 'soft'}
      gl={{ antialias: !isCoarse, powerPreference: 'high-performance' }}
      camera={{ position: HOME.pos, fov: FOV, near: 0.1, far: 60 }}
      onPointerMissed={onDismiss}
    >
     {/* The objects are memoised elements, but every one reads the palette
         from context, so a theme switch repaints them in place — nothing
         remounts, nothing reloads. */}
     <PaletteContext.Provider value={C}>
      <color attach="background" args={[C.bg]} />
      <fog attach="fog" args={[C.bg, 14, 34]} />

      {/* Three lights, no more: room fill, window light, the lamp. */}
      <ambientLight intensity={C.ambient.intensity} color={C.ambient.color} />
      <directionalLight position={[-5, 3.4, 2.5]} intensity={C.sun.intensity} color={C.sun.color} />

      {scenery}
      {/* Outside every Hotspot: the toy is play, the book is a link. */}
      <DeskToy still={reducedMotion} />
      <PortfolioBook active={active} />
      <FlyingPlane still={reducedMotion} active={active} tourFocus={tourFocus} />
      <CautionBoard />

      {/* Grounds the furniture. Without it everything hovers a millimetre
          off the floor, which is the tell that a room is not a room. */}
      {!isCoarse && (
        <ContactShadows
          position={[0, 0.008, -0.6]}
          scale={13}
          resolution={512}
          blur={2.6}
          opacity={C.contact}
          far={2.4}
          frames={1}
          color="#000000"
        />
      )}

      <Hotspot id="whiteboard" labelAt={[-1.0, 2.95, -2.9]} active={active} tourFocus={tourFocus} reducedMotion={reducedMotion} onOpen={onOpen}>
        {objects.whiteboard}
      </Hotspot>
      <Hotspot id="corkboard" labelAt={[2.85, 2.98, -2.9]} active={active} tourFocus={tourFocus} reducedMotion={reducedMotion} onOpen={onOpen}>
        {objects.corkboard}
      </Hotspot>
      <Hotspot id="pegboard" labelAt={[2.85, 0.42, -2.9]} active={active} tourFocus={tourFocus} reducedMotion={reducedMotion} onOpen={onOpen}>
        {objects.pegboard}
      </Hotspot>
      <Hotspot id="shelf" labelAt={[-3.5, 1.06, -2.7]} active={active} tourFocus={tourFocus} reducedMotion={reducedMotion} onOpen={onOpen}>
        {objects.shelf}
      </Hotspot>
      <Hotspot id="bookcase" labelAt={[4.3, 2.24, -2.7]} active={active} tourFocus={tourFocus} reducedMotion={reducedMotion} onOpen={onOpen}>
        {objects.bookcase}
      </Hotspot>
      <Hotspot id="camera" labelAt={[-3.3, 0.06, -1.9]} active={active} tourFocus={tourFocus} reducedMotion={reducedMotion} onOpen={onOpen}>
        {objects.camera}
      </Hotspot>
      <Hotspot id="polaroids" labelAt={[1.05, 1.5, -2.9]} active={active} tourFocus={tourFocus} reducedMotion={reducedMotion} onOpen={onOpen}>
        {objects.polaroids}
      </Hotspot>
      <Hotspot id="laptop" labelAt={[-0.92, 0.99, -0.92]} active={active} tourFocus={tourFocus} reducedMotion={reducedMotion} onOpen={onOpen}>
        {objects.laptop}
      </Hotspot>
      <Hotspot id="phone" labelAt={[0.92, 1.02, -0.7]} active={active} tourFocus={tourFocus} reducedMotion={reducedMotion} onOpen={onOpen}>
        {objects.phone}
      </Hotspot>

      <Atmosphere coarse={isCoarse} still={reducedMotion} gpu={gpu} />
      <Glow coarse={isCoarse} gpu={gpu} />

      <OrbitControls
        ref={controls}
        makeDefault
        enablePan={false}
        // Reduced motion means no inertia either: a drag should stop with the finger.
        enableDamping={!reducedMotion}
        dampingFactor={reducedMotion ? 0 : 0.08}
        minDistance={1.4}
        maxDistance={9.5}
        minPolarAngle={Math.PI * 0.27}
        maxPolarAngle={Math.PI * 0.52}
        minAzimuthAngle={-Math.PI * 0.42}
        maxAzimuthAngle={Math.PI * 0.42}
        target={HOME.target}
      />
      <Rig
        focus={active ?? tourFocus}
        panorama={!active && tourFocus !== null}
        instant={reducedMotion}
        controls={controls}
      />
     </PaletteContext.Provider>
    </Canvas>
  );
}

export { SECTION_ORDER };

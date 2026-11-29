// Timberfall Yard: the numbers that shape the yard.
// One clear job: every constant the physics, parts and renderer agree on,
// so a tweak here moves the whole game at once.

export const WORLD_WIDTH = 1280;
export const WORLD_HEIGHT = 720;
export const GROUND_Y = 640;
export const DITCH_LEFT = 560;
export const DITCH_RIGHT = 720;
export const DITCH_FLOOR_Y = 700;
export const TOWER_GOAL_Y = 320;
export const STEP = 1 / 60;

// The ground as collision segments: flat yard, a ditch to bridge, and walls.
// `floor` segments are one-sided: nothing ever goes below them, so a part
// shoved down through the yard by a collision above always pops back up.
export const GROUND_SEGMENTS = [
  { x1: -40, y1: GROUND_Y, x2: DITCH_LEFT, y2: GROUND_Y, floor: true },
  { x1: DITCH_LEFT, y1: GROUND_Y, x2: DITCH_LEFT, y2: DITCH_FLOOR_Y },
  { x1: DITCH_LEFT, y1: DITCH_FLOOR_Y, x2: DITCH_RIGHT, y2: DITCH_FLOOR_Y, floor: true },
  { x1: DITCH_RIGHT, y1: DITCH_FLOOR_Y, x2: DITCH_RIGHT, y2: GROUND_Y },
  { x1: DITCH_RIGHT, y1: GROUND_Y, x2: WORLD_WIDTH + 40, y2: GROUND_Y, floor: true },
  { x1: 0, y1: -200, x2: 0, y2: WORLD_HEIGHT },
  { x1: WORLD_WIDTH, y1: -200, x2: WORLD_WIDTH, y2: WORLD_HEIGHT },
];

export const GRAVITY = 1500;
export const MAX_BEAM_LENGTH = 260;
export const MIN_DRAG_LENGTH = 28;

// The toolbar, in order: id, hotkey, label, hint shown in the status bar.
export const TOOLS = [
  { id: 'beam', key: '1', label: 'Beam', hint: 'Drag to lay a wooden beam (click-drag between two points)' },
  { id: 'plank', key: '2', label: 'Plank', hint: 'Drag to lay a long thin plank' },
  { id: 'crate', key: '3', label: 'Crate', hint: 'Click to drop a wooden crate' },
  { id: 'ball', key: '4', label: 'Ball', hint: 'Click to drop a ball — heavy balls crush weak builds' },
  { id: 'rope', key: '5', label: 'Rope', hint: 'Drag to string a rope between two points; ropes sag and snap' },
  { id: 'anchor', key: '6', label: 'Anchor', hint: 'Click near a part to pin it in place, or empty ground to bolt a new anchor' },
  { id: 'grab', key: '7', label: 'Grab', hint: 'Drag parts around with the mouse' },
  { id: 'erase', key: '8', label: 'Erase', hint: 'Click a part to remove it' },
];

export const TOOL_IDS = TOOLS.map((tool) => tool.id);

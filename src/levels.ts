import type { Kind, Point } from './puppets';
import { broken, type Relic } from './relics';

export interface PuppetConfig {
  kind: Kind;
  at: Point;
  /** Size of the shadow of its back and its front. Close to the light means big. */
  k?: [number, number];
  color?: string;
  /** Its shadow is gone while the lamp burns in the same colour. */
  tint?: 'red' | 'blue';
  /** A broken piece: its own outline, and its place in the whole shadow. */
  outlines?: Point[][];
  whole?: Point[][];
  /** Swings on a string: how far, and how fast. */
  swing?: [number, number];
}
export interface Level {
  title: string;
  hint?: string;
  /** Where the king starts: right end of the ledge, and its height. */
  from: Point;
  door: Point;
  /** The light has to keep up with him all the time. */
  follow?: boolean;
  /** Other words for each step of the way. */
  tell?: string[];
  /** What the coach says: for a drag, and for a tap. */
  teach?: string[];
  /** Where he comes down, if not at the far left. */
  start?: number;
  light: Point;
  puppets: PuppetConfig[];
  /** Ledges in between: left, right, height. */
  isles?: [number, number, number][];
  /** The animal that the pieces make. */
  relic?: Relic;
  /** A second light that nobody can move. */
  lamp?: Point;
  /** Seconds the candle burns, and seconds it is out. */
  candle?: [number, number];
  key?: Point;
  /** The door is frozen shut. */
  ice?: boolean;
  /** It is afraid of light. Point the bright spot at it. */
  ghost?: Point;
  /** Doors that are none. */
  decoys?: Point[];
  /** A tap burns the shadow into the wall. */
  photo?: boolean;
  /** Seconds between two tomatoes from the critics. */
  tomatoes?: number;
  /** A goalkeeper in front of the door: x, highest and lowest place. */
  keeper?: [number, number, number];
  /** The lamp has two colours. A tap changes them. */
  tinted?: boolean;
  /** A moth loves the bright spot, and the king loves the moth. */
  moth?: boolean;
  /** The dog has the key. */
  dogKey?: boolean;
  /** Somebody hung the screen the wrong way up. */
  flip?: boolean;
  /** A shy door: the places it runs to. */
  shy?: Point[];
  /** He walks in his sleep and stops for nothing. */
  asleep?: boolean;
  /** What the real door says, and what the false one says. */
  says?: [string, string];
  /** One way through, used by #autoplay and by the test: [seconds, light x, light y], and the moments of the taps. */
  way: [number, number, number][];
  taps?: number[];
}

export const LEVELS: Level[] = [
  { title: 'Move the light', teach: ['Hold and drag the lamp'], hint: 'He walks on shadows', from: [190, 620], door: [612, 620], light: [470, 980],
    puppets: [{ kind: 'ferry', at: [330, 960], k: [2.6, 3.1], color: '#3fa7d6' }],
    way: [[0, 470, 980], [1.6, 318, 1130]] },
  { title: 'Going up', tell: ['', 'Put the shadow in front of him', 'Now lamp down! He rides up'], teach: ['Lamp down: shadow grows'], from: [190, 720], door: [600, 430], light: [250, 1000],
    puppets: [{ kind: 'tram', at: [352, 985], k: [2.6, 3], color: '#ef6f6c' }],
    way: [[0, 250, 1000], [1.6, 352, 1098], [4.6, 352, 1098], [7, 348, 1246]] },
  { title: 'The broken whale', tell: ['', 'Make one whale of the pieces', 'It is alive! Carry him to the door'], hint: 'One place for the light. One whole shadow', from: [170, 700], door: [622, 600], light: [580, 860],
    ...broken('whale', [322, 712], [330, 990], ['#3fa7d6', '#59a96a', '#f7b538', '#ef6f6c']),
    way: [[0, 580, 860], [2.4, 330, 990], [4.6, 330, 990], [6.4, 280, 1037]] },
  { title: 'Change here', tell: ['', 'Wait on the big shadow', 'Now the fast one'], teach: ['Step over to the other shadow'], hint: 'Near shadows are fast, far ones are slow', from: [160, 760], door: [615, 400], light: [300, 1000],
    puppets: [{ kind: 'cat', at: [268, 890], k: [1.65, 1.85], color: '#59a96a' }, { kind: 'gull', at: [390, 960], k: [2.8, 3.2], color: '#f7b538' }],
    way: [[0, 300, 1000], [1.6, 360, 1075], [7.5, 360, 1075], [10, 356, 1250]] },
  { title: 'Good dog?', teach: ['Feed him to the dog', 'Tap! Spit him to the door'], hint: 'Feed him. Then tap', from: [190, 640], door: [610, 420], light: [250, 940],
    puppets: [{ kind: 'dog', at: [360, 826] }],
    way: [[0, 250, 940], [1.8, 390, 1060], [3.6, 390, 1060], [4.8, 420, 1142]], taps: [5.6] },
  { title: 'Lost and found', tell: ['', 'Make a bridge first', 'Lamp down! Lift him to the key', 'Got it. Now back to the door'], teach: ['Lift him up to the key'], hint: 'No key, no door', from: [190, 700], door: [612, 700], light: [250, 1010], key: [505, 372],
    puppets: [{ kind: 'tram', at: [352, 985], k: [2.6, 3], color: '#b07cc6' }],
    way: [[0, 250, 1010], [1.6, 352, 1100], [5, 352, 1100], [7, 360, 1250], [8, 360, 1250], [10, 345, 1112]] },
  { title: 'Fly!', teach: ['Bring the bird to him', 'Tap, tap! Flap the wings'], hint: 'Tap to flap', from: [190, 760], door: [612, 330], light: [260, 960],
    puppets: [{ kind: 'dove', at: [360, 900] }],
    way: [[0, 260, 960], [1.8, 328, 985], [5.4, 328, 985], [6.6, 326, 1250]], taps: [6.8, 7.1, 7.4, 10.4, 10.7] },
  { title: 'The bird of light', tell: ['', 'Put the bird together', 'Lamp down! Fly him to the door'], hint: 'It remembers how to fly', from: [180, 800], door: [606, 340], light: [130, 960],
    ...broken('bird', [366, 812], [430, 1000], ['#ef6f6c', '#f7b538', '#b07cc6', '#3fa7d6']),
    way: [[0, 130, 960], [2.4, 430, 1000], [4.8, 430, 1000], [7.4, 421, 1144]] },
  { title: 'Two lights', teach: ['Move the golden lamp'], hint: 'Each lamp makes its own shadow', from: [165, 640], door: [622, 640], light: [150, 980], lamp: [430, 1186],
    puppets: [{ kind: 'plane', at: [360, 930], k: [1.95, 2.15], color: '#3fa7d6' }],
    way: [[0, 150, 980], [2, 228, 1186]] },
  { title: 'Boing', teach: ['Let him climb on the rabbit', 'Tap! Throw him'], tell: ['', 'Let him climb on the rabbit', 'Lamp down! Lift the rabbit'], hint: 'Tap to throw him', from: [190, 780], door: [606, 400], light: [300, 1000],
    puppets: [{ kind: 'rabbit', at: [340, 940] }],
    way: [[0, 300, 1000], [1.8, 424, 1064], [4.2, 424, 1064], [5.6, 400, 1215]], taps: [6.6] },
  { title: 'Bad candle', tell: ['', 'Bridge to the firm ledge', 'Now bridge to the door'], teach: ['Reach firm ground before dark'], hint: 'No light, no shadow. Find firm ground', from: [170, 700], door: [625, 610], light: [300, 960], isles: [[298, 402, 655]], candle: [3, 1.3],
    puppets: [{ kind: 'whale', at: [330, 900], k: [2, 2.2], color: '#59a96a' }],
    way: [[0, 300, 960], [1.1, 414, 1062], [3.4, 414, 1062], [4.2, 196, 1112]] },
  { title: 'Snap', tell: ['', 'Put the hand under him', 'Quick! Carry him to the door'], hint: 'His palm is ticklish. Do not let him wait', from: [150, 700], door: [622, 690], light: [430, 1010],
    puppets: [{ kind: 'croc', at: [400, 900] }],
    way: [[0, 430, 1010], [1.9, 505, 1150], [3.1, 505, 1150], [4.2, 225, 1150]] },
  { title: 'Swing', tell: ['', 'Hold still. The gull picks him up', 'Lamp down! Up to the door'], hint: 'Ride the swing', from: [185, 720], door: [612, 480], light: [330, 1000],
    puppets: [{ kind: 'gull', at: [360, 930], k: [2.2, 2.5], color: '#f7b538', swing: [78, 1.9] }],
    way: [[0, 330, 1000], [1.6, 355, 1068], [5, 355, 1068], [7.4, 355, 1212]] },
  { title: 'Seesaw', teach: ['Bring the plank between the ledges', 'Tap! Tip it over'], hint: 'Down to the middle, then up again', from: [190, 560], door: [612, 560], light: [300, 960],
    puppets: [{ kind: 'plank', at: [370, 930], k: [2.4, 2.5], color: '#a8703f' }],
    way: [[0, 300, 960], [1.4, 370, 1108], [12, 370, 1108]], taps: [1.6, 3.5] },
  { title: 'Boo', tell: ['', 'Bring him to the ledge', 'Follow the ghost with the bright spot', 'Now a bridge to the door'], hint: 'Ghosts melt in the bright spot', from: [170, 700], door: [622, 690], light: [300, 960], isles: [[322, 414, 690]], ghost: [546, 606],
    puppets: [{ kind: 'ferry', at: [340, 900], k: [2, 2.2], color: '#7a4fb0' }],
    way: [[0, 300, 960], [1.4, 422, 1064], [3.3, 422, 1064], [4.2, 546, 996], [11, 546, 996], [12.4, 212, 1072]] },
  { title: 'One of them lies', tell: ['', 'Put the shadow in front of him', 'Carry him to the honest door'], hint: 'The liar hides a surprise', from: [190, 620], door: [612, 790], light: [250, 1000], decoys: [[612, 420]], says: ['Only one of us|is a real door', 'We are both|real doors!'],
    puppets: [{ kind: 'tram', at: [352, 985], k: [2.6, 3], color: '#ef6f6c' }],
    way: [[0, 250, 1000], [1.6, 352, 1148], [4.8, 352, 1148], [7, 350, 1052]] },
  { title: 'Say cheese', tell: ['', 'Put the shadow here', 'Now move it on to the door'], teach: ['Put the shadow here', 'Tap! The shadow stays'], hint: 'Tap to keep a shadow', from: [160, 690], door: [622, 690], light: [300, 960], photo: true,
    puppets: [{ kind: 'plane', at: [360, 905], k: [2, 2.2], color: '#3fa7d6' }],
    way: [[0, 300, 960], [1.6, 424, 1076], [2.2, 424, 1076], [3.6, 254, 1076]], taps: [2] },
  { title: 'Tough crowd', teach: ['Keep the umbrella over him'], hint: 'Be his umbrella', from: [560, 720], door: [622, 720], light: [420, 1120], tomatoes: 0.8, follow: true,
    puppets: [{ kind: 'umbrella', at: [330, 912], k: [2.5, 2.6], color: '#d8364a' }],
    way: [[0, 420, 1120], [0.7, 495, 1120], [0.75, 495, 1120], [5.6, 140, 1120], [9, 140, 1120]] },
  { title: 'Penalty', teach: ['Put the finger behind him', 'Now! Tap!'], hint: 'Hold the finger behind him. Tap', from: [190, 660], door: [622, 560], light: [420, 1010], keeper: [528, 400, 590],
    puppets: [{ kind: 'flick', at: [205, 905] }],
    way: [[0, 420, 1010], [1.6, 372, 1150], [9, 372, 1150]], taps: [3.62] },
  { title: 'Red light, blue light', teach: ['Line the three shadows up', 'Now! Tap to change the colour'], hint: 'A shadow vanishes in light of its own colour', from: [165, 690], door: [622, 690], light: [300, 960], tinted: true,
    puppets: [{ kind: 'bird', at: [308, 889], k: [2.05, 2.15], color: '#2f6fd0', tint: 'blue' }, { kind: 'bird', at: [367, 889], k: [2.05, 2.15], color: '#d8364a', tint: 'red' }, { kind: 'bird', at: [427, 889], k: [2.05, 2.15], color: '#2f6fd0', tint: 'blue' }],
    way: [[0, 300, 960], [1.6, 356, 1060], [9, 356, 1060]], taps: [3.05, 4.1] },
  { title: 'The moth', tell: ['', 'Lead the moth to the key', 'Now lead it to the ledge', 'And on to the door'], teach: ['Lead the moth, he follows'], hint: 'He follows the moth, the moth follows the light', from: [332, 700], door: [622, 700], light: [230, 960], start: 214, isles: [[414, 490, 700]], key: [52, 664], moth: true,
    puppets: [{ kind: 'gull', at: [397, 905], k: [2, 2.2], color: '#f7b538' }, { kind: 'gull', at: [590, 905], k: [2, 2.2], color: '#59a96a' }],
    way: [[0, 230, 960], [1.4, 40, 1000], [2.8, 40, 1000], [3.6, 474, 1078], [8, 474, 1078], [8.8, 650, 1078]] },
  { title: 'The dog ate it', tell: ['', 'Bring the dog closer', 'Now feed him to the dog', 'Aim at the door'], teach: ['Bring the dog closer', 'Tap! Woof!'], hint: 'He has the key. Make him bark', from: [190, 640], door: [612, 430], light: [250, 940], dogKey: true,
    puppets: [{ kind: 'dog', at: [400, 826] }],
    way: [[0, 250, 940], [1.6, 330, 1052], [3, 330, 1052], [4, 462, 1060], [5.6, 462, 1060], [6.8, 470, 1142]], taps: [2.4, 7.6] },
  { title: 'Who hung this?', tell: ['', 'Put the shadow in front of him', 'Now lift him to the door'], from: [190, 620], door: [612, 520], light: [300, 1000], flip: true,
    puppets: [{ kind: 'tram', at: [352, 985], k: [2.6, 3], color: '#59a96a' }],
    way: [[0, 300, 1000], [1.6, 352, 1148], [4.6, 352, 1148], [6.4, 348, 1200]] },
  { title: 'Shy door', tell: ['', 'Bridge to the door. Slowly...', 'It ran up! Lift him', 'Now down again'], teach: ['Go near, the door runs'], hint: 'Do not scare it', from: [170, 640], door: [470, 640], light: [300, 960], shy: [[612, 480], [612, 760]],
    puppets: [{ kind: 'whale', at: [340, 930], k: [2.3, 2.6], color: '#ef6f6c' }],
    way: [[0, 300, 960], [1.6, 346, 1130], [4.4, 346, 1130], [6.4, 300, 1236], [8.6, 300, 1236], [10.6, 300, 1046]] },
  { title: 'Sleepwalker', teach: ['Stay ahead of him'], hint: 'He will not stop. Hush', from: [190, 690], door: [622, 690], light: [300, 960], asleep: true, follow: true,
    puppets: [{ kind: 'ferry', at: [350, 905], k: [2, 2.2], color: '#7a4fb0' }],
    way: [[0, 300, 960], [1.4, 392, 1074], [3.2, 392, 1074], [5.4, 262, 1074]] },
  { title: 'The dragon', tell: ['', 'Let him walk on the dragon', 'Lamp down! Raise the dragon'], teach: ['Let him walk on the dragon', 'Tap! Breathe fire'], hint: 'Tap to breathe fire', from: [150, 720], door: [618, 470], light: [300, 950], ice: true,
    puppets: [{ kind: 'dragon', at: [420, 860] }],
    way: [[0, 300, 950], [1.8, 362, 985], [6.4, 362, 985], [8.4, 352, 1200]], taps: [9, 9.8, 10.6] },
  { title: 'The last ship', tell: ['', 'Build the ship', 'Lamp up! Sail down to the door'], hint: 'All aboard, Your Majesty', from: [180, 470], door: [612, 800], light: [590, 850],
    ...broken('ship', [346, 480], [300, 1000], ['#f7b538', '#ef6f6c', '#59a96a', '#b07cc6']),
    way: [[0, 590, 850], [2.6, 300, 1000], [5, 300, 1000], [7.6, 293, 863]] },
];

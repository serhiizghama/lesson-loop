/**
 * Draws one picture per lesson item and writes the manifest the app reads.
 *
 * Run it after adding an item to a lesson:
 *
 *     npm run pictures
 *
 * Pictures live at `public/pics/<lesson>/<item>.<ext>` and are looked up by
 * `<lesson>/<item>`. An item with no picture is not an error: the block views fall back
 * to its emoji, so a half-drawn lesson still plays (design D94).
 *
 * Two kinds of picture, because one generator is wrong for both jobs:
 *
 *   • Drawings come from the Gemini web app through `gimg` — a real network call of about
 *     a minute each, so existing files are never redrawn. The first animal is drawn from
 *     the style description alone and every later one is drawn *against it* as a
 *     reference, which is what keeps fifty pictures looking like one set (design D95).
 *
 *   • Colours are written here as SVG, not drawn. "Red" has to be red: a diffusion model
 *     gets the hue approximately right, which is precisely the one thing this lesson
 *     teaches. A shape with a declared fill is exact, weighs 400 bytes and scales
 *     (design D96).
 *
 * Numbers keep their keycap emoji deliberately — see NUMBERS_STAY_EMOJI below.
 */
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import type { Lesson } from '../src/shared/types'

const LESSONS = 'lessons'
const PICS = join('public', 'pics')
const MANIFEST = join('src', 'blocks', 'pictures.ts')
/** Full-size generator output, kept out of git: 2 MB a picture against 35 KB shipped. */
const ORIGINALS = '.pics-src'
const GIMG = process.env['LESSONLOOP_GIMG'] ?? '../gemini-img/gimg'

/** What the browser is served. 512 is twice the largest slot the layout ever gives one. */
const WEB_PX = 512

/** Attempts against a cookie rotating underneath the run. Four covers a busy Chrome. */
const RETRIES = 4

/**
 * The style, written once. Everything after it is one noun phrase, so a new item is one
 * line in SUBJECTS and never a new opinion about how the set should look.
 */
const STYLE =
  'Flat vector illustration for a small child, drawn with thick dark-navy outlines of even ' +
  'weight, flat colours, no gradients, no texture, simple rounded friendly shapes. ' +
  'Centred with generous empty margin, on a plain solid white background. ' +
  'Absolutely no text, no letters, no numbers, no speech bubbles, no frame, no border, ' +
  'no drop shadow, no background scenery and no other objects.'

/**
 * The anchor. Drawn from STYLE alone; every other drawing is generated with this file
 * attached, which holds line weight and palette together far better than repeating
 * adjectives does. Delete it and the whole set redraws — that is the intent.
 */
const ANCHOR = 'animals/dog'

type Recipe = {
  /** The subject, as the model is asked for it. */
  subject: string
}

/**
 * Ordered only in that the anchor is drawn first; everything else is drawn against it.
 *
 * Keyed by *topic*, not by lesson: the same dog is the same dog in both halves of
 * Animals, and a topic keeps one set of pictures however it is divided into parts.
 * `recipeFor` falls back from the lesson to its topic.
 */
const SUBJECTS: Record<string, Recipe> = {
  // ── animals ───────────────────────────────────────────────────────────────
  'animals/dog': { subject: 'a happy dog, whole body, sitting, seen from the front' },
  'animals/cat': { subject: 'a happy cat, whole body, sitting, seen from the front' },
  'animals/bird': { subject: 'a happy little bird with bright feathers, whole body, perched, seen from the front' },
  'animals/fish': { subject: 'a happy orange fish, whole body, seen from the side, no water around it' },
  'animals/rabbit': { subject: 'a happy white rabbit with long ears, whole body, sitting, seen from the front' },
  'animals/elephant': { subject: 'a happy grey elephant, whole body, standing, seen from the front' },
  'animals/lion': { subject: 'a happy lion with a golden mane, whole body, sitting, seen from the front' },
  'animals/monkey': { subject: 'a happy brown monkey, whole body, sitting, seen from the front' },
  'animals/bear': { subject: 'a happy brown bear, whole body, sitting, seen from the front' },
  'animals/duck': { subject: 'a happy yellow duck, whole body, standing, seen from the side' },

  // ── my body ───────────────────────────────────────────────────────────────
  //
  // Parts on their own, never the same head six times with a different part emphasised.
  // That was drawn first and thrown away: at the size a match tile gives it, "eyes",
  // "nose" and "mouth" came out as three copies of one boy's face, and an exercise whose
  // whole question is *which part is this* stops having an answer. The emoji they replace
  // were already isolated parts, and for exactly this reason (design D100).
  'body-parts/eyes': {
    subject:
      'a pair of big friendly cartoon eyes with eyebrows above them, side by side, alone ' +
      'in the picture — no face and no head around them',
  },
  'body-parts/ears': {
    subject: 'one human ear seen from the side, alone in the picture — no face and no head',
  },
  'body-parts/nose': {
    subject: 'one human nose seen from the front, alone in the picture — no face and no head',
  },
  'body-parts/mouth': {
    subject:
      'one smiling closed mouth with soft pink lips, alone in the picture — no face and no head',
  },
  'body-parts/teeth': {
    subject: 'one big clean white tooth, alone in the picture',
  },
  // The one head in the set, so it stays tellable from everything else at tile size.
  'body-parts/hair': {
    subject:
      "a child's head seen from the front with a big bouncy head of thick hair as the clear " +
      'focus, cropped just below the chin',
  },
  'body-parts/hand': { subject: "a child's open hand with five fingers spread, palm towards the viewer" },
  'body-parts/foot': { subject: "a child's bare foot with five toes, seen from the side" },
  'body-parts/leg': { subject: "a child's whole leg from hip to bare foot, seen from the side" },
  'body-parts/arm': { subject: "a child's whole arm from shoulder to open hand, seen from the side" },

  // ── yummy food ────────────────────────────────────────────────────────────
  'food/apple': { subject: 'one shiny red apple with a green leaf' },
  'food/banana': { subject: 'one ripe yellow banana' },
  'food/egg': { subject: 'one white chicken egg standing in a little egg cup' },
  'food/rice': { subject: 'a bowl of white rice' },
  'food/bread': { subject: 'one golden loaf of bread' },
  'food/noodles': { subject: 'a bowl of noodles with a pair of chopsticks lifting some of them' },
  'food/milk': { subject: 'one tall glass of white milk' },
  'food/water': { subject: 'one tall glass of clear water' },
  'food/cake': { subject: 'one slice of birthday cake with pink icing and a lit candle' },
  'food/ice-cream': { subject: 'one ice cream cone with two scoops' },

  // ── fruit, drinks, family, places ────────────────────────────────────────
  // These four topics are NOT drawn. Their pictures are Microsoft Fluent Emoji (MIT —
  // see THIRD_PARTY_NOTICES.md), rendered onto the same 512 white square, because a word
  // this plain does not need a generated drawing. The recipes below exist only because
  // every item needs one; deleting one of these pictures would make this script draw a
  // replacement in the house style, which would not match the rest of its topic.
  //
  // Fruit shows several pieces, because the word on the card is plural: one orange under
  // "oranges" teaches the wrong number.
  'fruit/orange': { subject: 'three round oranges in a small group, one with a green leaf' },
  'fruit/pear': { subject: 'two green pears side by side' },
  'fruit/grape': { subject: 'one bunch of purple grapes with a green leaf' },
  'fruit/watermelon': { subject: 'two triangle slices of watermelon with red flesh, black seeds and a green rind' },

  // ── drinks ────────────────────────────────────────────────────────────────
  'drinks/milk': { subject: 'one tall glass of white milk' },
  'drinks/water': { subject: 'one tall glass of clear water' },
  'drinks/juice': { subject: 'one small orange juice box with a bendy straw and a plain label with no writing' },
  'drinks/tea': { subject: 'one small green Japanese tea cup with no handle, full of green tea, with a little steam' },

  // ── family ────────────────────────────────────────────────────────────────
  'family/mom': { subject: 'one smiling young mother with light skin and shoulder-length dark brown hair, wearing an apron, head and shoulders' },
  'family/dad': { subject: 'one smiling tall father with light skin and short dark brown hair, wearing a shirt and tie, head and shoulders' },
  'family/brother': { subject: 'one smiling boy of about eight with light skin and short dark brown hair, wearing a football shirt and holding a soccer ball, head and shoulders' },
  'family/sister': { subject: 'one smiling girl of about seven with light skin and long brown hair, head and shoulders' },
  'family/grandma': { subject: 'one smiling grandmother with light skin, grey hair in a bun and round glasses, head and shoulders' },
  'family/grandpa': { subject: 'one smiling grandfather with light skin and short grey hair, wearing a cosy cardigan, head and shoulders' },

  // ── places ────────────────────────────────────────────────────────────────
  'places/park': { subject: 'a small park as an isolated vignette: one green tree, one bench and one swing on a patch of grass' },
  'places/school': { subject: 'a small school building as an isolated vignette, with a clock above the door and no sign' },
  'places/home': { subject: 'a small cosy house as an isolated vignette, with a red roof, a door and two windows' },
  'places/zoo': { subject: 'a zoo entrance as an isolated vignette: a plain arched gate with no sign, and a giraffe looking over it' },

  // ── clothes, home, school, weather ───────────────────────────────────────
  // NOT drawn either, for the reason above: Fluent Emoji, except the fridge, which Fluent does
  // not have and which is our own SVG (.pics-src/home-fridge.svg). The fridge's recipe is the
  // one meant to be used: it is the fallback if that drawing is ever deleted.
  'clothes/shirt': { subject: 'one short-sleeved shirt laid flat' },
  'clothes/pants': { subject: 'one pair of blue trousers laid flat' },
  'clothes/shoes': { subject: 'a pair of two running shoes side by side' },
  'clothes/socks': { subject: 'a pair of two striped socks' },
  'clothes/hat': { subject: 'one sun hat with a ribbon' },
  'clothes/dress': { subject: 'one blue dress on no hanger' },
  'clothes/jacket': { subject: 'one warm buttoned jacket laid flat' },
  'clothes/gloves': { subject: 'a pair of two woollen gloves' },
  'clothes/scarf': { subject: 'one red woollen scarf' },
  'clothes/boots': { subject: 'a pair of two red boots side by side' },

  'home/bed': { subject: 'one single bed with a blue blanket, seen from the side' },
  'home/door': { subject: 'one closed wooden front door in its frame' },
  'home/window': { subject: 'one square window with four panes, seen from the front' },
  'home/sofa': { subject: 'one small blue sofa, seen from the front' },
  'home/tv': { subject: 'one small television on two short legs, with a blank screen' },
  'home/house': { subject: 'one small cosy house with a red roof, a door and a window' },
  'home/bath': { subject: 'one white bathtub full of bubbles' },
  'home/key': { subject: 'one golden door key' },
  'home/garden': { subject: 'a small garden as an isolated vignette: one tree with three tulips in front of it' },
  'home/fridge': { subject: 'a small white two-door kitchen fridge, seen from the front' },

  'school/pencil': { subject: 'one yellow pencil, sharpened' },
  'school/pen': { subject: 'one blue ballpoint pen with its clip' },
  'school/book': { subject: 'one open book, seen from the front' },
  'school/notebook': { subject: 'one closed notebook with a plain label and no writing' },
  'school/bag': { subject: 'one red school backpack' },
  'school/ruler': { subject: 'one straight ruler with tick marks and no numbers' },
  'school/scissors': { subject: 'one pair of scissors with round red handles' },
  'school/chair': { subject: 'one plain wooden chair, seen from the front' },
  'school/teacher': { subject: 'one smiling woman teacher with light skin and glasses, in front of a blank green chalkboard, head and shoulders' },
  'school/clock': { subject: 'one round wall clock showing one o\'clock, with no numbers' },

  'weather/sunny': { subject: 'one smiling-free golden sun with short rays' },
  'weather/rainy': { subject: 'one grey cloud with blue raindrops falling from it' },
  'weather/cloudy': { subject: 'one soft white cloud' },
  'weather/windy': { subject: 'one puff of wind with curling lines and no face' },
  'weather/hot': { subject: 'one red, sweating, overheated round face' },
  'weather/snowy': { subject: 'one large blue snowflake' },
  'weather/cold': { subject: 'one blue, shivering, frozen round face' },
  'weather/rainbow': { subject: 'one rainbow arc' },
  'weather/thunder': { subject: 'one dark storm cloud with a yellow lightning bolt and rain' },
  'weather/umbrella': { subject: 'one open purple umbrella' },

  // ── the ten twelve-word pages ─────────────────────────────────────────────
  // NOT drawn, for the same reason: Fluent Emoji, alone or two or three composed, and our own
  // SVGs (.pics-src/<topic>-<item>.svg) where Fluent has nothing that says the word — above
  // all the prepositions, which show a place rather than a thing (design D180).
  'greetings/hello': { subject: 'one simple scene made of: grinning face with smiling eyes, waving hand' },
  'greetings/goodbye': { subject: 'one simple scene made of: door, woman walking, waving hand' },
  'greetings/good-morning': { subject: 'one simple scene made of: sunrise over mountains, rooster' },
  'greetings/good-afternoon': { subject: 'one simple scene made of: sun, house with garden' },
  'greetings/good-evening': { subject: 'one cityscape at dusk' },
  'greetings/good-night': { subject: 'one simple scene made of: last quarter moon face, star' },
  'greetings/please': { subject: 'one simple scene made of: pleading face, folded hands' },
  'greetings/thank-you': { subject: 'one simple scene made of: wrapped gift, red heart' },
  'greetings/youre-welcome': { subject: 'one simple scene made of: smiling face with smiling eyes, thumbs up' },
  'greetings/my-name-is': { subject: 'one simple scene made of: identification card, girl' },
  'greetings/nice-to-meet-you': { subject: 'one simple scene made of: girl, boy, handshake' },
  'greetings/how-are-you': { subject: 'one simple scene made of: speech balloon, red question mark, girl' },

  'feelings/happy': { subject: 'one grinning face with smiling eyes' },
  'feelings/sad': { subject: 'one crying face' },
  'feelings/angry': { subject: 'one pouting face' },
  'feelings/scared': { subject: 'one face screaming in fear' },
  'feelings/excited': { subject: 'one star-struck' },
  'feelings/tired': { subject: 'one yawning face' },
  'feelings/sleepy': { subject: 'one simple scene made of: sleeping face, crescent moon' },
  'feelings/hungry': { subject: 'one simple scene made of: drooling face, fork and knife with plate' },
  'feelings/thirsty': { subject: 'one simple scene made of: hot face, glass of milk' },
  'feelings/surprised': { subject: 'one astonished face' },
  'feelings/bored': { subject: 'one unamused face' },
  'feelings/proud': { subject: 'one simple scene made of: smiling face with smiling eyes, trophy' },

  'actions/run': { subject: 'one person running facing right' },
  'actions/walk': { subject: 'one person walking facing right' },
  'actions/jump': { subject: 'one person playing handball' },
  'actions/dance': { subject: 'one woman dancing' },
  'actions/sing': { subject: 'one simple scene made of: singer, musical notes' },
  'actions/read': { subject: 'one simple scene made of: girl, open book' },
  'actions/write': { subject: 'one simple scene made of: page facing up, writing hand' },
  'actions/draw': { subject: 'one simple scene made of: cat face, crayon' },
  'actions/swim': { subject: 'one person swimming' },
  'actions/clap': { subject: 'one clapping hands' },
  'actions/throw': { subject: 'a boy throwing a ball away from him' },
  'actions/catch': { subject: 'a girl with both hands out, catching a ball' },

  'routines/wake-up': { subject: 'one simple scene made of: alarm clock, sun, yawning face' },
  'routines/get-dressed': { subject: 'one simple scene made of: jeans, t-shirt, boy' },
  'routines/brush-my-teeth': { subject: 'one simple scene made of: beaming face with smiling eyes, toothbrush' },
  'routines/wash-my-face': { subject: 'one simple scene made of: smiling face with smiling eyes, sweat droplets, soap, bubbles' },
  'routines/eat-breakfast': { subject: 'one simple scene made of: sun, bread, cooking, glass of milk' },
  'routines/go-to-school': { subject: 'one simple scene made of: school, person walking facing right, backpack' },
  'routines/study': { subject: 'one simple scene made of: books, memo' },
  'routines/play': { subject: 'one simple scene made of: boy, girl, soccer ball' },
  'routines/take-a-bath': { subject: 'one person taking bath' },
  'routines/eat-dinner': { subject: 'one simple scene made of: curry rice, fork and knife, crescent moon' },
  'routines/read-a-book': { subject: 'one simple scene made of: boy, open book' },
  'routines/go-to-bed': { subject: 'one simple scene made of: person in bed, crescent moon' },

  'toys/ball': { subject: 'one soccer ball' },
  'toys/doll': { subject: 'one doll in a pink dress' },
  'toys/teddy-bear': { subject: 'one teddy bear' },
  'toys/toy-car': { subject: 'one automobile' },
  'toys/blocks': { subject: 'coloured wooden toy blocks stacked as a little house, with no letters' },
  'toys/kite': { subject: 'one kite' },
  'toys/puzzle': { subject: 'one puzzle piece' },
  'toys/yo-yo': { subject: 'one yo-yo' },
  'toys/board-game': { subject: 'one simple scene made of: chess pawn, game die' },
  'toys/robot': { subject: 'one robot' },
  'toys/train-set': { subject: 'one simple scene made of: locomotive, railway car' },
  'toys/jump-rope': { subject: 'one jump rope with two pink handles' },

  'transport/car': { subject: 'one automobile' },
  'transport/bus': { subject: 'one bus' },
  'transport/train': { subject: 'one high-speed train' },
  'transport/bicycle': { subject: 'one bicycle' },
  'transport/motorcycle': { subject: 'one motorcycle' },
  'transport/airplane': { subject: 'one airplane' },
  'transport/boat': { subject: 'one sailboat' },
  'transport/ship': { subject: 'one passenger ship' },
  'transport/taxi': { subject: 'one taxi' },
  'transport/helicopter': { subject: 'one helicopter' },
  'transport/truck': { subject: 'one delivery truck' },
  'transport/subway': { subject: 'one metro' },

  'opposites/big': { subject: 'one elephant' },
  'opposites/small': { subject: 'one mouse' },
  'opposites/hot': { subject: 'one pot of food' },
  'opposites/cold': { subject: 'one simple scene made of: glass of milk, ice, snowflake' },
  'opposites/fast': { subject: 'one simple scene made of: dashing away, leopard' },
  'opposites/slow': { subject: 'one turtle' },
  'opposites/long': { subject: 'one long green snake stretched across the picture' },
  'opposites/short': { subject: 'one short pencil beside a tall grey one' },
  'opposites/happy': { subject: 'one girl' },
  'opposites/sad': { subject: 'one simple scene made of: boy, droplet' },
  'opposites/clean': { subject: 'one tidy little bedroom with sparkles' },
  'opposites/dirty': { subject: 'a pair of blue shoes covered in mud' },

  'prepositions/in': { subject: 'a red ball sitting in an open cardboard box' },
  'prepositions/on': { subject: 'a red book lying on a wooden table' },
  'prepositions/under': { subject: 'a red cat sitting under a blue chair' },
  'prepositions/behind': { subject: 'a red school bag half hidden behind an open blue door' },
  'prepositions/in-front-of': { subject: 'a child in a red shirt standing in front of a class of pupils at desks' },
  'prepositions/next-to': { subject: 'two children sitting side by side on one bench' },
  'prepositions/between': { subject: 'a red ball between two closed cardboard boxes' },
  'prepositions/near': { subject: 'a house with a small park a short way from it' },
  'prepositions/above': { subject: 'a red framed picture on the wall above a blue sofa, not touching it' },
  'prepositions/below': { subject: 'a pair of red shoes on the floor below a wall shelf' },
  'prepositions/inside': { subject: 'a red gift wholly inside a closed see-through bag' },
  'prepositions/outside': { subject: 'two children playing outside on the grass, a house behind them' },

  'hobbies/singing': { subject: 'one simple scene made of: microphone, musical notes' },
  'hobbies/dancing': { subject: 'one simple scene made of: man dancing, woman dancing' },
  'hobbies/drawing': { subject: 'one simple scene made of: rabbit, pencil' },
  'hobbies/painting': { subject: 'one simple scene made of: artist palette, paintbrush' },
  'hobbies/reading': { subject: 'one simple scene made of: books, open book' },
  'hobbies/cooking': { subject: 'one simple scene made of: woman cook, pot of food' },
  'hobbies/cycling': { subject: 'one person biking' },
  'hobbies/swimming': { subject: 'one woman swimming' },
  'hobbies/playing-soccer': { subject: 'one simple scene made of: goal net, soccer ball' },
  'hobbies/taking-photos': { subject: 'one simple scene made of: camera with flash, tulip' },
  'hobbies/gardening': { subject: 'one simple scene made of: potted plant, gloves' },
  'hobbies/playing-the-piano': { subject: 'one simple scene made of: musical keyboard, musical note' },

  'school-objects/pencil': { subject: 'one yellow pencil, sharpened' },
  'school-objects/pen': { subject: 'one blue ballpoint pen with its clip' },
  'school-objects/book': { subject: 'one open book, seen from the front' },
  'school-objects/notebook': { subject: 'one closed notebook with a plain label and no writing' },
  'school-objects/eraser': { subject: 'one white eraser in a blue sleeve, with a few rubbings' },
  'school-objects/ruler': { subject: 'one straight ruler with tick marks and no numbers' },
  'school-objects/school-bag': { subject: 'one red school backpack' },
  'school-objects/scissors': { subject: 'one pair of scissors with round red handles' },
  'school-objects/glue': { subject: 'one glue stick with its cap off' },
  'school-objects/desk': { subject: 'one wooden desk with two drawers' },
  'school-objects/chair': { subject: 'one plain wooden chair, seen from the front' },
  'school-objects/crayons': { subject: 'one crayon' },
}

/**
 * Colour swatches, written not drawn. Hues are the ones a children's book uses — a real
 * scarlet rather than #ff0000, which reads as a warning light next to the drawings.
 */
const COLOURS: Record<string, string> = {
  red: '#e04338',
  blue: '#3a7bd5',
  yellow: '#f5c518',
  green: '#4caf62',
  orange: '#f08a24',
  purple: '#8e5bc4',
  pink: '#f27ba8',
  brown: '#9a6234',
  black: '#2b2b33',
  white: '#ffffff',
}

/** The outline the drawings use, so a swatch sits in the same set as a drawn animal. */
const INK = '#1f2a52'

/** Two lobes and a point. Written out because a heart is not a formula. */
const HEART =
  'M256 446C86 340 46 232 106 156 160 88 232 106 256 168 280 106 352 88 406 156 466 232 426 340 256 446Z'

/**
 * Shapes, written not drawn, for the same reason the colours are (design D96, D120): the
 * one thing a shapes lesson teaches is the geometry, and a diffusion model draws an
 * approximate rectangle. An approximate rectangle is a wrong answer.
 *
 * They are written here rather than taken from the emoji font because the font is wrong:
 * the only round emoji is a circle, so an oval has to be borrowed from it — the teacher's
 * own page labels a green circle "oval" — and the geometric characters for a rectangle
 * render as an outline, a filled box or nothing at all depending on the device.
 *
 * Colours are the palette's own, so that a shape and the colour lesson agree on what
 * "red" is: a child meets the same red twice.
 */
const SHAPES: Record<string, { fill: string; body: string }> = {
  circle: { fill: COLOURS['red'] ?? '', body: '<circle cx="256" cy="256" r="196"/>' },
  square: { fill: COLOURS['blue'] ?? '', body: '<rect x="70" y="70" width="372" height="372" rx="12"/>' },
  triangle: { fill: COLOURS['yellow'] ?? '', body: '<path d="M256 74 446 420 66 420Z"/>' },
  rectangle: { fill: COLOURS['green'] ?? '', body: '<rect x="46" y="136" width="420" height="240" rx="12"/>' },
  star: { fill: COLOURS['yellow'] ?? '', body: `<path d="${starPath()}"/>` },
  heart: { fill: COLOURS['red'] ?? '', body: `<path d="${HEART}"/>` },
  oval: { fill: COLOURS['green'] ?? '', body: '<ellipse cx="256" cy="256" rx="206" ry="136"/>' },
  diamond: { fill: COLOURS['blue'] ?? '', body: '<path d="M256 58 442 256 256 454 70 256Z"/>' },
}

/**
 * A five-pointed star, computed rather than typed: ten points whose coordinates have to
 * agree to look like a star at all, and a typo in one of them reads as a wrong answer.
 */
function starPath(): string {
  const cx = 256
  const cy = 256
  const round = (n: number) => Math.round(n * 10) / 10
  const points: string[] = []
  for (let i = 0; i < 10; i += 1) {
    const r = i % 2 === 0 ? 200 : 82
    const angle = (i / 10) * 2 * Math.PI - Math.PI / 2
    points.push(`${round(cx + r * Math.cos(angle))} ${round(cy + r * Math.sin(angle))}`)
  }
  return `M${points.join(' ')}Z`
}


/**
 * Numbers keep 1️⃣…🔟 and get no picture at all.
 *
 * A drawn numeral is the one thing this generator is worst at — a four that reads as a
 * nine is not a style problem, it is a wrong answer in front of a child — and an SVG
 * numeral would have to trust a rounded font that only Apple devices have. Counting
 * pictures already exist as the `dots` tag, which the "How Many Apples?" block shows.
 * Left here as a decision rather than an omission (design D97).
 */
const NUMBERS_STAY_EMOJI = 'numbers'

function die(message: string): never {
  console.error(`\n  ✗ ${message}\n`)
  process.exit(1)
}

/**
 * The topic a lesson belongs to. A topic is one file now — it declares its parts inside
 * itself rather than being split across `-1` and `-2` files — so this is the identity
 * for every shipped lesson. The trailing part number is still stripped, for a lesson
 * written before the merge.
 */
function topicOf(lessonId: string): string {
  return lessonId.replace(/-\d+$/, '')
}

/** The recipe for an item, by its lesson first and then by its topic. */
function recipeFor(lessonId: string, itemId: string): Recipe | undefined {
  return SUBJECTS[`${lessonId}/${itemId}`] ?? SUBJECTS[`${topicOf(lessonId)}/${itemId}`]
}

function lessons(): Array<{ file: string; lesson: Lesson }> {
  return readdirSync(LESSONS)
    .filter((f) => f.endsWith('.json'))
    .sort()
    .map((file) => ({ file, lesson: JSON.parse(readFileSync(join(LESSONS, file), 'utf8')) as Lesson }))
}

/**
 * `gimg` reads a Chrome cookie that Chrome itself rotates every few minutes, so a long run
 * would fail somewhere in the middle on a session captured at the start. Recapturing costs
 * a second and no network, so it is done before every single drawing.
 *
 * Recapturing is still not a guarantee: a Chrome that is open and signed in rotates the
 * cookie in the background, and a rotation landing between this call and the request that
 * follows it invalidates the copy just taken. That race is what RETRIES exists for. Set
 * GEMINI_IMG_CHROME_PROFILE to a profile that is signed in but never opened to avoid it.
 */
function refreshSession(): void {
  const auth = spawnSync(GIMG, ['auth'], { encoding: 'utf8' })
  if (auth.error !== undefined) {
    die(
      `cannot run \`${GIMG}\`.\n` +
        `    Pictures are drawn through the gemini-img CLI; set LESSONLOOP_GIMG to its path.`,
    )
  }
  // exit 3 is a stale session, which is what this call just fixed; anything else is real.
  if (auth.status !== 0 && auth.status !== 3) {
    die(`\`gimg auth\` failed (exit ${auth.status}):\n${auth.stderr}`)
  }
}

/** Synchronous, because this script is a queue of one-at-a-time calls, not a pipeline. */
function pause(ms: number): void {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms)
}

/** One capture-then-ask attempt. Separated only so the retry above reads as one line. */
function generate(prompt: string, refs: string[], stem: string) {
  refreshSession()
  return spawnSync(
    GIMG,
    ['gen', prompt, ...refs.flatMap((r) => ['--ref', r]), '-o', resolve(ORIGINALS), '--name', stem],
    { encoding: 'utf8' },
  )
}

function draw(key: string, recipe: Recipe, target: string): void {
  // Absolute, always: the gimg entry point cds into its own directory before running, so
  // a path relative to this repo would be looked up inside the generator's checkout.
  const refs: string[] = []
  if (key !== ANCHOR) refs.push(resolve(PICS, `${ANCHOR}.jpg`))

  const attached =
    refs.length === 0
      ? ''
      : ' Match the attached reference image EXACTLY in drawing style — the same outline ' +
        'weight, the same flat colouring, the same proportions and the same size in frame — ' +
        'while giving the subject its own natural colours.'

  const prompt = `Generate a square image (1:1) of ${recipe.subject}. ${STYLE}${attached}`
  const stem = key.replace('/', '-')

  mkdirSync(ORIGINALS, { recursive: true })
  let run = generate(prompt, refs, stem)
  // Everything except a real account limit is retried. A rotated cookie (exit 3) and a
  // "something went wrong" from the far end are both routine over a run this long, and a
  // prompt that is genuinely wrong fails the same way every time — so it exhausts the
  // retries and is reported anyway, a minute later than it could have been.
  for (let attempt = 1; attempt <= RETRIES && run.status !== 0 && run.status !== 4; attempt += 1) {
    const why = run.status === 3 ? 'session rotated mid-request' : 'generator refused'
    console.log(`        ${why}, retrying ${key} (${attempt}/${RETRIES})`)
    pause(5_000)
    run = generate(prompt, refs, stem)
  }
  if (run.status === 4) die(`the Gemini account is limited — stopping.\n${run.stdout}${run.stderr}`)
  if (run.status !== 0) die(`\`gimg gen\` failed on ${key} (exit ${run.status}):\n${run.stdout}${run.stderr}`)

  const original = join(ORIGINALS, `${stem}.jpg`)
  if (!existsSync(original)) die(`\`gimg gen\` reported success but wrote no file for ${key}`)

  mkdirSync(join(PICS, key.split('/')[0] ?? ''), { recursive: true })
  const resized = spawnSync('sips', ['-Z', String(WEB_PX), '-s', 'format', 'jpeg', original, '--out', target])
  if (resized.status !== 0) die(`\`sips\` failed on ${original}`)
  if (statSync(target).size === 0) {
    rmSync(target, { force: true })
    die(`produced an empty picture for ${key}`)
  }
}

/**
 * The swatch shape: a closed curve through six points at deliberately uneven radii, so a
 * colour arrives looking drawn by the same hand as everything beside it rather than as
 * the geometric circle its emoji already was. Fixed numbers, so every hue is the same
 * shape and the set reads as one object in ten colours.
 */
const RADII = [205, 182, 214, 188, 206, 193]

function blobPath(): string {
  const cx = 256
  const cy = 256
  const points = RADII.map((r, i) => {
    const angle = (i / RADII.length) * 2 * Math.PI
    return [cx + r * Math.cos(angle), cy + r * Math.sin(angle)] as const
  })

  // Catmull-Rom through the points, converted to cubics: the shape has to close on itself
  // without a visible corner, which a polyline of quadratics does not manage.
  const at = (i: number) => points[(i + points.length) % points.length] as readonly [number, number]
  const round = (n: number) => Math.round(n * 10) / 10
  let d = `M${round(at(0)[0])} ${round(at(0)[1])}`
  for (let i = 0; i < points.length; i += 1) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)]
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6]
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6]
    d += `C${round(c1[0] ?? 0)} ${round(c1[1] ?? 0)} ${round(c2[0] ?? 0)} ${round(c2[1] ?? 0)} ${round(p2[0])} ${round(p2[1])}`
  }
  return `${d}Z`
}

function swatch(fill: string): string {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">` +
    `<path d="${blobPath()}" fill="${fill}" stroke="${INK}" stroke-width="22" stroke-linejoin="round"/>` +
    `</svg>\n`
  )
}

/**
 * The SVG for an item that is written rather than drawn, or null for one that is drawn.
 *
 * Two lessons qualify and they qualify for the same reason: the exact hue and the exact
 * geometry are the content, so they are declared here and not asked of a model.
 */
function written(lessonId: string, itemId: string): string | null {
  if (topicOf(lessonId) === 'colours') {
    const fill = COLOURS[itemId]
    return fill === undefined ? null : swatch(fill)
  }
  if (topicOf(lessonId) === 'shapes') {
    const shape = SHAPES[itemId]
    return shape === undefined ? null : outline(shape.fill, shape.body)
  }
  return null
}

/** A shape on the same ground as a swatch: its own fill, the drawings' ink around it. */
function outline(fill: string, body: string): string {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">` +
    `<g fill="${fill}" stroke="${INK}" stroke-width="22" stroke-linejoin="round">${body}</g>` +
    `</svg>\n`
  )
}

function main(): void {
  console.log()
  const wanted = new Map<string, string>()

  for (const { file, lesson } of lessons()) {
    let drawn = 0
    for (const item of lesson.items) {
      const key = `${lesson.id}/${item.id}`
      if (topicOf(lesson.id) === NUMBERS_STAY_EMOJI) continue
      if (written(lesson.id, item.id) !== null) {
        wanted.set(key, `${key}.svg`)
        drawn += 1
        continue
      }
      if (recipeFor(lesson.id, item.id) === undefined) {
        die(`lessons/${file} has item "${item.id}" with no recipe.\n` + `    Add "${topicOf(lesson.id)}/${item.id}" to SUBJECTS in ${MANIFEST.replace('src/blocks/pictures.ts', 'scripts/pictures.ts')}.`)
      }
      wanted.set(key, `${key}.jpg`)
      drawn += 1
    }
    const note = topicOf(lesson.id) === NUMBERS_STAY_EMOJI ? 'keycap emoji, by decision' : `${drawn} pictures`
    console.log(`  ${file.padEnd(20)} ${String(lesson.items.length).padStart(4)} items   ${note}`)
  }
  console.log()

  // The written pictures first: they cost nothing and a failed drawing run should not
  // leave the cheap half of the set unwritten.
  let scribed = 0
  for (const [key, file] of wanted) {
    if (!file.endsWith('.svg')) continue
    const parts = key.split('/')
    const svg = written(parts[0] ?? '', parts[1] ?? '')
    if (svg === null) continue
    mkdirSync(join(PICS, parts[0] ?? ''), { recursive: true })
    writeFileSync(join(PICS, file), svg)
    scribed += 1
  }
  console.log(`  ${scribed} pictures written rather than drawn\n`)

  const missing = [...wanted]
    .filter(([, file]) => file.endsWith('.jpg'))
    .filter(([, file]) => !existsSync(join(PICS, file)))
    // The anchor has to exist before anything can be drawn against it.
    .sort(([a], [b]) => (a === ANCHOR ? -1 : b === ANCHOR ? 1 : 0))

  if (missing.length === 0) {
    console.log(`  Every item already has a picture. Nothing to draw.`)
  } else {
    console.log(`  Drawing ${missing.length} picture(s) — about a minute each…\n`)
    let done = 0
    for (const [key, file] of missing) {
      const parts = key.split('/')
      const recipe = recipeFor(parts[0] ?? '', parts[1] ?? '')
      if (recipe === undefined) continue
      draw(key, recipe, join(PICS, file))
      done += 1
      const kb = (statSync(join(PICS, file)).size / 1024).toFixed(0)
      console.log(`  ${String(done).padStart(4)}/${missing.length}  ${key.padEnd(24)} ${kb.padStart(4)} KB`)
    }
  }

  writeManifest(wanted)

  const bytes = [...wanted.values()].reduce((n, f) => n + statSync(join(PICS, f)).size, 0)
  console.log(`\n  ${MANIFEST} → ${wanted.size} entries`)
  console.log(`  ${PICS} → ${(bytes / 1024).toFixed(0)} KB\n`)
}

/**
 * `<lesson>/<item>` → the file that draws it. Bundled rather than fetched, for the same
 * reason the clip manifest is: knowing whether a picture exists must not itself cost a
 * network call, and a lesson with no pictures must fall back to emoji without one either.
 */
function writeManifest(wanted: Map<string, string>): void {
  const entries = [...wanted]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([key, file]) => `  ${JSON.stringify(key)}: '${file}',`)
    .join('\n')

  writeFileSync(
    MANIFEST,
    `/**
 * Generated by \`npm run pictures\` — do not edit.
 *
 * Maps \`<lesson>/<item>\` to the picture that shows it. An item missing from here is
 * drawn as its emoji instead, which is what lets a lesson be illustrated one at a time
 * (design D94).
 */
export const PICTURE_DIR = '/pics'

export const pictures: Readonly<Record<string, string>> = {
${entries}
}
`,
  )
}

main()

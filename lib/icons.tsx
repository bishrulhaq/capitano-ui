"use client";
import type { CSSProperties } from "react";
import { motionProps, cleanStyle, type CommonProps } from "./motion.js";
// Each byte is one horizontal scanline, high bit first.
export const iconSets = {
  Essentials: {
    heart: "66ffffff7e3c1800",
    star: "1818ff7e3c7e6642",
    spark: "081018ff18100800",
    diamond: "183c66c3663c1800",
    home: "183c66c3425a5a7e",
    search: "3c4242423c0c0603",
    bookmark: "7e424242425a6642",
    bell: "183c424242ff0018",
    user: "3c42423c007ec381",
    settings: "185aff6666ff5a18",
    menu: "00ff00ff00ff0000",
    grid: "e7e7e70000e7e7e7",
    plus: "0018187e7e181800",
    minus: "0000007e7e000000",
    check: "00010386cc783000",
    close: "81c3663c3c66c381",
    more: "000000dbdb000000",
    "vertical-menu": "1818001818001818",
    filter: "ff7e3c1818181000",
    sliders: "20f820081f0840fc",
    list: "00bf008f00bf0000",
    eye: "003c429999423c00",
    hidden: "803c62998d463d00",
    info: "3c4299819999423c",
  },
  Navigation: {
    left: "00183060ff603018",
    right: "00180c06ff060c18",
    up: "183c7edb18181818",
    down: "18181818db7e3c18",
    "up-right": "007f03070d193161",
    "down-left": "00868c98b0e0c0fe",
    expand: "e781a50000a581e7",
    shrink: "8142e70000e74281",
    refresh: "3e43c70f00c27c00",
    compass: "3c42858dB1A1423c",
    pin: "3c425a5a423c1818",
    flag: "80f98f89f8808080",
    map: "62958d9595a9518e",
    cursor: "80c0e0f0f8d82c04",
    link: "0e1119324c988870",
    target: "3c4299a5a599423c",
    "up-left": "00fec0e0b0988c86",
    "down-right": "006131190d07037f",
    "chevron-left": "061c3870381c0600",
    "chevron-right": "60381c0e1c386000",
    "chevron-up": "00183c66c3810000",
    "chevron-down": "000081c3663c1800",
    undo: "20307e2101013e00",
    redo: "040c7e8480807c00",
  },
  Media: {
    play: "4060707878706040",
    pause: "6666666666666666",
    stop: "007e7e7e7e7e7e00",
    record: "3c7effffffff7e3c",
    next: "81c1e1f1f1e1c181",
    previous: "8183878f8f878381",
    music: "1f11111171f70706",
    speaker: "081828c8c8281808",
    volume: "102254d5d5542210",
    headphones: "3c428181c3c3c300",
    camera: "18ff81bda5bd81ff",
    video: "00f0868e8e86f000",
    image: "ff81a1818995a3ff",
    film: "ffa5bd8181bda5ff",
    wave: "001014567eff5420",
    mic: "183c3c3c815a1818",
    rewind: "001b366c6c361b00",
    "fast-forward": "00d86c36366cd800",
    eject: "00183c66ff00ff00",
    mute: "081828cac52a1808",
    shuffle: "0083442814284583",
    repeat: "047e854181a17e20",
    equalizer: "0010105455d5d5ff",
    vinyl: "3c42b199998d423c",
  },
  Technology: {
    terminal: "ff8189918985c1ff",
    code: "0024428181422400",
    chip: "247e999999997e24",
    robot: "18187e81a581bd7e",
    cloud: "00384462c1817e00",
    wifi: "007e819942241800",
    laptop: "7e424242427eff00",
    monitor: "ff818181ff18183c",
    phone: "3c42424242425a3c",
    battery: "007e42c3c3427e00",
    power: "185a99818181423c",
    database: "7e817e81817e817e",
    server: "ff8581ff008185ff",
    bug: "245aa55a5aa55a24",
    branch: "4266427c10183810",
    key: "7088887008040301",
    lock: "3c4242ff818999ff",
    shield: "187ec38181423c18",
    mouse: "3c5a5a7e4242423c",
    keyboard: "00ff81d581abbdff",
    bluetooth: "1018145238549210",
    unlock: "3c4240ff819999ff",
    signal: "0101050515155555",
    braces: "3612122424121236",
  },
  Workspace: {
    folder: "00e09fff818181ff",
    file: "784c4e424242427e",
    copy: "f890beaaee22223e",
    save: "ff9191ff81bdbdff",
    trash: "18ff42666666423c",
    calendar: "24ff81ff81a981ff",
    clock: "3c4291918d81423c",
    mail: "00ff81c3a59981ff",
    chat: "ff8181bd8181f080",
    send: "01071f7f1e1c1810",
    edit: "0306091224489000",
    clip: "1c224a52524a2438",
    print: "3c3cff8199ff243c",
    book: "006699999999ff18",
    upload: "183c5a99188181ff",
    download: "1818995a3c1881ff",
    inbox: "003c424281e799ff",
    archive: "ff81ff427e42427e",
    clipboard: "183c7e42425a427e",
    notebook: "7e42c262c262427e",
    "folder-open": "60fe80ff828488f0",
    "file-text": "784c4e425a425a7e",
    briefcase: "3c24ff81ff9981ff",
    pinboard: "3c2424427e181810",
  },
  Nature: {
    sun: "91423c66663c4291",
    moon: "1c3060c0c3623c00",
    rain: "386cc6817e002448",
    snow: "995a3cffff3c5a99",
    bolt: "0c18307e0c183000",
    flame: "081a3b7fdb993c18",
    leaf: "071f3165c98a7480",
    tree: "183c7e183c7eff18",
    mountain: "00102a458ba5c1ff",
    flower: "183cdb66db3c1800",
    drop: "18183c664281813c",
    planet: "38468d9b71a15e00",
    sprout: "0000c38b76181818",
    butterfly: "81c3e77e7ee7c381",
    fish: "001c62c1c5621c00",
    cat: "81c3bd81a581993c",
    rainbow: "003c4299a5a58100",
    wind: "0006087e00fc020c",
    cactus: "183cbdff7e18183c",
    palm: "00fe5a991818183c",
    mushroom: "3c4299a5ff24243c",
    pine: "183c7e3c7eff1818",
    tulip: "82c6aa923c181a1c",
    feather: "071d351d39244080",
  },
  Commerce: {
    cart: "80ff41423c006600",
    bag: "182424ff818181ff",
    gift: "24663cff991818ff",
    card: "00ff81ff81819dff",
    wallet: "3efe828e8a8e82fe",
    coin: "3c4299a1a199423c",
    dollar: "183e583c1a7c1800",
    tag: "f088a48241221408",
    chart: "000103274d9181ff",
    bars: "03031b1bdbdbdbff",
    store: "7e81ff5a4242427e",
    box: "183c66db995a3c18",
    ticket: "ff899942429989ff",
    receipt: "7e425a425a425a66",
    percent: "61a2460810624586",
    trophy: "7effa55a3c18183c",
    basket: "00244281ff5a5a3c",
    barcode: "a5b5b5b5b5b500a5",
    bank: "183c7eff5a5a5aff",
    euro: "1e20407c407c201e",
    pound: "1c222020782060fe",
    yen: "824428107c107c10",
    "trending-up": "000f030529508000",
    "trending-down": "0080502905030f00",
  },
  Objects: {
    car: "003c42ff81ff4200",
    plane: "101038fe38102800",
    rocket: "03070f1b3f7c5020",
    anchor: "182418ff18995a3c",
    umbrella: "183c7eff18185830",
    globe: "3c5a99ff995a3c00",
    coffee: "5020fc8585fa50fc",
    pizza: "7eff814a24241818",
    cake: "242400ff99ff81ff",
    crown: "0099bdff7e427e00",
    lightbulb: "3c428181423c003c",
    gamepad: "003c42a5d3a58100",
    dice: "ff81a18991a181ff",
    glasses: "0000ff9999660000",
    ring: "183c187e8181423c",
    hourglass: "ff42663c3c6642ff",
    watch: "3c3c42524a423c3c",
    flashlight: "7e423c242424243c",
    magnet: "66aaaaaa81423c00",
    scissors: "8142241842a5a542",
    hammer: "380c063c68c08000",
    wrench: "05070e1c3870e040",
    bottle: "1818183c42427e7e",
    pencil: "030709112244c080",
  },
  Design: {
    palette: "3c4291a1859e5030",
    brush: "0103060c183874f0",
    "pen-tool": "80e0f8ac944a3c04",
    crop: "2020fe22223f0202",
    layers: "183c66c33c81423c",
    circle: "3c4281818181423c",
    square: "ff818181818181ff",
    triangle: "18182424424281ff",
    hexagon: "183c428181423c18",
    contrast: "3c4e8f8f8f8f4e3c",
    opacity: "18182424464e7e3c",
    ruler: "03060d1a3468d060",
    swatches: "f88c8a89898989ff",
    frame: "42ff42424242ff42",
    "align-left": "00ff00f000fc00ff",
    "align-center": "00ff003c007e00ff",
  },
  Social: {
    smile: "3c42a581a599423c",
    sad: "3c42a58199a5423c",
    wink: "3c42a181a599423c",
    surprise: "3c42a5819999423c",
    neutral: "3c42a581bd81423c",
    users: "66a5a5660099ff81",
    "user-add": "3048483002f78202",
    "user-minus": "3048483000f78000",
    share: "06090e7090700e09",
    "heart-outline": "66ff998142241800",
    speech: "7e8181a5817e2010",
    messages: "f89097f5253d0301",
    mention: "3c429da5ad9e403c",
    hashtag: "2424ff2424ff2424",
    like: "1010207fc1c1c27c",
    dislike: "7cc2c1c17f201010",
  },
  Travel: {
    train: "7e42427e5a7e2442",
    bus: "7e4242ff817e6600",
    taxi: "183c42ff995a6600",
    truck: "00f0909cfaff4400",
    boat: "10181416107f3e00",
    sailboat: "1018387810ff7e3c",
    tent: "00183c2466c3ff00",
    suitcase: "18247e5a5a5a7e24",
    passport: "7e425a665a427e00",
    hotel: "8040b0bf8181ff81",
    bridge: "42427e5a66ff4242",
    lighthouse: "183c243c242442ff",
    tower: "1818183c242466c3",
    castle: "dbff42425a5a5aff",
    city: "0e0a6e4a6e5a4aff",
    road: "182424425a428199",
  },
  Food: {
    apple: "0c1866ffbf7e7e24",
    cherry: "081428486c92f06c",
    pear: "081018183c7e7e3c",
    lemon: "023c428181423c40",
    carrot: "050b1e3468d06080",
    grapes: "08107edb7e3c1800",
    egg: "182442428181423c",
    bread: "007e81814242427e",
    burger: "3c42a5ff00ff817e",
    fries: "2455d5ff8142427e",
    donut: "3c7ee7c3c3e77e3c",
    "ice-cream": "1824427e3c241818",
    cupcake: "183c66ff817e5a3c",
    wine: "4242423c1818183c",
    tea: "4850007c47473cfe",
    bowl: "00241200ff81423c",
  },
  Health: {
    "medical-cross": "181818ffff181818",
    pulse: "0008101477d20000",
    pill: "0e11112552448870",
    bandage: "0c12254a94482000",
    thermometer: "182424243c5a5a3c",
    hospital: "7e5a425a427e66ff",
    ambulance: "00f0b0fcba82ff42",
    heartbeat: "668199a542241800",
    lungs: "18183c5a9999e700",
    tooth: "669981815a5a4224",
    dna: "8142241818244281",
    flask: "3c181824427e81ff",
    syringe: "02050a142850a040",
    mask: "00817e42427e8100",
    "first-aid": "18247e8118ff18ff",
    dumbbell: "004266ffff664200",
  },
  Weather: {
    sunrise: "1899423c42ff00ff",
    sunset: "185a3c187e8100ff",
    "partly-cloudy": "125c2a72c1817e00",
    storm: "386cc6817e083c10",
    drizzle: "386cc6817e004200",
    fog: "003844827e00ff00",
    hail: "386cc6817e009924",
    tornado: "ff007e003c001808",
    waves: "0066990066990066",
    eclipse: "3c42bdbdbdbd423c",
    "full-moon": "3c7efbefdfff7e3c",
    crescent: "1c38707070381c00",
    comet: "0103071e7cfcfc78",
    constellation: "40049861120c60c0",
    aurora: "80408854aa512204",
    snowman: "182424183c5a423c",
  },
  Gaming: {
    alien: "42247edbff995a81",
    ghost: "3c4281a58181db81",
    joystick: "181818187e81bdff",
    sword: "03070e1c38d83048",
    axe: "1c3e7e1428408000",
    "castle-tower": "dbff7e42425a5a7e",
    "chess-pawn": "18242418183c427e",
    "chess-king": "183c187e423c247e",
    "chess-bishop": "183c5a663c183c7e",
    spade: "183c7effff66183c",
    club: "183c187eff7e183c",
    gem: "7e99a5ff42241800",
    potion: "3c18183c427e7e3c",
    controller: "18187e81db81a542",
    puzzle: "183c18e7a5e7243c",
    medal: "422424183c5a5a3c",
  },
  Science: {
    atom: "4299a55a5aa59942",
    beaker: "7e24242c243c427e",
    "test-tube": "3c24242c243c3c18",
    microscope: "1c2424184424387e",
    telescope: "011f7cf818244200",
    satellite: "06095a3c3c5a9060",
    orbit: "0366ab9995d660c0",
    galaxy: "3c4281999d81423c",
    infinity: "006699a5a5996600",
    pi: "00ff242424244600",
    sigma: "7e4020101020407e",
    lambda: "6030101828244482",
    omega: "3c42818181422466",
    function: "0e10107c101020c0",
    network: "3c2418ff42669966",
    molecule: "6090611e49890600",
  },
} as const;
export type IconName = {
  [K in keyof typeof iconSets]: keyof (typeof iconSets)[K];
}[keyof typeof iconSets];
export type IconMode = "plain" | "shaded" | "3d";
const masks = Object.assign({}, ...Object.values(iconSets)) as Record<
  IconName,
  string
>;
export function asciiText(name: IconName, mode: IconMode = "plain") {
  // The name can come from data, and nothing is better than a broken page.
  if (!Object.prototype.hasOwnProperty.call(masks, name)) return "";
  const mask = masks[name];
  const rows = Array.from({ length: 8 }, (_, i) =>
    parseInt(mask.slice(i * 2, i * 2 + 2), 16),
  );
  return rows
    .map((row, y) =>
      Array.from({ length: 8 }, (_, x) => {
        const bit = 128 >> x;
        if (!(row & bit)) return "  ";
        if (mode === "plain") return "##";
        return !(rows[y - 1] & bit)
          ? "@@"
          : !(row & (bit * 2))
            ? "%#"
            : !(rows[y + 1] & bit)
              ? "++"
              : "**";
      }).join(""),
    )
    .join("\n");
}
export type IconMotion =
  "none" | "spin" | "float" | "pulse" | "bounce" | "shake" | "swing" | "flip";
export function AsciiIcon({
  name,
  mode = "plain",
  size = 64,
  color = "currentColor",
  label,
  animate = "none",
  trigger = "always",
  depth = 4,
  tiltX = 22,
  tiltY = -26,
  ...common
}: CommonProps & {
  animate?: IconMotion;
  trigger?: "always" | "hover";
  depth?: number;
  tiltX?: number;
  tiltY?: number;
  name: IconName;
  mode?: IconMode;
  size?: number;
  color?: string;
  label?: string;
}) {
  const text = asciiText(name, mode);
  return (
    <span
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={!label}
      {...motionProps("cu-glyph", common, {
        width: size,
        height: size,
        fontSize: size / 10,
        color,
        "--cu-tilt-x": tiltX + "deg",
        "--cu-tilt-y": tiltY + "deg",
      } as CSSProperties)}
      data-mode={mode}
      data-animate={animate === "none" ? undefined : animate}
      data-trigger={trigger}
    >
      <span>
        {mode === "3d" &&
          Array.from({ length: depth }, (_, n) => depth - n).map((i) => (
            <i
              key={i}
              style={cleanStyle({
                transform: "translateZ(" + -i * 0.27 + "em)",
                opacity: 0.14 + 0.3 * ((depth - i) / depth),
              })}
            >
              {text}
            </i>
          ))}
        <b>{text}</b>
      </span>
    </span>
  );
}

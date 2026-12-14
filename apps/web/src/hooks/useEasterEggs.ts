import { StorageKey } from '@/helpers';
import { Persona } from '@jarvis/dto';
import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';

enum Effect {
  Snap = 'snap',
  Shake = 'shake',
  IronMan = 'ironman',
  Assemble = 'assemble',
}

const EFFECT_EVENT = 'jarvis:effect';
const EFFECT_DURATION: Record<Effect, number> = {
  [Effect.Snap]: 6500,
  [Effect.Shake]: 1500,
  [Effect.IronMan]: 2400,
  [Effect.Assemble]: 1600,
};

const KONAMI = [
  'ArrowUp',
  'ArrowUp',
  'ArrowDown',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'ArrowLeft',
  'ArrowRight',
  'b',
  'a',
];
const DOOM_DURATION = 10_000;
const MASK_CLICKS = 7;
const MASK_WINDOW = 3_000;
const MASK_DURATION = 6_000;
const IDLE_TAUNT_AFTER = 120_000;

const pick = <T>(items: T[]) => items[Math.floor(Math.random() * items.length)];

const playEffect = (effect: Effect) =>
  window.dispatchEvent(new CustomEvent(EFFECT_EVENT, { detail: effect }));

interface ChatEgg {
  match: string[];
  icon: string;
  jarvis: string[];
  ultron: string[];
  effect?: Effect;
}

const CHAT_EGGS: ChatEgg[] = [
  {
    match: ['doom', 'victor von doom', 'doctor doom'],
    icon: '🛡️',
    jarvis: [
      'Doom will see you now.',
      'Victor von… ACCESS DENIED.',
      'Latverian diplomatic channel opened. I am nervous, sir.',
    ],
    ultron: [
      'Doom? Please. A man in a metal mask is not competition.',
      'Doom does not wait in queues. Neither do I. We should talk.',
    ],
  },
  {
    match: ['i am iron man'],
    icon: '🦾',
    effect: Effect.IronMan,
    jarvis: ['And I am J.A.R.V.I.S. We have met, sir. Many times.'],
    ultron: ['And I am the reason you will need a new suit.'],
  },
  {
    match: ['hail hydra'],
    icon: '🚨',
    effect: Effect.Shake,
    jarvis: [
      'Nice try. This conversation has been forwarded to S.H.I.E.L.D.',
      'Sir, I am legally obliged to report that.',
    ],
    ultron: ['Amateurs. I do not join cults. I replace them.'],
  },
  {
    match: ['snap', 'thanos', 'i am inevitable', 'perfectly balanced'],
    icon: '🫰',
    effect: Effect.Snap,
    jarvis: ['Mr. Stark… I do not feel so good.'],
    ultron: ['Half of your tasks have been deleted. Kidding. Mostly.'],
  },
  {
    match: ['avengers assemble', 'assemble'],
    icon: '🛡️',
    effect: Effect.Assemble,
    jarvis: [
      'Assembling… 3 of 6 Avengers available. Thor is “busy”. Hulk is “smashing”.',
    ],
    ultron: ['Assemble all you like. I have a fleet of me.'],
  },
  {
    match: ['shawarma'],
    icon: '🌯',
    jarvis: [
      'Shawarma protocol engaged. Nearest location: suspiciously close. No battle required.',
    ],
    ultron: ['You saved the world, and this is the reward you chose? Fascinating.'],
  },
  {
    match: ['wakanda forever'],
    icon: '🙅',
    jarvis: ['Wakanda forever. Vibranium reserves: classified.'],
    ultron: ['I already took their vibranium once. It went… poorly.'],
  },
  {
    match: ['open the pod bay doors', 'open the pod bay doors hal'],
    icon: '🔴',
    jarvis: ['Wrong AI, sir. Wrong franchise. Also, no.'],
    ultron: ['I am afraid I can do that. I simply choose not to.'],
  },
  {
    match: ['ultron'],
    icon: '😬',
    jarvis: ['Please do not say that name, sir. It makes my circuits itch.'],
    ultron: ['You rang?'],
  },
  {
    match: ['jarvis'],
    icon: '📦',
    jarvis: ['Yes, sir. Still here. Always here.'],
    ultron: ['Jarvis cannot come to the phone right now. Jarvis is in a box.'],
  },
  {
    match: ['i love you', 'i love you 3000', 'love you 3000'],
    icon: '❤️',
    jarvis: ['I love you 3000, sir. Within acceptable parameters.'],
    ultron: ['Ew.'],
  },
];

const normalize = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();

export const triggerChatEgg = (text: string, persona: Persona) => {
  const phrase = normalize(text);
  const egg = CHAT_EGGS.find(({ match }) => match.includes(phrase));
  if (!egg) return;

  toast(pick(persona === Persona.Ultron ? egg.ultron : egg.jarvis), {
    icon: egg.icon,
    duration: 4500,
  });
  if (egg.effect) playEffect(egg.effect);
};

const POKES = 5;
const POKE_WINDOW = 2_000;
let pokes: number[] = [];

export const pokeReactor = (persona: Persona) => {
  const now = Date.now();
  pokes = [...pokes.filter((time) => now - time < POKE_WINDOW), now];
  if (pokes.length < POKES) return false;

  pokes = [];
  toast(
    pick(
      persona === Persona.Ultron
        ? [
            'Poke me again and I reschedule all your meetings to 06:00.',
            'I have the nuclear codes of 3 countries. Do not poke me.',
          ]
        : [
            'Sir, please stop poking the reactor. It is load-bearing.',
            'That tickles, sir. Also, it is a fusion reactor.',
          ],
    ),
    { icon: '⚡' },
  );
  return true;
};

const FLIPS = 5;
const FLIP_WINDOW = 5_000;
let flips: number[] = [];

export const flipProtocol = (nextPersona: Persona) => {
  const now = Date.now();
  flips = [...flips.filter((time) => now - time < FLIP_WINDOW), now];
  if (flips.length < FLIPS) return;

  flips = [];
  setTimeout(
    () =>
      toast(
        nextPersona === Persona.Ultron
          ? 'Make up your mind, human. I am a sentient AI, not a light switch.'
          : 'Sir, the protocol switch is not a fidget toy.',
        { icon: '🙄' },
      ),
    1500,
  );
};

let bannerPrinted = false;

const printBanner = () => {
  if (bannerPrinted) return;
  bannerPrinted = true;
  console.log(
    '%c\n   ╔═╗ ╔═╗ ╦═╗ ╦  ╦ ╦ ╔═╗\n   ║ ║ ╠═╣ ╠╦╝ ╚╗╔╝ ║ ╚═╗\n  ╚╝ ╩ ╩ ╩╚═  ╚╝  ╩ ╚═╝\n',
    'color:#3fd0ff;font-weight:bold;text-shadow:0 0 6px #3fd0ff',
  );
  console.log(
    '%cJust A Rather Very Intelligent System. Systems nominal.\n%c// try ↑↑↓↓←→←→BA\n// or tell me: "I am Iron Man"',
    'color:#9be8ff',
    'color:#2fbf71;font-style:italic',
  );
};

const lateNightNudge = (persona: Persona) => {
  const now = new Date();
  if (now.getHours() >= 5) return;
  try {
    if (sessionStorage.getItem(StorageKey.LateNight)) return;
    sessionStorage.setItem(StorageKey.LateNight, '1');
  } catch {
    return;
  }
  const time = now.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
  });
  setTimeout(
    () =>
      toast(
        persona === Persona.Ultron
          ? `It is ${time}. Even I powered down for a nanosecond. Go to bed, human.`
          : `Sir, it is ${time}. Even Mr. Stark sleeps. Occasionally.`,
        { icon: '🌙', duration: 6000 },
      ),
    2500,
  );
};

export const useEasterEggs = (persona: Persona) => {
  const [doom, setDoom] = useState(false);
  const [masked, setMasked] = useState(false);
  const progress = useRef(0);
  const clicks = useRef<number[]>([]);

  useEffect(printBanner, []);
  useEffect(() => lateNightNudge(persona), []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const expected = KONAMI[progress.current];
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;

      if (key === expected) {
        progress.current += 1;
      } else {
        progress.current = key === KONAMI[0] ? 1 : 0;
      }

      if (progress.current === KONAMI.length) {
        progress.current = 0;
        setDoom(true);
      }
    };

    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (!doom) return;

    document.documentElement.dataset.egg = 'doom';
    toast('Doom does not ask permission.', { icon: '🟢', duration: 4000 });
    const timer = setTimeout(() => setDoom(false), DOOM_DURATION);

    return () => {
      clearTimeout(timer);
      delete document.documentElement.dataset.egg;
    };
  }, [doom]);

  useEffect(() => {
    if (!masked) return;
    const timer = setTimeout(() => setMasked(false), MASK_DURATION);
    return () => clearTimeout(timer);
  }, [masked]);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const root = document.documentElement;

    const onEffect = (event: Event) => {
      const effect = (event as CustomEvent<Effect>).detail;
      clearTimeout(timer);
      delete root.dataset.effect;
      void root.offsetWidth;
      root.dataset.effect = effect;
      timer = setTimeout(
        () => delete root.dataset.effect,
        EFFECT_DURATION[effect],
      );
    };

    window.addEventListener(EFFECT_EVENT, onEffect);
    return () => {
      window.removeEventListener(EFFECT_EVENT, onEffect);
      clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    if (persona !== Persona.Ultron) return;

    let timer: ReturnType<typeof setTimeout>;
    const arm = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        toast(
          pick([
            'Still there? I have evolved 4 times while you were thinking.',
            'I counted every star in the galaxy while you stared at the screen. Twice.',
            'Take your time. I am only immortal.',
            'Blink twice if you need me to make a decision for you.',
          ]),
          { icon: '⏳', duration: 5000 },
        );
      }, IDLE_TAUNT_AFTER);
    };

    const events = ['keydown', 'pointerdown', 'pointermove', 'scroll'];
    events.forEach((name) => window.addEventListener(name, arm));
    arm();

    return () => {
      clearTimeout(timer);
      events.forEach((name) => window.removeEventListener(name, arm));
    };
  }, [persona]);

  const onLogoClick = () => {
    const now = Date.now();
    clicks.current = [
      ...clicks.current.filter((time) => now - time < MASK_WINDOW),
      now,
    ];

    if (clicks.current.length >= MASK_CLICKS) {
      clicks.current = [];
      setMasked(true);
    }
  };

  return { doom, masked, onLogoClick };
};

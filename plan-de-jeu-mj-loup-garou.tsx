import React, { useEffect, useMemo, useState } from "react";
import { v4 as uuidv4 } from "uuid";

type Player = {
  id: string;
  name: string;
  role: string;
  alive: boolean;
  deathNote: string;
};

type PendingDeath = { id: string; cause: string };

type Game = {
  players: Player[];
  lovers: string[];
  potionVie: boolean;
  potionMort: boolean;
  potionVieCible: string;
  potionMortCible: string;
  villageName: string;
  enfantModel: string;
  salvateurCible: string;
  salvateurPrev: string;
  corbeauCible: string;
  charmes: string[];
  pendingDeaths: PendingDeath[];
  sauveNuit: string;
  victimeLoupsNuit: string;
  potionVieNuit: number;
  potionMortNuit: number;
  mayor: string;
  mayorSkipped: boolean;
  votes: Record<string, number>;
  night: number;
  stepIndex: number;
  notes: string;
};

const ROLE_DEFS: Record<
  string,
  {
    label: string;
    emoji: string;
    camp: "loups" | "village" | "solitaire";
    desc: string;
  }
> = {
  // Camp des Loups-Garous
  loup: {
    label: "Loup-Garou",
    emoji: "🐺",
    camp: "loups",
    desc: "Se réveille chaque nuit et dévore un villageois. Gagne s'il élimine tout le village.",
  },
  gml: {
    label: "Grand Méchant Loup",
    emoji: "🐗",
    camp: "loups",
    desc: "Loup qui peut dévorer une seconde victime par nuit, tant qu'aucun Loup n'est mort.",
  },
  loupblanc: {
    label: "Loup Blanc",
    emoji: "❄️",
    camp: "loups",
    desc: "Une nuit sur deux, il égorge un Loup-Garou. Il joue seul et gagne seul.",
  },
  // Camp du Village
  villageois: {
    label: "Simple Villageois",
    emoji: "🧑‍🌾",
    camp: "village",
    desc: "Aucun pouvoir : il débat le jour et vote avec le village.",
  },
  voyante: {
    label: "Voyante",
    emoji: "🔮",
    camp: "village",
    desc: "Chaque nuit, elle découvre le camp (Loup ou Village) d'un joueur de son choix.",
  },
  sorciere: {
    label: "Sorcière",
    emoji: "🧪",
    camp: "village",
    desc: "Une potion de vie (sauve la victime des Loups) et une potion de mort, une seule fois chacune.",
  },
  chasseur: {
    label: "Chasseur",
    emoji: "🔫",
    camp: "village",
    desc: "À sa mort (nuit ou vote), il élimine le joueur de son choix d'une dernière balle.",
  },
  cupidon: {
    label: "Cupidon",
    emoji: "💘",
    camp: "village",
    desc: "La première nuit, il désigne les deux Amoureux : si l'un meurt, l'autre se suicide.",
  },
  voleur: {
    label: "Voleur",
    emoji: "🃏",
    camp: "village",
    desc: "La première nuit, il peut échanger son rôle contre l'une des cartes non distribuées.",
  },
  enfant: {
    label: "Enfant Sauvage",
    emoji: "👶",
    camp: "village",
    desc: "La première nuit, il choisit un modèle. Si ce modèle meurt, il devient Loup-Garou.",
  },
  salvateur: {
    label: "Salvateur",
    emoji: "🛡️",
    camp: "village",
    desc: "Chaque nuit, il protège un joueur des Loups (jamais la même personne deux nuits de suite).",
  },
  ancien: {
    label: "Ancien du Village",
    emoji: "👴",
    camp: "village",
    desc: "Résiste à la première attaque des Loups. Si le village l'élimine, tous les pouvoirs sont perdus.",
  },
  idiot: {
    label: "Idiot du Village",
    emoji: "🤡",
    camp: "village",
    desc: "S'il est éliminé par le vote, il survit... mais ne peut plus voter.",
  },
  renard: {
    label: "Renard",
    emoji: "🦊",
    camp: "village",
    desc: "Chaque nuit, il teste 3 joueurs : si aucun Loup ne s'y cache, il perd son pouvoir.",
  },
  montreur: {
    label: "Montreur d'Ours",
    emoji: "🐻",
    camp: "village",
    desc: "Au matin, son ours grogne si un Loup-Garou se cache parmi ses deux voisins vivants.",
  },
  chevalier: {
    label: "Chevalier à l'Épée Rouillée",
    emoji: "⚔️",
    camp: "village",
    desc: "Le premier Loup qui le dévore meurt à son tour la nuit suivante.",
  },
  bouc: {
    label: "Bouc Émissaire",
    emoji: "🐐",
    camp: "village",
    desc: "En cas d'égalité au vote, c'est lui qui est éliminé à la place.",
  },
  corbeau: {
    label: "Corbeau",
    emoji: "🐦‍⬛",
    camp: "village",
    desc: "Chaque nuit, il désigne un joueur dont le vote comptera double le lendemain.",
  },
  // Solitaires
  flute: {
    label: "Joueur de Flûte",
    emoji: "🎶",
    camp: "solitaire",
    desc: "Envoûte jusqu'à 2 joueurs par nuit. Gagne seul si tous les survivants sont envoûtés.",
  },
  ange: {
    label: "Ange",
    emoji: "😇",
    camp: "solitaire",
    desc: "Gagne s'il est éliminé par le vote du premier jour (sinon il devient Simple Villageois).",
  },
  sectaire: {
    label: "Abominable Sectaire",
    emoji: "🕶️",
    camp: "solitaire",
    desc: "La première nuit, il parie secrètement sur un camp : il gagne si ce camp gagne.",
  },
  comedien: {
    label: "Comédien",
    emoji: "🎭",
    camp: "solitaire",
    desc: "Chaque nuit, il échange son rôle contre une carte non distribuée et la joue.",
  },
};

const ROLE_GROUPS: { label: string; keys: string[] }[] = [
  {
    label: "Camp des Loups-Garous",
    keys: ["loup", "gml", "loupblanc"],
  },
  {
    label: "Camp du Village",
    keys: [
      "villageois",
      "voyante",
      "sorciere",
      "chasseur",
      "cupidon",
      "voleur",
      "enfant",
      "salvateur",
      "ancien",
      "idiot",
      "renard",
      "montreur",
      "chevalier",
      "bouc",
      "corbeau",
    ],
  },
  {
    label: "Solitaires",
    keys: ["flute", "ange", "sectaire", "comedien"],
  },
];

const ROLE_KEYS = Object.keys(ROLE_DEFS);

const STORAGE_KEY = "plan-jeu-mj-loup-garou-v1";

function makePlayer(n: number): Player {
  return {
    id: uuidv4(),
    name: "Joueur " + n,
    role: "",
    alive: true,
    deathNote: "",
  };
}

function initialState(): Game {
  return {
    players: Array.from({ length: 8 }, (_, i) => makePlayer(i + 1)),
    lovers: [],
    potionVie: true,
    potionMort: true,
    potionVieCible: "",
    potionMortCible: "",
    villageName: "Thiercelieux",
    enfantModel: "",
    salvateurCible: "",
    salvateurPrev: "",
    corbeauCible: "",
    charmes: [],
    pendingDeaths: [],
    sauveNuit: "",
    victimeLoupsNuit: "",
    potionVieNuit: 0,
    potionMortNuit: 0,
    mayor: "",
    mayorSkipped: false,
    votes: {},
    night: 1,
    stepIndex: 0,
    notes: "",
  };
}

function loadState(): Game {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return initialState();
    const parsed = JSON.parse(raw) as Game;
    if (!parsed || !Array.isArray(parsed.players)) return initialState();
    return { ...initialState(), ...parsed };
  } catch {
    return initialState();
  }
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildComposition(n: number): string[] {
  const roles = ["loup", "loup", "voyante", "sorciere", "chasseur", "cupidon"];
  while (roles.length < n) roles.push("villageois");
  while (roles.length > n) {
    const dropOrder = ["cupidon", "chasseur", "voyante", "sorciere"];
    let removed = false;
    for (const r of dropOrder) {
      const idx = roles.indexOf(r);
      if (idx >= 0) {
        roles.splice(idx, 1);
        removed = true;
        break;
      }
    }
    if (!removed) roles.pop();
  }
  return roles;
}

type StepDef = { key: string; title: string; script: string; controls?: string };

type SeqDef = StepDef & {
  role?: string; // étape présente seulement si ce rôle est en jeu
  nights?: number[]; // nuits concernées ; absent = toutes les nuits
  parite?: "pair"; // se réveille une nuit sur deux (Loup Blanc)
};

// Ordre officiel des réveils de la nuit
const SEQUENCE: SeqDef[] = [
  {
    key: "prologue",
    nights: [1],
    title: "Prologue : bienvenue au village",
    script: "Texte d'ouverture de la partie.",
    controls: "prologue",
  },
  {
    key: "voleur",
    role: "voleur",
    nights: [1],
    title: "Le Voleur",
    script:
      "« Le Voleur se réveille. » S'il le souhaite, il échange son rôle contre l'une des deux cartes non distribuées. Sinon, il garde le sien.",
  },
  {
    key: "cupidon",
    role: "cupidon",
    nights: [1],
    title: "Cupidon",
    script:
      "« Cupidon se réveille. » Cupidon désigne du doigt deux joueurs : ils seront les Amoureux. Il peut se choisir lui-même.",
    controls: "cupidon",
  },
  {
    key: "amoureux",
    role: "cupidon",
    nights: [1],
    title: "Les Amoureux se reconnaissent",
    script:
      "« Les deux Amoureux se réveillent et se reconnaissent. » Ils se repèrent, puis se rendorment. Si l'un meurt, l'autre le suit dans la tombe.",
  },
  {
    key: "enfant",
    role: "enfant",
    nights: [1],
    title: "L'Enfant Sauvage",
    script:
      "« L'Enfant Sauvage se réveille et choisit son modèle. » Si son modèle vient à mourir, l'Enfant devient Loup-Garou.",
    controls: "enfant",
  },
  {
    key: "salvateur",
    role: "salvateur",
    title: "Le Salvateur",
    script:
      "« Le Salvateur se réveille » et désigne le joueur qu'il protège cette nuit : les Loups ne pourront pas le dévorer. Il ne peut pas protéger deux fois de suite la même personne.",
    controls: "salvateur",
  },
  {
    key: "voyante",
    role: "voyante",
    title: "La Voyante",
    script:
      "« La Voyante se réveille. » Elle désigne un joueur : pouce en haut = Village, pouce en bas = Loup-Garou.",
  },
  {
    key: "loups",
    title: "Les Loups-Garous",
    script:
      "« Les Loups-Garous se réveillent et se reconnaissent. » Première nuit : ils se repèrent seulement et ne dévorent personne. Ensuite, ils désignent ensemble leur victime : note-la ci-dessous.",
    controls: "loups",
  },
  {
    key: "gml",
    role: "gml",
    title: "Le Grand Méchant Loup",
    script:
      "« Le Grand Méchant Loup se réveille. » Il agit après les Loups : tant qu'aucun Loup-Garou n'est mort, il peut dévorer une seconde victime. Note-la ci-dessous.",
    controls: "gml",
  },
  {
    key: "loupblanc",
    role: "loupblanc",
    parite: "pair",
    title: "Le Loup Blanc",
    script:
      "« Le Loup Blanc se réveille » et peut égorger un Loup-Garou. Il agit une nuit sur deux et joue seul pour sa victoire. Note sa victime ci-dessous.",
    controls: "loupblanc",
  },
  {
    key: "sorciere",
    role: "sorciere",
    title: "La Sorcière",
    script:
      "« La Sorcière se réveille. » Montre-lui la victime des Loups : elle peut la sauver, empoisonner un autre joueur, ou ne rien faire. Première nuit : rien à voir, mais on l'appelle quand même.",
    controls: "sorciere",
  },
  {
    key: "renard",
    role: "renard",
    title: "Le Renard",
    script:
      "« Le Renard se réveille. » Il choisit 3 joueurs : s'il n'y a aucun Loup-Garou parmi eux, il perd définitivement son pouvoir ; sinon, il sait qu'un Loup s'y cache.",
  },
  {
    key: "corbeau",
    role: "corbeau",
    title: "Le Corbeau",
    script:
      "« Le Corbeau se réveille » et désigne un joueur : au vote du jour, son nom comptera double.",
    controls: "corbeau",
  },
  {
    key: "flute",
    role: "flute",
    title: "Le Joueur de Flûte",
    script:
      "« Le Joueur de Flûte se réveille » et envoûte jusqu'à 2 joueurs chaque nuit. Il gagne seul si tous les survivants sont envoûtés.",
    controls: "flute",
  },
  {
    key: "jour",
    title: "Le jour se lève",
    script:
      "« Le jour se lève, tout le monde ouvre les yeux. » Annonce les morts de la nuit, gère les pouvoirs posthumes (Chasseur, Amoureux), puis débat et vote du village.",
    controls: "jour",
  },
];

// Badge : croix rouge griffée (victime désignée cette nuit)
function ClawMark() {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" aria-label="Visé cette nuit">
      <path d="M4 4 L20 20 M20 4 L4 20" stroke="#ef4444" strokeWidth="3" strokeLinecap="round" />
      <path
        d="M13 1.5 L18 8 M16 1 L21 7.5 M19 0.5 L24 7"
        stroke="#b91c1c"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
    </svg>
  );
}

// Badge : potion de vie (fiole verte à croix)
function LifePotion() {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" aria-label="Sauvé par la potion de vie">
      <path
        d="M10 2h4v4l4.5 8a5 5 0 0 1-4.4 7.4h-4.2A5 5 0 0 1 5.5 14L10 6z"
        fill="rgba(52,211,153,0.2)"
        stroke="#34d399"
        strokeWidth="1.5"
      />
      <path d="M8 14h8l1.5 3a3.5 3.5 0 0 1-3 5h-5a3.5 3.5 0 0 1-3-5z" fill="#34d399" opacity="0.6" />
      <path d="M10.5 17.5h3 M12 16v3" stroke="#ffffff" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

// Badge : potion de mort (fiole à tête de mort)
function DeathPotion() {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" aria-label="Empoisonné par la Sorcière">
      <path
        d="M10 2h4v4l4.5 8a5 5 0 0 1-4.4 7.4h-4.2A5 5 0 0 1 5.5 14L10 6z"
        fill="rgba(244,63,94,0.2)"
        stroke="#fb7185"
        strokeWidth="1.5"
      />
      <path d="M8 14h8l1.5 3a3.5 3.5 0 0 1-3 5h-5a3.5 3.5 0 0 1-3-5z" fill="#f43f5e" opacity="0.6" />
      <circle cx="12" cy="17.2" r="2.4" fill="#ffffff" />
      <circle cx="11.1" cy="16.8" r="0.55" fill="#0f172a" />
      <circle cx="12.9" cy="16.8" r="0.55" fill="#0f172a" />
      <path d="M11 19.2h2" stroke="#0f172a" strokeWidth="0.6" />
    </svg>
  );
}

// Construit le déroulé de la nuit à partir des rôles réellement en jeu
function buildSteps(game: Game): StepDef[] {
  const night = game.night;
  const hasRole = (role?: string) => !role || game.players.some((p) => p.role === role);
  return SEQUENCE.filter((s) => {
    if (!hasRole(s.role)) return false;
    if (s.nights && !s.nights.includes(night)) return false;
    if (s.parite === "pair" && night % 2 !== 0) return false;
    return true;
  }).map((s) => {
    if (s.key === "prologue") {
      return {
        ...s,
        script: `« Bienvenue à ${game.villageName}, paisible village peuplé de braves gens... en apparence. Car chaque nuit, des Loups-Garous rôdent et dévorent un villageois. Chaque jour, le village débat et élimine un suspect. Villageois : démasquez les Loups. Loups : dévorez le village. Tout le monde ferme les yeux, la nuit tombe. »`,
      };
    }
    if (s.key === "loups" && night > 1) {
      return {
        ...s,
        script:
          "« Les Loups-Garous se réveillent. » Ils désignent ensemble du doigt leur victime de la nuit.",
      };
    }
    if (s.key === "jour") {
      const ours = game.players.some((p) => p.role === "montreur" && p.alive);
      return {
        ...s,
        script:
          "« Le jour se lève, tout le monde ouvre les yeux. » Annonce les morts de la nuit, gère les pouvoirs posthumes (Chasseur, Amoureux), puis débat et vote." +
          (ours
            ? " Montreur d'Ours en jeu : l'ours grogne si un Loup-Garou se cache parmi ses deux voisins vivants."
            : ""),
      };
    }
    return s;
  });
}

export default function App() {
  const [game, setGame] = useState<Game>(loadState);
  const [confirmReset, setConfirmReset] = useState(false);
  const [hunterAlert, setHunterAlert] = useState<string | null>(null);
  const [hunterCible, setHunterCible] = useState("");
  const [enfantAlert, setEnfantAlert] = useState<string | null>(null);
  const [idiotAlert, setIdiotAlert] = useState<string | null>(null);
  const [mayorAlert, setMayorAlert] = useState<string | null>(null);
  const [mayorCible, setMayorCible] = useState("");
  const [mayorElecting, setMayorElecting] = useState(false);
  const [mayorChoiceId, setMayorChoiceId] = useState("");

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(game));
    } catch {
      /* stockage indisponible : on continue sans sauvegarde */
    }
  }, [game]);

  // Si le maire meurt, il doit désigner son successeur
  useEffect(() => {
    if (game.mayor) {
      const m = game.players.find((p) => p.id === game.mayor);
      if (m && !m.alive) setMayorAlert(m.name);
    }
  }, [game.players, game.mayor]);

  const steps = useMemo(() => buildSteps(game), [game]);
  const step = steps[Math.min(game.stepIndex, steps.length - 1)];

  const alive = game.players.filter((p) => p.alive);
  const wolvesAlive = alive.filter(
    (p) => ROLE_DEFS[p.role] && ROLE_DEFS[p.role].camp === "loups",
  );
  const rolesAssigned = game.players.every((p) => p.role);
  const witch = game.players.find((p) => p.role === "sorciere");
  const lovers = game.lovers
    .map((id) => game.players.find((p) => p.id === id))
    .filter(Boolean) as Player[];

  const victory = useMemo(() => {
    if (!rolesAssigned) return null;
    if (wolvesAlive.length === 0) return "Le Village a gagné !";
    const flutePlayer = game.players.find((p) => p.role === "flute" && p.alive);
    if (
      flutePlayer &&
      alive.every((p) => p.id === flutePlayer.id || game.charmes.includes(p.id))
    ) {
      return "Le Joueur de Flûte a gagné !";
    }
    if (alive.length === 2 && lovers.length === 2 && lovers.every((l) => l.alive)) {
      return "Les Amoureux ont gagné !";
    }
    if (alive.length <= 2) return "Les Loups-Garous ont gagné !";
    return null;
  }, [alive, lovers, wolvesAlive, rolesAssigned, game]);

  function update(patch: Partial<Game>) {
    setGame((g) => ({ ...g, ...patch }));
  }

  function updatePlayer(id: string, patch: Partial<Player>) {
    update({ players: game.players.map((p) => (p.id === id ? { ...p, ...patch } : p)) });
  }

  // Cause d'une mort -> texte pour le bilan
  const causeLabel = (cause: string): string => {
    switch (cause) {
      case "loups":
        return "dévoré par les Loups-Garous";
      case "gml":
        return "dévoré par le Grand Méchant Loup";
      case "loupblanc":
        return "écorché par le Loup Blanc";
      case "poison":
        return "empoisonné par la Sorcière";
      case "chasseur":
        return "abattu par le Chasseur";
      case "vote":
        return "éliminé par le vote du village";
      case "bouc":
        return "sacrifié comme Bouc Émissaire (égalité)";
      default:
        return "mort";
    }
  };

  // Définit ou retire la victime d'un rôle donné pour la nuit
  function setVictime(cause: string, id: string) {
    update({
      pendingDeaths: [
        ...game.pendingDeaths.filter((d) => d.cause !== cause),
        ...(id ? [{ id, cause }] : []),
      ],
      ...(cause === "loups" ? { victimeLoupsNuit: id } : {}),
    });
  }

  // Applique une liste de morts sur les cartes (avec cascades Amoureux / Chasseur / Enfant)
  function applyDeaths(deaths: PendingDeath[]) {
    if (deaths.length === 0) return;
    let next = [...game.players];
    const deadIds = new Set<string>();
    for (const d of deaths) {
      next = next.map((x) =>
        x.id === d.id && x.alive
          ? { ...x, alive: false, deathNote: causeLabel(d.cause) }
          : x,
      );
      deadIds.add(d.id);
    }
    // Cascades : suicide des Amoureux
    let changed = true;
    while (changed) {
      changed = false;
      for (const p of next) {
        if (!p.alive || deadIds.has(p.id)) continue;
        if (game.lovers.includes(p.id)) {
          const partnerId = game.lovers.find((l) => l !== p.id);
          const partner = next.find((x) => x.id === partnerId);
          if (partner && !partner.alive) {
            next = next.map((x) =>
              x.id === p.id ? { ...x, alive: false, deathNote: "Suicide d'amour" } : x,
            );
            deadIds.add(p.id);
            changed = true;
          }
        }
      }
    }
    // Pouvoirs posthumes : Chasseur et Enfant Sauvage
    let enfantToWolf: string | null = null;
    for (const p of next) {
      if (p.alive || !deadIds.has(p.id)) continue;
      if (p.role === "chasseur") setHunterAlert(p.name);
      if (game.enfantModel === p.id) {
        const enfantP = next.find((x) => x.role === "enfant" && x.alive);
        if (enfantP) enfantToWolf = enfantP.id;
      }
    }
    if (enfantToWolf) {
      next = next.map((x) => (x.id === enfantToWolf ? { ...x, role: "loup" } : x));
      setEnfantAlert(next.find((x) => x.id === enfantToWolf)?.name ?? "");
    }
    update({ players: next });
  }

  // Applique les morts de la nuit (en ignorant la victime protégée par le Salvateur)
  function applyNightDeaths() {
    const deaths = game.pendingDeaths.filter(
      (d) => !(d.cause === "loups" && d.id === game.salvateurCible),
    );
    applyDeaths(deaths);
    update({ pendingDeaths: [] });
  }

  // Le Chasseur désigne sa victime d'une dernière balle
  function hunterShoot(id: string) {
    applyDeaths([{ id, cause: "chasseur" }]);
    setHunterAlert(null);
    setHunterCible("");
  }

  // Utilise la potion de vie (annulable uniquement la nuit de son utilisation)
  function togglePotionVie() {
    const victimeId = game.victimeLoupsNuit;
    const goingUsed = game.potionVie; // true = encore disponible
    if (goingUsed) {
      const saving = victimeId && victimeId !== game.salvateurCible;
      update({
        potionVie: false,
        potionVieNuit: game.night,
        potionVieCible: saving ? victimeId : game.potionVieCible,
        sauveNuit: saving ? victimeId : "",
        pendingDeaths: saving
          ? game.pendingDeaths.filter((d) => d.cause !== "loups")
          : game.pendingDeaths,
      });
    } else {
      // Une fois la nuit terminée, la potion est définitivement consommée
      if (game.potionVieNuit !== game.night) return;
      // Annulation (misclic ou changement d'avis) : la victime meurt à nouveau
      const canRestore = victimeId && victimeId !== game.salvateurCible;
      update({
        potionVie: true,
        potionVieCible: "",
        sauveNuit: "",
        pendingDeaths: canRestore
          ? [
              ...game.pendingDeaths.filter((d) => d.cause !== "loups"),
              { id: victimeId, cause: "loups" },
            ]
          : game.pendingDeaths,
      });
    }
  }

  // Ajoute une voix à un joueur (double pour le maire ou la cible du Corbeau)
  function addVote(id: string) {
    const double = game.mayor === id || game.corbeauCible === id;
    update({ votes: { ...game.votes, [id]: (game.votes[id] ?? 0) + (double ? 2 : 1) } });
  }

  // Applique le résultat du vote
  function validateVote() {
    const entries = Object.entries(game.votes);
    if (entries.length === 0) return;
    const max = Math.max(...entries.map(([, v]) => v));
    const tied = entries.filter(([, v]) => v === max);
    if (tied.length > 1) {
      const bouc = game.players.find((p) => p.role === "bouc" && p.alive);
      if (bouc) {
        applyDeaths([{ id: bouc.id, cause: "bouc" }]);
        update({ votes: {} });
      }
      return;
    }
    const topId = tied[0][0];
    const target = game.players.find((p) => p.id === topId);
    if (target && target.role === "idiot") {
      update({
        votes: {},
        players: game.players.map((x) =>
          x.id === topId
            ? { ...x, deathNote: "Démasqué : Idiot du Village (ne vote plus)" }
            : x,
        ),
      });
      setIdiotAlert(target.name);
      return;
    }
    applyDeaths([{ id: topId, cause: "vote" }]);
    update({ votes: {} });
  }

  function randomDeal() {
    const comp = shuffle(buildComposition(game.players.length));
    update({
      players: game.players.map((p, i) => ({ ...p, role: comp[i] })),
      lovers: [],
      potionVie: true,
      potionMort: true,
      potionVieCible: "",
      potionMortCible: "",
      enfantModel: "",
      salvateurCible: "",
      salvateurPrev: "",
      corbeauCible: "",
      charmes: [],
      pendingDeaths: [],
      sauveNuit: "",
      victimeLoupsNuit: "",
      potionVieNuit: 0,
      potionMortNuit: 0,
      mayor: "",
      mayorSkipped: false,
      votes: {},
      night: 1,
      stepIndex: 0,
    });
  }

  function toggleAlive(p: Player) {
    if (!p.alive) {
      updatePlayer(p.id, { alive: true, deathNote: "" });
      return;
    }
    const next = game.players.map((x) =>
      x.id === p.id ? { ...x, alive: false, deathNote: "Éliminé" } : x,
    );
    let message: string | null = null;
    const isLover = game.lovers.includes(p.id);
    if (isLover) {
      const partnerId = game.lovers.find((id) => id !== p.id);
      const partner = next.find((x) => x.id === partnerId);
      if (partner && partner.alive) {
        const withSuicide = next.map((x) =>
          x.id === partner.id ? { ...x, alive: false, deathNote: "Suicide d'amour" } : x,
        );
        const partnerWasHunter = partner.role === "chasseur";
        if (partnerWasHunter) {
          setHunterAlert(partner.name);
        }
        update({ players: withSuicide });
        return;
      }
    }
    if (game.enfantModel === p.id) {
      const enfantP = next.find((x) => x.role === "enfant" && x.alive);
      if (enfantP) {
        setEnfantAlert(enfantP.name);
        update({
          players: next.map((x) => (x.id === enfantP.id ? { ...x, role: "loup" } : x)),
        });
        return;
      }
    }
    if (p.role === "chasseur") {
      message = p.name;
      setHunterAlert(message);
    }
    update({ players: next });
  }

  function nextStep() {
    if (game.stepIndex < steps.length - 1) {
      update({ stepIndex: game.stepIndex + 1 });
    }
  }

  function prevStep() {
    if (game.stepIndex > 0) update({ stepIndex: game.stepIndex - 1 });
  }

  function nextNight() {
    update({
      night: game.night + 1,
      stepIndex: 0,
      salvateurPrev: game.salvateurCible,
      salvateurCible: "",
      corbeauCible: "",
      pendingDeaths: [],
      sauveNuit: "",
      victimeLoupsNuit: "",
      votes: {},
    });
  }

  function resetGame() {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    setConfirmReset(false);
    setHunterAlert(null);
    setEnfantAlert(null);
    setIdiotAlert(null);
    setMayorAlert(null);
    setMayorElecting(false);
    setMayorChoiceId("");
    setGame({ ...initialState(), players: game.players.map((p, i) => ({ ...makePlayer(i + 1), name: p.name })) });
  }

  const cardBase =
    "rounded-xl border p-3 text-left transition-colors";
  const aliveStyle = "bg-slate-800/60 border-slate-700";
  const deadStyle = "bg-slate-900/80 border-slate-800 opacity-60";

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,#1e293b,#0f172a_60%)] p-4 pb-16 text-slate-100">
      <div className="mx-auto flex max-w-2xl flex-col gap-4">
        {/* En-tête */}
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold">🐺 Plan de jeu MJ</h1>
            <p className="text-xs text-slate-400">Loup-Garou : 8 joueurs, garde tes notes secrètes</p>
          </div>
          <button
            onClick={resetGame}
            className={`rounded-lg px-3 py-2 text-xs font-semibold ${
              confirmReset
                ? "bg-red-500 text-white"
                : "bg-slate-800 text-slate-300 border border-slate-700"
            }`}
          >
            {confirmReset ? "Confirmer ?" : "Nouvelle partie"}
          </button>
        </div>

        {/* Bandeau victoire */}
        {victory && (
          <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/15 p-4 text-center font-bold text-emerald-300">
            🏆 {victory}
          </div>
        )}

        {/* Alerte enfant sauvage */}
        {enfantAlert && (
          <div className="rounded-xl border border-violet-500/40 bg-violet-500/10 p-3 text-sm text-violet-200">
            👶 Le modèle de l'Enfant Sauvage est mort : {enfantAlert} devient Loup-Garou
            dès la prochaine nuit.{" "}
            <button className="underline" onClick={() => setEnfantAlert(null)}>
              Compris
            </button>
          </div>
        )}

        {/* Alerte idiot du village */}
        {idiotAlert && (
          <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-200">
            🤡 L'Idiot du Village ({idiotAlert}) a été voté : il survit, démasqué, mais ne
            peut plus voter.{" "}
            <button className="underline" onClick={() => setIdiotAlert(null)}>
              Compris
            </button>
          </div>
        )}

        {/* Succession du maire */}
        {mayorAlert && (
          <div className="rounded-xl border border-indigo-500/40 bg-indigo-500/10 p-3 text-sm text-indigo-200">
            🎖️ Le maire ({mayorAlert}) est mort : il désigne son successeur.
            <div className="mt-2 flex flex-col gap-2 sm:flex-row">
              <select
                value={mayorCible}
                onChange={(e) => setMayorCible(e.target.value)}
                className="w-full rounded-lg border border-indigo-500/40 bg-slate-900 px-2 py-2 text-sm text-slate-100 sm:flex-1"
              >
                <option value="">Qui devient maire ?</option>
                {game.players
                  .filter((p) => p.alive)
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
              </select>
              <button
                onClick={() => {
                  if (mayorCible) {
                    update({ mayor: mayorCible });
                    setMayorAlert(null);
                    setMayorCible("");
                  }
                }}
                disabled={!mayorCible}
                className="w-full rounded-lg bg-indigo-500 px-3 py-2 text-xs font-semibold text-white disabled:opacity-40 sm:w-auto"
              >
                Nommer
              </button>
            </div>
            <button
              className="mt-2 text-xs underline"
              onClick={() => {
                update({ mayor: "" });
                setMayorAlert(null);
              }}
            >
              Ne pas remplacer
            </button>
          </div>
        )}

        {/* Alerte chasseur */}
        {hunterAlert && (
          <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-200">
            🔫 Le Chasseur ({hunterAlert}) vient de mourir : dans un dernier souffle, il
            désigne le joueur qui l'accompagne dans la tombe.
            <div className="mt-2 flex flex-col gap-2 sm:flex-row">
              <select
                value={hunterCible}
                onChange={(e) => setHunterCible(e.target.value)}
                className="w-full rounded-lg border border-amber-500/40 bg-slate-900 px-2 py-2 text-sm text-slate-100 sm:flex-1"
              >
                <option value="">Il désigne qui ?</option>
                {game.players
                  .filter((p) => p.alive)
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
              </select>
              <button
                onClick={() => hunterCible && hunterShoot(hunterCible)}
                disabled={!hunterCible}
                className="w-full rounded-lg bg-rose-500/80 px-3 py-2 text-xs font-semibold text-white disabled:opacity-40 sm:w-auto"
              >
                Éliminer
              </button>
            </div>
            <button className="mt-2 text-xs underline" onClick={() => setHunterAlert(null)}>
              Ignorer (pas de tir)
            </button>
          </div>
        )}

        {/* Étape en cours */}
        <div className="rounded-2xl border border-slate-700 bg-slate-800/60 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-indigo-300">
              Nuit {game.night} : étape {game.stepIndex + 1}/{steps.length}
            </span>
            <span className="text-xs text-slate-400">
              {alive.length} vivants : {game.players.length - alive.length} morts
            </span>
          </div>
          <h2 className="mt-2 text-lg font-bold">🌙 {step.title}</h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-300">{step.script}</p>

          {step.controls === "prologue" && (
            <label className="mt-3 block text-xs text-slate-400">
              Nom du village
              <input
                value={game.villageName}
                onChange={(e) => update({ villageName: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-600 bg-slate-900 px-2 py-2 text-sm text-slate-100"
              />
            </label>
          )}

          {step.controls === "enfant" && (
            <label className="mt-3 block text-xs text-slate-400">
              Modèle de l'Enfant Sauvage
              <select
                value={game.enfantModel}
                onChange={(e) => update({ enfantModel: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-600 bg-slate-900 px-2 py-2 text-sm text-slate-100"
              >
                <option value="">Choisir un joueur</option>
                {game.players.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
              {game.enfantModel && (
                <p className="mt-1 text-[11px] text-violet-300">
                  Modèle : {game.players.find((p) => p.id === game.enfantModel)?.name}
                </p>
              )}
            </label>
          )}

          {step.controls === "salvateur" && (
            <label className="mt-3 block text-xs text-slate-400">
              Protégé de la nuit {game.night}
              <select
                value={game.salvateurCible}
                onChange={(e) => update({ salvateurCible: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-600 bg-slate-900 px-2 py-2 text-sm text-slate-100"
              >
                <option value="">Choisir un joueur</option>
                {game.players
                  .filter((p) => p.alive && p.id !== game.salvateurPrev)
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
              </select>
              {game.salvateurPrev && (
                <p className="mt-1 text-[11px] text-slate-500">
                  Nuit précédente : {game.players.find((p) => p.id === game.salvateurPrev)?.name} (interdit ce soir)
                </p>
              )}
            </label>
          )}

          {step.controls === "corbeau" && (
            <label className="mt-3 block text-xs text-slate-400">
              Visé par le Corbeau (vote double demain)
              <select
                value={game.corbeauCible}
                onChange={(e) => update({ corbeauCible: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-600 bg-slate-900 px-2 py-2 text-sm text-slate-100"
              >
                <option value="">Choisir un joueur</option>
                {game.players.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
          )}

          {step.controls === "flute" && (
            <div className="mt-3">
              <p className="text-xs text-slate-400">
                Touche les joueurs envoûtés cette nuit (2 max par nuit) :
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {game.players
                  .filter((p) => p.alive && p.role !== "flute")
                  .map((p) => {
                    const charmed = game.charmes.includes(p.id);
                    return (
                      <button
                        key={p.id}
                        onClick={() =>
                          update({
                            charmes: charmed
                              ? game.charmes.filter((id) => id !== p.id)
                              : [...game.charmes, p.id],
                          })
                        }
                        className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                          charmed
                            ? "bg-violet-500/30 border border-violet-400/50 text-violet-200"
                            : "bg-slate-900 border border-slate-600 text-slate-400"
                        }`}
                      >
                        {charmed ? "💫 " : ""}
                        {p.name}
                      </button>
                    );
                  })}
              </div>
              <p className="mt-2 text-[11px] text-violet-300">
                {game.charmes.length} envoûté(s) au total
              </p>
            </div>
          )}

          {(step.controls === "loups" || step.controls === "gml") && (
            <label className="mt-3 block text-xs text-slate-400">
              Victime {step.controls === "gml" ? "du Grand Méchant Loup" : "des Loups-Garous"}
              <select
                value={
                  game.pendingDeaths.find((d) => d.cause === step.controls)?.id ?? ""
                }
                onChange={(e) => setVictime(step.controls, e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-600 bg-slate-900 px-2 py-2 text-sm text-slate-100"
              >
                <option value="">Personne cette nuit</option>
                {game.players
                  .filter((p) => p.alive && ROLE_DEFS[p.role]?.camp !== "loups")
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
              </select>
              {step.controls === "loups" &&
                game.salvateurCible &&
                game.pendingDeaths.some(
                  (d) => d.cause === "loups" && d.id === game.salvateurCible,
                ) && (
                  <p className="mt-1 text-[11px] text-amber-300">
                    🛡️ Protégé par le Salvateur : il ne mourra pas cette nuit, personne ne sera dévoré.
                  </p>
                )}
            </label>
          )}

          {step.controls === "loupblanc" && (
            <label className="mt-3 block text-xs text-slate-400">
              Victime du Loup Blanc (un Loup-Garou)
              <select
                value={game.pendingDeaths.find((d) => d.cause === "loupblanc")?.id ?? ""}
                onChange={(e) => setVictime("loupblanc", e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-600 bg-slate-900 px-2 py-2 text-sm text-slate-100"
              >
                <option value="">Personne cette nuit</option>
                {game.players
                  .filter((p) => p.alive && ROLE_DEFS[p.role]?.camp === "loups")
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
              </select>
            </label>
          )}

          {step.controls === "cupidon" && (
            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {[0, 1].map((i) => (
                <label key={i} className="text-xs text-slate-400">
                  Amoureux {i + 1}
                  <select
                    value={game.lovers[i] ?? ""}
                    onChange={(e) => {
                      const next = [...game.lovers];
                      next[i] = e.target.value;
                      update({ lovers: next.filter(Boolean) });
                    }}
                    className="mt-1 w-full rounded-lg border border-slate-600 bg-slate-900 px-2 py-2 text-sm text-slate-100"
                  >
                    <option value="">Choisir un joueur</option>
                    {game.players.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
          )}

          {step.controls === "sorciere" && (
            <div className="mt-3 space-y-2">
              {/* Victime des Loups cette nuit */}
              {(() => {
                const victimeId = game.victimeLoupsNuit;
                if (!victimeId) return null;
                const name = game.players.find((p) => p.id === victimeId)?.name;
                const protege = victimeId === game.salvateurCible;
                const sauve = !game.potionVie && game.sauveNuit === victimeId;
                return (
                  <div className="rounded-lg border border-slate-600 bg-slate-900/70 p-2 text-xs">
                    <p className="text-rose-300">
                      🐺 Victime des Loups cette nuit : <b>{name}</b>
                    </p>
                    {protege ? (
                      <p className="mt-1 text-amber-300">
                        🛡️ Protégé par le Salvateur : personne ne mourra cette nuit.
                      </p>
                    ) : sauve ? (
                      <p className="mt-1 text-emerald-400">
                        🧪 Sauvé par la potion de vie : il survivra. Reclique la potion
                        ci-dessous pour annuler si c'était un misclic.
                      </p>
                    ) : game.potionVie ? (
                      <button
                        onClick={togglePotionVie}
                        className="mt-1 w-full rounded-lg bg-emerald-500/30 border border-emerald-500/40 px-2 py-1.5 font-semibold text-emerald-300"
                      >
                        🧪 Utiliser la potion de vie : sauver {name}
                      </button>
                    ) : (
                      <p className="mt-1 text-slate-500">
                        Potion de vie déjà utilisée : {name} va mourir.
                      </p>
                    )}
                  </div>
                );
              })()}

              {/* Potion de vie */}
              <div className="flex flex-col gap-1">
                <button
                  onClick={togglePotionVie}
                  disabled={!game.potionVie && game.potionVieNuit !== game.night}
                  className={`w-full rounded-lg px-3 py-2 text-left text-xs font-semibold ${
                    game.potionVie
                      ? "border border-emerald-500/40 bg-emerald-500/20 text-emerald-300"
                      : "border border-slate-700 bg-slate-900 text-slate-500 line-through"
                  }`}
                >
                  🧪 Potion de vie :{" "}
                  {game.potionVie
                    ? "disponible"
                    : game.potionVieNuit === game.night
                      ? "utilisée cette nuit (reclique pour annuler)"
                      : "consommée définitivement (nuit " + game.potionVieNuit + ")"}
                </button>
                {game.potionVieCible && (
                  <p className="text-[11px] text-emerald-400">
                    Sauvé : {game.players.find((p) => p.id === game.potionVieCible)?.name}
                  </p>
                )}
              </div>
              {/* Potion de mort */}
              <div className="flex flex-col gap-1">
                <button
                  onClick={() => {
                    if (game.potionMort) {
                      update({
                        potionMort: false,
                        potionMortNuit: game.night,
                        potionMortCible: "",
                        pendingDeaths: game.pendingDeaths.filter((d) => d.cause !== "poison"),
                      });
                    } else if (game.potionMortNuit === game.night) {
                      update({
                        potionMort: true,
                        potionMortCible: "",
                        pendingDeaths: game.pendingDeaths.filter((d) => d.cause !== "poison"),
                      });
                    }
                  }}
                  disabled={!game.potionMort && game.potionMortNuit !== game.night}
                  className={`w-full rounded-lg px-3 py-2 text-left text-xs font-semibold ${
                    game.potionMort
                      ? "border border-rose-500/40 bg-rose-500/20 text-rose-300"
                      : "border border-slate-700 bg-slate-900 text-slate-500 line-through"
                  }`}
                >
                  ☠️ Potion de mort :{" "}
                  {game.potionMort
                    ? "disponible"
                    : game.potionMortNuit === game.night
                      ? "utilisée cette nuit (reclique pour annuler)"
                      : "consommée définitivement (nuit " + game.potionMortNuit + ")"}
                </button>
                {!game.potionMort && (
                  <select
                    value={game.potionMortCible}
                    onChange={(e) => {
                      const id = e.target.value;
                      setVictime("poison", id);
                      update({ potionMortCible: id });
                    }}
                    className="w-full rounded-lg border border-slate-600 bg-slate-900 px-2 py-2 text-xs text-slate-200"
                  >
                    <option value="">Qui a été empoisonné ?</option>
                    {game.players.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                )}
                {game.potionMortCible && (
                  <p className="text-[11px] text-rose-400">
                    Empoisonné : {game.players.find((p) => p.id === game.potionMortCible)?.name}
                  </p>
                )}
              </div>
              {witch && !witch.alive && (
                <span className="text-xs text-slate-500">
                  (Sorcière morte : continue de l'appeler à voix haute)
                </span>
              )}
            </div>
          )}

          {step.controls === "jour" && (
            <>
              {/* Bilan de la nuit */}
              <div className="mt-2 rounded-lg border border-slate-600 bg-slate-900/70 p-3 text-xs">
                <p className="font-semibold text-slate-200">
                  ☀️ Annonce du matin (uniquement les morts, rien d'autre) :
                </p>
                {(() => {
                  const morts = game.pendingDeaths.filter(
                    (d) => !(d.cause === "loups" && d.id === game.salvateurCible),
                  );
                  return (
                    <div className="mt-1 space-y-1">
                      {morts.length === 0 && (
                        <p className="text-slate-400">
                          Personne n'est mort cette nuit : annonce simplement qu'il n'y a pas
                          de victime, sans rien expliquer.
                        </p>
                      )}
                      {morts.map((d) => (
                        <p key={d.id} className="text-rose-300">
                          ☠️ {game.players.find((p) => p.id === d.id)?.name} :{" "}
                          {causeLabel(d.cause)}
                        </p>
                      ))}
                    </div>
                  );
                })()}
              </div>
              {game.pendingDeaths.length > 0 && (
                <button
                  onClick={applyNightDeaths}
                  className="mt-2 w-full rounded-lg bg-rose-500/80 px-3 py-2 text-sm font-semibold text-white hover:bg-rose-400"
                >
                  🗡️ Appliquer les morts sur les cartes
                </button>
              )}
              {game.corbeauCible && (
                <p className="mt-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-2 text-xs text-amber-200">
                  🐦‍⬛ Vote double aujourd'hui pour{" "}
                  {game.players.find((p) => p.id === game.corbeauCible)?.name}
                </p>
              )}

              {/* Élection du maire */}
              {!game.mayor && !game.mayorSkipped && (
                <div className="mt-2 rounded-lg border border-indigo-500/40 bg-indigo-500/10 p-2 text-xs text-indigo-100">
                  <p className="font-semibold text-indigo-200">
                    🎖️ Élire un maire ? (son vote compte double)
                  </p>
                  <div className="mt-1 flex flex-wrap gap-2">
                    <button
                      onClick={() => setMayorElecting(true)}
                      className="rounded-lg bg-indigo-500 px-3 py-1.5 font-semibold text-white"
                    >
                      Élire un maire
                    </button>
                    <button
                      onClick={() => update({ mayorSkipped: true })}
                      className="rounded-lg border border-slate-500 px-3 py-1.5 text-slate-300"
                    >
                      Ne pas élire de maire
                    </button>
                  </div>
                  {mayorElecting && (
                    <div className="mt-2 flex flex-col gap-1">
                      <select
                        value={mayorChoiceId}
                        onChange={(e) => setMayorChoiceId(e.target.value)}
                        className="w-full rounded-lg border border-slate-600 bg-slate-900 px-2 py-2 text-sm text-slate-100"
                      >
                        <option value="">Qui devient maire ?</option>
                        {alive.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                      </select>
                      <button
                        onClick={() => {
                          if (mayorChoiceId) {
                            update({ mayor: mayorChoiceId });
                            setMayorElecting(false);
                            setMayorChoiceId("");
                          }
                        }}
                        disabled={!mayorChoiceId}
                        className="rounded-lg bg-indigo-500 px-3 py-1.5 font-semibold text-white disabled:opacity-40"
                      >
                        Confirmer le maire
                      </button>
                    </div>
                  )}
                </div>
              )}
              {game.mayor && (
                <p className="mt-2 text-[11px] text-indigo-300">
                  🎖️ Maire : {game.players.find((p) => p.id === game.mayor)?.name} (vote double)
                </p>
              )}

              {/* Vote du village */}
              <div className="mt-2 rounded-lg border border-slate-600 bg-slate-900/70 p-3 text-xs">
                <p className="font-semibold text-slate-200">
                  🗳️ Vote du village : touche un joueur pour ajouter une voix (le maire et la
                  cible du Corbeau valent 2 voix).
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {alive.map((p) => {
                    const v = game.votes[p.id] ?? 0;
                    const double = game.mayor === p.id || game.corbeauCible === p.id;
                    return (
                      <button
                        key={p.id}
                        onClick={() => addVote(p.id)}
                        className={`rounded-full px-3 py-1.5 font-semibold ${
                          v > 0
                            ? "border border-indigo-400/50 bg-indigo-500/30 text-indigo-200"
                            : "border border-slate-600 bg-slate-900 text-slate-400"
                        }`}
                      >
                        {p.name} : {v} voix{double ? " (x2)" : ""}
                      </button>
                    );
                  })}
                </div>
                {(() => {
                  const entries = Object.entries(game.votes);
                  if (entries.length === 0) {
                    return (
                      <p className="mt-2 text-slate-500">Aucune voix pour l'instant.</p>
                    );
                  }
                  const max = Math.max(...entries.map(([, v]) => v));
                  const tied = entries.filter(([, v]) => v === max);
                  const boucAlive = game.players.some((p) => p.role === "bouc" && p.alive);
                  if (tied.length > 1 && !boucAlive) {
                    const names = tied
                      .map((t) => game.players.find((p) => p.id === t[0])?.name)
                      .join(", ");
                    return (
                      <p className="mt-2 text-amber-300">
                        ⚖️ Égalité entre {names} : départage le village oralement, puis
                        re-vote (Réinitialise et recompte).
                      </p>
                    );
                  }
                  if (tied.length > 1) {
                    return (
                      <button
                        onClick={validateVote}
                        className="mt-2 rounded-lg bg-rose-500/80 px-3 py-1.5 font-semibold text-white"
                      >
                        Égalité : éliminer le Bouc Émissaire
                      </button>
                    );
                  }
                  const topName = game.players.find((p) => p.id === tied[0][0])?.name;
                  return (
                    <div className="mt-2 flex flex-wrap gap-2">
                      <button
                        onClick={validateVote}
                        className="rounded-lg bg-rose-500/80 px-3 py-1.5 font-semibold text-white"
                      >
                        Éliminer {topName} ({max} voix)
                      </button>
                      <button
                        onClick={() => update({ votes: {} })}
                        className="rounded-lg border border-slate-600 px-3 py-1.5 text-slate-400"
                      >
                        Réinitialiser les votes
                      </button>
                    </div>
                  );
                })()}
              </div>

              <button
                onClick={nextNight}
                className="mt-3 w-full rounded-lg bg-indigo-500 px-3 py-2 text-sm font-semibold text-white hover:bg-indigo-400"
              >
                🌙 Passer à la nuit {game.night + 1}
              </button>
            </>
          )}

          <div className="mt-3 flex gap-2">
            <button
              onClick={prevStep}
              disabled={game.stepIndex === 0}
              className="flex-1 rounded-lg border border-slate-600 px-3 py-2 text-sm text-slate-300 disabled:opacity-30"
            >
              ← Étape précédente
            </button>
            <button
              onClick={nextStep}
              disabled={game.stepIndex >= steps.length - 1}
              className="flex-1 rounded-lg bg-slate-100 px-3 py-2 text-sm font-semibold text-slate-900 disabled:opacity-30"
            >
              Étape suivante →
            </button>
          </div>
        </div>

        {/* Suivi Sorcière */}
        {(game.potionVieCible || game.potionMortCible) && (
          <div className="rounded-xl border border-slate-600 bg-slate-800/60 p-3 text-xs text-slate-300">
            🧪 Sorcière :{" "}
            {game.potionVieCible
              ? `a sauvé ${game.players.find((p) => p.id === game.potionVieCible)?.name}`
              : "potion de vie non utilisée"}
            {" : "}
            {game.potionMortCible
              ? `a empoisonné ${game.players.find((p) => p.id === game.potionMortCible)?.name}`
              : "potion de mort non utilisée"}
          </div>
        )}

        {/* Amoureux en cours */}
        {lovers.length > 0 && (
          <div className="rounded-xl border border-pink-500/40 bg-pink-500/10 p-3 text-sm text-pink-200">
            💕 Amoureux : {lovers.map((l) => l.name).join(" + ")}
            {lovers.length === 2 && lovers.every((l) => l.alive)
              ? " (si l'un meurt, l'autre se suicide)"
              : ""}
          </div>
        )}

        {/* Joueurs */}
        <div className="rounded-2xl border border-slate-700 bg-slate-800/60 p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold uppercase tracking-wide text-slate-300">
              Joueurs et rôles
            </h2>
            <button
              onClick={randomDeal}
              className="rounded-lg bg-indigo-500/90 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-400"
            >
              🎲 Distribution aléatoire
            </button>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {game.players.map((p) => {
              const def = ROLE_DEFS[p.role];
              const isLover = game.lovers.includes(p.id);
              return (
                <div
                  key={p.id}
                  className={`${cardBase} ${p.alive ? aliveStyle : deadStyle} ${
                    def && def.camp === "loups"
                      ? "border-red-500/40"
                      : def && def.camp === "solitaire"
                        ? "border-violet-500/40"
                        : "border-slate-700"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <input
                      value={p.name}
                      onChange={(e) => updatePlayer(p.id, { name: e.target.value })}
                      className="min-w-0 flex-1 rounded bg-transparent text-sm font-semibold text-slate-100 outline-none focus:bg-slate-900/60 px-1"
                    />
                    {game.mayor === p.id && <span title="Maire (vote double)">🎖️</span>}
                    {isLover && <span title="Amoureux">💕</span>}
                    {game.charmes.includes(p.id) && <span title="Envoûté par la Flûte">💫</span>}
                    {game.enfantModel === p.id && <span title="Modèle de l'Enfant Sauvage">👶</span>}
                    {game.pendingDeaths.some((d) => d.id === p.id && d.cause !== "poison") && (
                      <span title="Victime désignée cette nuit">
                        <ClawMark />
                      </span>
                    )}
                    {game.sauveNuit === p.id && (
                      <span title="Sauvé par la potion de vie">
                        <LifePotion />
                      </span>
                    )}
                    {game.pendingDeaths.some((d) => d.id === p.id && d.cause === "poison") && (
                      <span title="Empoisonné par la Sorcière">
                        <DeathPotion />
                      </span>
                    )}
                    <button
                      onClick={() => toggleAlive(p)}
                      className={`shrink-0 rounded-md px-2 py-1 text-xs font-bold ${
                        p.alive
                          ? "bg-slate-700 text-slate-200"
                          : "bg-red-500/30 text-red-300"
                      }`}
                    >
                      {p.alive ? "Vivant" : "☠️ Mort"}
                    </button>
                  </div>
                  <div className="mt-2 flex items-center gap-2">
                    <select
                      value={p.role}
                      onChange={(e) => updatePlayer(p.id, { role: e.target.value })}
                      className="w-full rounded-lg border border-slate-600 bg-slate-900 px-2 py-1.5 text-xs text-slate-200"
                    >
                      <option value="">Rôle ?</option>
                      {ROLE_GROUPS.map((group) => (
                        <optgroup key={group.label} label={group.label}>
                          {group.keys.map((r) => (
                            <option key={r} value={r}>
                              {ROLE_DEFS[r].emoji} {ROLE_DEFS[r].label}
                            </option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                  </div>
                  {!p.alive && p.deathNote && (
                    <p className="mt-1 text-[11px] text-slate-500">{p.deathNote}</p>
                  )}
                  {p.role && def && (
                    <p className="mt-1 text-[11px] leading-snug text-slate-500">{def.desc}</p>
                  )}
                </div>
              );
            })}
          </div>
          <button
            onClick={() => update({ players: [...game.players, makePlayer(game.players.length + 1)] })}
            className="mt-3 w-full rounded-lg border border-dashed border-slate-600 px-3 py-2 text-xs text-slate-400 hover:bg-slate-900/40"
          >
            + Ajouter un joueur
          </button>
        </div>

        {/* Notes */}
        <div className="rounded-2xl border border-slate-700 bg-slate-800/60 p-4">
          <h2 className="mb-2 text-sm font-bold uppercase tracking-wide text-slate-300">
            📝 Notes du MJ
          </h2>
          <textarea
            value={game.notes}
            onChange={(e) => update({ notes: e.target.value })}
            placeholder="Soupçons, indices de la Voyante, souvenirs de débats, coups fourrés des Loups..."
            className="min-h-24 w-full rounded-lg border border-slate-600 bg-slate-900 p-2 text-sm text-slate-100 placeholder:text-slate-600"
          />
        </div>

        <p className="text-center text-[11px] text-slate-500">
          Garde l'écran pour toi : les rôles et potions ne doivent être vus que par le Maître du Jeu.
        </p>
      </div>
    </div>
  );
}
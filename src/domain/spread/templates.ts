import {
  clampCoordinate,
  countCharacters,
  createSpread,
  normalizePositionName,
  normalizeRotation,
} from "@/domain/spread/spread";
import {
  SPREAD_SHAPES,
  type SpreadShapeId,
} from "@/domain/spread/design/spreadShapes";
import {
  MAX_POSITION_NAME_LENGTH,
  MAX_QUESTION_LENGTH,
  MAX_SAVED_TEMPLATES,
  MAX_SPREAD_POSITIONS,
  MAX_TEMPLATE_NAME_LENGTH,
  type Spread,
} from "@/domain/spread/types";

/** A layout of positions with their questions, ready to start a reading. */
export interface TemplatePosition {
  /** Short name, trimmed; empty when the position has none. */
  readonly name: string;
  readonly question: string;
  readonly x: number;
  readonly y: number;
  readonly rotation: number;
}

export interface SpreadTemplate {
  readonly id: string;
  readonly name: string;
  /** Shipped with the app. Deletable, and restorable from the library. */
  readonly builtIn: boolean;
  readonly positions: readonly TemplatePosition[];
}

/** The library is an ordered list; the person decides what stays in it. */
export type TemplateLibrary = readonly SpreadTemplate[];

export type TemplateRuleCode =
  | "name-required"
  | "name-too-long"
  | "no-positions"
  | "library-full"
  | "unknown-template";

export type LibraryUpdate =
  | {
      readonly ok: true;
      readonly library: TemplateLibrary;
      readonly template: SpreadTemplate;
      /** True when a template with the same name was replaced. */
      readonly replaced: boolean;
    }
  | { readonly ok: false; readonly code: TemplateRuleCode };

/** Named questions laid out in a shape's reading order. */
function onShape(
  shape: SpreadShapeId,
  positions: readonly { readonly name: string; readonly question: string }[],
): readonly TemplatePosition[] {
  const places = SPREAD_SHAPES[shape].place(positions.length);
  return positions.map(({ name, question }, order) => ({
    name,
    question,
    x: places[order]?.x ?? 0.5,
    y: places[order]?.y ?? 0.5,
    rotation: 0,
  }));
}

/** The built-in single-card spread, added to libraries saved before it. */
const SINGLE_CARD_ID = "single-card";

export const BUILT_IN_TEMPLATES: TemplateLibrary = Object.freeze([
  {
    id: "three-card",
    name: "時間之流",
    builtIn: true,
    positions: onShape("line", [
      { name: "過去", question: "這件事的過去與起因是什麼？" },
      { name: "現在", question: "現在的狀態是什麼？" },
      { name: "未來", question: "接下來可能的走向是什麼？" },
    ]),
  },
  {
    id: SINGLE_CARD_ID,
    name: "單張指引",
    builtIn: true,
    positions: onShape("line", [
      { name: "指引", question: "這個問題的答案是什麼？" },
    ]),
  },
  {
    id: "five-card",
    name: "十字路口",
    builtIn: true,
    positions: onShape("cross", [
      { name: "現況", question: "我現在真正的處境是什麼？" },
      { name: "阻礙", question: "什麼正在阻礙我？" },
      { name: "發展", question: "接下來的發展會是什麼？" },
      { name: "目標", question: "我意識到的目標是什麼？" },
      { name: "根源", question: "藏在底下的根源是什麼？" },
    ]),
  },
  {
    id: "circle",
    name: "全景之環",
    builtIn: true,
    positions: onShape("circle", [
      { name: "核心", question: "此刻的核心能量是什麼？" },
      { name: "追求", question: "我正在追求什麼？" },
      { name: "放下", question: "我需要放下什麼？" },
      { name: "他人", question: "身邊的人如何影響這件事？" },
      { name: "未見", question: "我還沒看見的面向是什麼？" },
      { name: "資源", question: "我能依靠的資源是什麼？" },
      { name: "留意", question: "接下來需要留意什麼？" },
      { name: "走向", question: "這個循環會帶我走向哪裡？" },
    ]),
  },
] satisfies TemplateLibrary);

/** A fresh reading starts from the first template still in the library. */
export function defaultTemplate(
  library: TemplateLibrary,
): SpreadTemplate | undefined {
  return library[0];
}

export function createSpreadFromTemplate(options: {
  readonly template: SpreadTemplate;
  readonly createId: () => string;
  readonly mainQuestion?: string;
}): Spread {
  return createSpreadFromLayout({
    layout: options.template.positions,
    templateId: options.template.id,
    createId: options.createId,
    mainQuestion: options.mainQuestion,
  });
}

/** A fresh, undrawn spread laid out as `layout`, with new position ids. */
export function createSpreadFromLayout(options: {
  readonly layout: readonly TemplatePosition[];
  readonly templateId?: string;
  readonly createId: () => string;
  readonly mainQuestion?: string;
}): Spread {
  return createSpread({
    id: options.createId(),
    ...(options.templateId !== undefined
      ? { templateId: options.templateId }
      : {}),
    mainQuestion: options.mainQuestion,
    positions: options.layout.map((position) => ({
      id: options.createId(),
      name: position.name,
      question: position.question,
      x: position.x,
      y: position.y,
      rotation: position.rotation,
    })),
  });
}

/**
 * Whether the spread is laid out exactly as `layout`: the same positions in
 * the same order, with the same names, questions, places and angles. Drawn cards
 * and the main question are not part of a layout.
 */
export function matchesLayout(
  spread: Spread,
  layout: readonly TemplatePosition[],
): boolean {
  return (
    spread.positions.length === layout.length &&
    spread.positions.every((position, order) => {
      const expected = layout[order];
      return (
        expected !== undefined &&
        position.name.trim() === expected.name &&
        position.question === expected.question &&
        position.x === expected.x &&
        position.y === expected.y &&
        position.rotation === expected.rotation
      );
    })
  );
}

export function createBlankSpread(options: {
  readonly createId: () => string;
  readonly mainQuestion?: string;
}): Spread {
  return createSpread({
    id: options.createId(),
    mainQuestion: options.mainQuestion,
    positions: [],
  });
}

/** Names are trimmed, single-line and 1–30 characters. */
export function normalizeTemplateName(name: string): string {
  return name.replace(/\s+/gu, " ").trim();
}

function validateName(name: string): TemplateRuleCode | undefined {
  const length = countCharacters(name);
  if (length === 0) return "name-required";
  if (length > MAX_TEMPLATE_NAME_LENGTH) return "name-too-long";
  return undefined;
}

/**
 * Saves the spread's layout and questions (not its cards or main question)
 * under `name`. A template with the same name is replaced in place, so
 * saving again updates it rather than piling up copies.
 */
export function saveTemplate(
  library: TemplateLibrary,
  options: {
    readonly spread: Spread;
    readonly name: string;
    readonly createId: () => string;
  },
): LibraryUpdate {
  const name = normalizeTemplateName(options.name);
  const nameIssue = validateName(name);
  if (nameIssue) return { ok: false, code: nameIssue };
  if (options.spread.positions.length === 0) {
    return { ok: false, code: "no-positions" };
  }

  const existing = library.find((template) => template.name === name);
  if (!existing && library.length >= MAX_SAVED_TEMPLATES) {
    return { ok: false, code: "library-full" };
  }

  const template: SpreadTemplate = Object.freeze({
    id: existing?.id ?? options.createId(),
    name,
    builtIn: false,
    positions: Object.freeze(
      options.spread.positions.map((position) =>
        Object.freeze({
          name: position.name.trim(),
          question: position.question,
          x: position.x,
          y: position.y,
          rotation: position.rotation,
        }),
      ),
    ),
  });

  return {
    ok: true,
    template,
    replaced: Boolean(existing),
    library: Object.freeze(
      existing
        ? library.map((item) => (item.id === existing.id ? template : item))
        : [...library, template],
    ),
  };
}

export function deleteTemplate(
  library: TemplateLibrary,
  templateId: string,
):
  | { readonly ok: true; readonly library: TemplateLibrary }
  | { readonly ok: false; readonly code: "unknown-template" } {
  if (!library.some((template) => template.id === templateId)) {
    return { ok: false, code: "unknown-template" };
  }
  return {
    ok: true,
    library: Object.freeze(
      library.filter((template) => template.id !== templateId),
    ),
  };
}

export function missingBuiltIns(library: TemplateLibrary): TemplateLibrary {
  return BUILT_IN_TEMPLATES.filter(
    (builtIn) => !library.some((template) => template.id === builtIn.id),
  );
}

/** Puts deleted built-in templates back in their original order, first. */
export function restoreBuiltIns(library: TemplateLibrary): TemplateLibrary {
  const restored = BUILT_IN_TEMPLATES.map(
    (builtIn) =>
      library.find((template) => template.id === builtIn.id) ?? builtIn,
  );
  const custom = library.filter((template) => !template.builtIn);
  return Object.freeze([...restored, ...custom]);
}

/* ── Persistence ────────────────────────────────────────── */

/**
 * Version of the stored template library. Bump it whenever the stored shape
 * or the built-ins people should be given change, and register a migration.
 */
export const TEMPLATE_LIBRARY_VERSION = 4;

type UnknownRecord = Readonly<Record<string, unknown>>;

const ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/u;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isUnit(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    value >= 0 &&
    value <= 1
  );
}

function readTemplatePosition(value: unknown): TemplatePosition | undefined {
  if (!isRecord(value)) return undefined;
  const { name, question, x, y, rotation } = value;
  if (
    typeof name !== "string" ||
    name !== normalizePositionName(name).trim() ||
    countCharacters(name) > MAX_POSITION_NAME_LENGTH ||
    typeof question !== "string" ||
    countCharacters(question) > MAX_QUESTION_LENGTH ||
    !isUnit(x) ||
    !isUnit(y) ||
    typeof rotation !== "number" ||
    !Number.isFinite(rotation)
  ) {
    return undefined;
  }
  return Object.freeze({
    name,
    question,
    x: clampCoordinate(x),
    y: clampCoordinate(y),
    rotation: normalizeRotation(rotation),
  });
}

function readTemplate(value: unknown): SpreadTemplate | undefined {
  if (!isRecord(value)) return undefined;
  const { id, name, builtIn, positions } = value;
  if (typeof id !== "string" || !ID_PATTERN.test(id)) return undefined;
  if (typeof name !== "string" || validateName(name)) return undefined;
  if (typeof builtIn !== "boolean") return undefined;
  if (
    !Array.isArray(positions) ||
    positions.length === 0 ||
    positions.length > MAX_SPREAD_POSITIONS
  ) {
    return undefined;
  }
  const parsed = positions.map(readTemplatePosition);
  if (parsed.some((position) => !position)) return undefined;
  return Object.freeze({
    id,
    name,
    builtIn,
    positions: Object.freeze(parsed as TemplatePosition[]),
  });
}

/**
 * Parses an untrusted stored library. Any malformed template makes the whole
 * value unreadable, so a partly broken store never silently loses entries.
 * Older versions are upgraded step by step before they are read.
 */
export function parseTemplateLibrary(
  raw: unknown,
): TemplateLibrary | undefined {
  if (!isRecord(raw)) return undefined;
  const version = raw.schemaVersion;
  if (
    typeof version !== "number" ||
    !Number.isInteger(version) ||
    version < 1 ||
    version > TEMPLATE_LIBRARY_VERSION
  ) {
    return undefined;
  }
  return readLibrary(upgradeTemplates(raw.templates, version));
}

/** Upgrades the stored templates of version `from` to the current version. */
function upgradeTemplates(templates: unknown, from: number): unknown {
  if (!Array.isArray(templates)) return templates;
  let upgraded: readonly unknown[] = templates;
  for (let version = from; version < TEMPLATE_LIBRARY_VERSION; version += 1) {
    const step = LIBRARY_UPGRADES[version];
    if (!step) return undefined;
    upgraded = step(upgraded);
  }
  return upgraded;
}

/**
 * v1 → v2: the single-card spread became a built-in. Libraries saved before
 * it existed get it, after the three-card spread when that is still there
 * (otherwise first), unless a template already uses its id or name or the
 * library is full. A v2 library without it means it was deleted, and stays so.
 */
function addSingleCard(templates: readonly unknown[]): readonly unknown[] {
  const single = BUILT_IN_TEMPLATES.find(
    (template) => template.id === SINGLE_CARD_ID,
  );
  if (
    !single ||
    templates.length >= MAX_SAVED_TEMPLATES ||
    templates.some(
      (template) =>
        isRecord(template) &&
        (template.id === single.id || template.name === single.name),
    )
  ) {
    return templates;
  }
  const after = templates.findIndex(
    (template) => isRecord(template) && template.id === "three-card",
  );
  const at = after + 1;
  return [...templates.slice(0, at), single, ...templates.slice(at)];
}

/**
 * v2 → v3: positions gained short names. A built-in's position keeps the
 * name it ships with when its question is still the built-in's question in
 * the same place; every other position starts unnamed.
 */
function nameStoredPositions(
  templates: readonly unknown[],
): readonly unknown[] {
  return templates.map((template) => {
    if (!isRecord(template) || !Array.isArray(template.positions)) {
      return template;
    }
    const builtIn = BUILT_IN_TEMPLATES.find(
      (candidate) => candidate.id === template.id,
    );
    const positions: readonly unknown[] = template.positions;
    return {
      ...template,
      positions: positions.map((position, order) => {
        if (!isRecord(position) || "name" in position) return position;
        const shipped = builtIn?.positions[order];
        const name =
          template.builtIn === true &&
          shipped !== undefined &&
          shipped.question === position.question
            ? shipped.name
            : "";
        return { ...position, name };
      }),
    };
  });
}

/** The built-ins' names before v4, by id, so a stored copy can be renamed. */
const NAMES_BEFORE_V4: Readonly<Record<string, string>> = Object.freeze({
  "three-card": "經典三張",
  "five-card": "五張十字",
  circle: "圓環",
});

/**
 * v3 → v4: three built-ins were renamed (時間之流, 十字路口, 全景之環). A
 * stored built-in still under its old name takes the new one, unless some
 * template already uses it; a name the reader chose is never touched.
 */
function renameBuiltIns(templates: readonly unknown[]): readonly unknown[] {
  const taken = new Set(
    templates.flatMap((template) =>
      isRecord(template) && typeof template.name === "string"
        ? [template.name]
        : [],
    ),
  );
  return templates.map((template) => {
    if (!isRecord(template) || template.builtIn !== true) return template;
    const id = typeof template.id === "string" ? template.id : "";
    const renamed = BUILT_IN_TEMPLATES.find((candidate) => candidate.id === id);
    if (
      !renamed ||
      template.name !== NAMES_BEFORE_V4[id] ||
      taken.has(renamed.name)
    ) {
      return template;
    }
    return { ...template, name: renamed.name };
  });
}

/** Upgrades stored templates of version `n` (the key) to version `n + 1`. */
const LIBRARY_UPGRADES: Readonly<
  Record<number, (templates: readonly unknown[]) => readonly unknown[]>
> = Object.freeze({
  1: addSingleCard,
  2: nameStoredPositions,
  3: renameBuiltIns,
});

function readLibrary(templates: unknown): TemplateLibrary | undefined {
  if (!Array.isArray(templates) || templates.length > MAX_SAVED_TEMPLATES) {
    return undefined;
  }
  const parsed = templates.map(readTemplate);
  if (parsed.some((template) => !template)) return undefined;
  const library = parsed as SpreadTemplate[];
  const ids = new Set(library.map((template) => template.id));
  const names = new Set(library.map((template) => template.name));
  if (ids.size !== library.length || names.size !== library.length) {
    return undefined;
  }
  return Object.freeze(library);
}

/** Validates by parsing the output back; invalid libraries are never stored. */
export function serializeTemplateLibrary(library: TemplateLibrary): string {
  const json = JSON.stringify({
    schemaVersion: TEMPLATE_LIBRARY_VERSION,
    templates: library,
  });
  if (!parseTemplateLibrary(JSON.parse(json))) {
    throw new Error("Template library is invalid");
  }
  return json;
}

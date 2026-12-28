import type { FormatPlugin } from "@jsonschema-editor/json-schema";

/**
 * CSS named colors from CSS Color Module Level 4, including `transparent`.
 * Names are matched case-insensitively.
 */
const CSS_NAMED_COLORS = new Set([
  "aliceblue",
  "antiquewhite",
  "aqua",
  "aquamarine",
  "azure",
  "beige",
  "bisque",
  "black",
  "blanchedalmond",
  "blue",
  "blueviolet",
  "brown",
  "burlywood",
  "cadetblue",
  "chartreuse",
  "chocolate",
  "coral",
  "cornflowerblue",
  "cornsilk",
  "crimson",
  "cyan",
  "darkblue",
  "darkcyan",
  "darkgoldenrod",
  "darkgray",
  "darkgreen",
  "darkgrey",
  "darkkhaki",
  "darkmagenta",
  "darkolivegreen",
  "darkorange",
  "darkorchid",
  "darkred",
  "darksalmon",
  "darkseagreen",
  "darkslateblue",
  "darkslategray",
  "darkslategrey",
  "darkturquoise",
  "darkviolet",
  "deeppink",
  "deepskyblue",
  "dimgray",
  "dimgrey",
  "dodgerblue",
  "firebrick",
  "floralwhite",
  "forestgreen",
  "fuchsia",
  "gainsboro",
  "ghostwhite",
  "gold",
  "goldenrod",
  "gray",
  "green",
  "greenyellow",
  "grey",
  "honeydew",
  "hotpink",
  "indianred",
  "indigo",
  "ivory",
  "khaki",
  "lavender",
  "lavenderblush",
  "lawngreen",
  "lemonchiffon",
  "lightblue",
  "lightcoral",
  "lightcyan",
  "lightgoldenrodyellow",
  "lightgray",
  "lightgreen",
  "lightgrey",
  "lightpink",
  "lightsalmon",
  "lightseagreen",
  "lightskyblue",
  "lightslategray",
  "lightslategrey",
  "lightsteelblue",
  "lightyellow",
  "lime",
  "limegreen",
  "linen",
  "magenta",
  "maroon",
  "mediumaquamarine",
  "mediumblue",
  "mediumorchid",
  "mediumpurple",
  "mediumseagreen",
  "mediumslateblue",
  "mediumspringgreen",
  "mediumturquoise",
  "mediumvioletred",
  "midnightblue",
  "mintcream",
  "mistyrose",
  "moccasin",
  "navajowhite",
  "navy",
  "oldlace",
  "olive",
  "olivedrab",
  "orange",
  "orangered",
  "orchid",
  "palegoldenrod",
  "palegreen",
  "paleturquoise",
  "palevioletred",
  "papayawhip",
  "peachpuff",
  "peru",
  "pink",
  "plum",
  "powderblue",
  "purple",
  "rebeccapurple",
  "red",
  "rosybrown",
  "royalblue",
  "saddlebrown",
  "salmon",
  "sandybrown",
  "seagreen",
  "seashell",
  "sienna",
  "silver",
  "skyblue",
  "slateblue",
  "slategray",
  "slategrey",
  "snow",
  "springgreen",
  "steelblue",
  "tan",
  "teal",
  "thistle",
  "tomato",
  "transparent",
  "turquoise",
  "violet",
  "wheat",
  "white",
  "whitesmoke",
  "yellow",
  "yellowgreen",
]);

const HEX_COLOR = /^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i;

function parseRgbChannel(token: string): boolean {
  if (token.endsWith("%")) {
    const value = Number(token.slice(0, -1));
    return Number.isFinite(value) && value >= 0 && value <= 100;
  }
  const value = Number(token);
  return Number.isFinite(value) && value >= 0 && value <= 255;
}

function parseAlpha(token: string): boolean {
  if (token.endsWith("%")) {
    const value = Number(token.slice(0, -1));
    return Number.isFinite(value) && value >= 0 && value <= 100;
  }
  const value = Number(token);
  return Number.isFinite(value) && value >= 0 && value <= 1;
}

function validateRgbFunction(value: string): boolean {
  const match = /^(rgba?)\(\s*([^)]*?)\s*\)$/i.exec(value);
  if (!match) return false;
  const fn = match[1].toLowerCase();
  const body = match[2].trim();
  if (!body) return false;

  let channels: string[];
  let alpha: string | undefined;

  if (body.includes("/")) {
    const slash = body.split("/");
    if (slash.length !== 2) return false;
    alpha = slash[1].trim();
    channels = slash[0].trim().split(/[\s,]+/).filter(Boolean);
  } else if (body.includes(",")) {
    const parts = body.split(",").map((part) => part.trim());
    if (parts.some((part) => part.length === 0)) return false;
    if (parts.length === 4) {
      alpha = parts[3];
      channels = parts.slice(0, 3);
    } else {
      channels = parts;
    }
  } else {
    channels = body.split(/\s+/).filter(Boolean);
  }

  if (channels.length !== 3 || !channels.every(parseRgbChannel)) return false;
  if (fn === "rgba" && alpha === undefined) return false;
  if (alpha !== undefined && !parseAlpha(alpha)) return false;
  return true;
}

/**
 * Accepts hex (`#RGB`, `#RRGGBB`, `#RRGGBBAA`), `rgb()` / `rgba()`,
 * and CSS named colors such as `red`, `blue`, and `transparent`.
 */
export function validateColor(value: unknown): boolean {
  if (typeof value !== "string") return false;
  const color = value.trim();
  if (!color) return false;
  if (HEX_COLOR.test(color)) return true;
  if (validateRgbFunction(color)) return true;
  return CSS_NAMED_COLORS.has(color.toLowerCase());
}

export const colorFormatPlugin: FormatPlugin = {
  name: "color",
  label: "Farbe",
  validate: validateColor,
  source: "color-format",
};

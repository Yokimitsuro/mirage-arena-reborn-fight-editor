// A color as the browser's box has it, and as an effect says it: "#ff8800" and "255 136 0".
export const hex = color => `#${color.map(part => Math.round(part).toString(16).padStart(2, "0")).join("")}`;
export const fromHex = value => [1, 3, 5].map(at => parseInt(value.slice(at, at + 2), 16)).join(" ");

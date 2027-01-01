// What the page keeps of the game's files, to be read again: they have changed, or are others.
import { forgetFiles } from "../game/load.js";
import { forgetThumbs } from "../view/thumbs.js";
import { forgetPlaces } from "./places.js";

export function forgetGame() {
  forgetFiles();
  forgetThumbs();
  forgetPlaces();
}

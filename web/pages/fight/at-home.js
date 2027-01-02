// The bosses of the story who fight only in their own room, each in a round that is there.
import { fighter, goesWith, mapNamed, storyRoomOf } from "../../core/names.js";
import { addRound, everybodyIn, roundsOf, setOfRound, setWord } from "../../formats/fight.js";

// {name, code, room} of the one that a round has, or undefined.
export function bossAtHome(round) {
  return everybodyIn(round).map(one => ({ ...fighter(one.name), room: storyRoomOf(fighter(one.name)) })).find(one => one.room);
}

// Each of those rounds is in the room of its boss: where the whole fight is, or by itself.
export function putAtHome(text) {
  const whole = mapNamed(text.get("map"))?.number;
  roundsOf(text).forEach((_, index) => {
    const round = roundsOf(text)[index], room = bossAtHome(round)?.room;
    if (room) setOfRound(text, index, "round map", mapNamed(room).number === whole ? "" : room);
  });
}

// A round for somebody, with who has to be there. The first one of a fight says where it is.
export function addRoundOf(text, name) {
  const who = fighter(name), other = goesWith(who), room = storyRoomOf(who), isFirst = !roundsOf(text).length;
  addRound(text, other ? `${other.name}, ${name}` : name);
  if (room && isFirst) setWord(text, "map", room);
  putAtHome(text);
}

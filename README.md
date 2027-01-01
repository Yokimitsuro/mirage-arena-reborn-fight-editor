# Mirage Arena Fight Editor

Make your own fights for the online Mirage Arena of [Mirage Arena Reborn](https://github.com/Yokimitsuro/mirage-arena-reborn), and see them while you do.

You make a fight once. The same mod works on **Steam**, **Epic Games**, **Nintendo Switch** and **Nintendo Switch 2**.

## Opening it

You need Windows, [Python 3.8 or later](https://www.python.org/downloads/) (tick *Add python.exe to PATH* when you install it) and a recent browser.

1. Download this repository and unzip it anywhere.
2. Open `Start.cmd`. The editor opens in your browser; close the black window when you have done.
3. Press the button for the game's files and say where they are:
   - the files extracted from Birth by Sleep (the folder that has `arc` and `lua`; many mod managers can extract them), and
   - the game's own `Image/dt` folder.

The third step is what lets you see the maps and the characters, and make bosses and maps of your own. Without it you can still make fights with what the Arena already has. The editor only reads those two folders.

It is in English and Spanish. Everything stays in your computer.

## Your first fight

1. **New mod**: choose an empty folder and give it a name.
2. Name the fight, click a map and fill in the rounds.
3. Press **Finish** and then **Make the mod**. It checks everything, tells you what is wrong and where, and leaves one zip that you can publish as it is.

Players who do not have your mod see the room, but they need it to come in.

## What you can do in it

| Without code | |
|---|---|
| Fights | Name in six languages, level, stars, Arena Level, music, pictures, up to nine rounds |
| Who comes out | Nearly sixty enemies and bosses of the game, also the secret ones and those of the story |
| Scenes | How a boss comes in: cameras you place by moving the view, animations, effects, sounds, music |
| Effects | Layers made of your own PNGs, seen as you change them on a character or a map |
| Walls | Which ones show an effect when somebody runs into them |
| Maps | Any place of the game, with the fight where you click |
| Bosses | A copy of one with another name, for you to change its looks |

How a boss fights is a short **script**. His health, his pauses and how often he does each thing are sliders. The rest you write, with every word explained beside it, the mistakes marked, and his animations there to look at.

Everything is kept in plain text files that you can also edit by hand: each page has a **Text** tab.

## Installing a fight

| | |
|---|---|
| Steam, Epic Games | With your mod manager, like any other mod |
| Switch, Switch 2 | Copy its `atmosphere` or `kaihen` folder to the SD card. If the fight brings its own boss, map or pictures, use a mod manager for the console instead: the editor tells you which |

Everybody in the room needs Mirage Arena Reborn and the same version of the fight.

## For developers

- `editor.py` and `desk/`: a small local server, only Python's standard library. It answers only to this computer and only to the page that it opened.
- `web/`: the page, without dependencies nor a build step.
- `fightkit/`: a copy of FightKit, which decides what a fight can have and writes the mod. It is kept in the mod's source; `python tools/update_fightkit.py <its folder>` brings the latest one. It works from the command line too.
- Tests: `python -m unittest discover tests` and `node --test`.

No files of the game are in this repository.

## License

See [LICENSE](LICENSE). The fights that you make with the editor are yours.

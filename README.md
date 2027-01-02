# Mirage Arena Fight Editor

![The fight editor, with the scene of a boss](preview.png)

Make your own fights for the online Mirage Arena of [Mirage Arena Reborn](https://github.com/Yokimitsuro/mirage-arena-reborn), and see them while you do.

You make a fight once. The same mod works on **Steam**, **Epic Games**, **Nintendo Switch** and **Nintendo Switch 2**.

## Opening it

It is one program for Windows 10 and 11, and there is nothing to install.

1. Put `Mirage-Arena-Fight-Editor.exe` anywhere and open it. Windows may say that it does not know who made it: press *More info* and then *Run anyway*.
2. Press the button for the game's files and say where they are:
   - the files extracted from Birth by Sleep (the folder that has `arc` and `lua`; many mod managers can extract them), and
   - the game's own `Image/dt` folder.

The second step is what lets you see the maps and the characters, and make bosses, enemies and maps of your own. Without it you can still make fights with what the Arena already has. The editor only reads those two folders.

It is in English and Spanish. Everything stays in your computer: what it remembers is in `%LOCALAPPDATA%\Mirage Arena Fight Editor`, or in a `settings.json` beside the program if you put one there.

## The guide

[**docs/guide.md**](docs/guide.md) ([en español](docs/guia.md)) explains all that a fight can have, step by step and with every word: rounds, songs, scenes, how a boss fights, effects, and your own bosses, enemies and maps. Then there are:

- [A fight from scratch](docs/from-scratch.md) ([en español](docs/desde-cero.md)): a boss whom the game does not have, with his own model, animations, sounds and way of fighting.
- [Names](docs/names.md) of every enemy, boss, move, map and song.
- [Examples](examples) to copy.

## Your first fight

1. **New mod**: choose an empty folder and give it a name.
2. Name the fight, click a map and fill in the rounds.
3. Press **Finish** and then **Make the mod**. It checks everything, tells you what is wrong and where, and leaves one zip that you can publish as it is.

Players who do not have your mod see the room, but they need it to come in.

## What you can do in it

| Without code | |
|---|---|
| Fights | Name in six languages, level, stars, Arena Level, pictures, up to nine rounds, each one in the same place or in another |
| Music | The game's songs by their names, to listen to before you choose, or an Ogg Vorbis file of your own (an MP3 is turned into one if you have ffmpeg). One for the whole fight, for its boss or for a round |
| Who comes out | Nearly seventy enemies and bosses of the game, also the secret ones and those of the story. The ones that need their own room fight there, and only there |
| Scenes | How a boss comes in: the game's own scene, or one of yours with cameras you place by moving the view, animations, effects, sounds and music |
| Effects | Layers made of your own PNGs, seen as you change them on a character or a map |
| Walls | Which ones show an effect when somebody runs into them |
| Maps | Any place of the game, with the fight where you click |
| Bosses and enemies | A copy of one with another name, for you to change its looks |

How a boss fights is a short **script**. His health, his pauses and how often he does each thing are sliders. The rest you write, with every word explained beside it, the mistakes marked, and his animations there to look at.

Everything is kept in plain text files that you can also edit by hand: each page has a **Text** tab.

## Installing a fight

| | |
|---|---|
| Steam, Epic Games | With your mod manager, like any other mod |
| Switch, Switch 2 | Copy its `atmosphere` or `kaihen` folder to the SD card. If the fight brings its own boss, enemy, map, song or pictures, use a mod manager for the console instead: the editor tells you which |

Everybody in the room needs Mirage Arena Reborn and the same version of the fight.

## For developers

With Python 3.8 or later, `python editor.py` opens the editor in your browser, on any system.

- `editor.py` and `desk/`: a small local server, only Python's standard library. It answers only to this computer and only to the page that it opened. `desk/desk.py` has all that the page can ask for.
- `web/`: the page, without dependencies nor a build step. `core/` has what is open and its changes, `formats/` the texts of a fight, `game/` the game's own files, `view/` the drawing in 3D, `pages/` a page for each kind of text, `shell/` and `ui/` what is around them, and `words/` the languages.
- `windows/`: the program. It shows the page in a window of its own, and has Python and the editor inside.
- `fightkit/`: a copy of FightKit, which decides what a fight can have and writes the mod. It is kept in the mod's source; `python tools/update_fightkit.py <its folder>` brings the latest one. It works from the command line too, as [the guide](docs/guide.md) says. `Library.lua` and its parts, in `lua/`, are what the scripts of the bosses are written with.
- `docs/` and `examples/`: the guide, in two languages that have to say the same. `python tools/write_names.py` writes the list of names again.
- Tests: `python -m unittest discover tests` and `node --test`.

`python tools/build_exe.py` makes `dist/Mirage-Arena-Fight-Editor.exe`. It needs Windows, Python from [python.org](https://www.python.org/downloads/windows/) and [Rust](https://rustup.rs).

No files of the game are in this repository.

## License

See [LICENSE](LICENSE). The fights that you make with the editor are yours.

The program has Python and some libraries inside. Their licenses go with it, in the folder that it unpacks: `licenses.txt` and `python/LICENSE.txt`.

# A fight from scratch

[En español](desde-cero.md) · [The guide](guide.md) · [Names of everything](names.md) · [Example](../examples/from-scratch)

How to bring somebody whom the game does not have, with his own model, animations, sounds, effects, way of fighting, scene, song and place. It goes on from the [guide](guide.md): here is only what it does not say.

- [What you need](#what-you-need)
- [The steps](#the-steps)
- [1. A boss who knows nothing](#1-a-boss-who-knows-nothing)
- [2. Taking him apart](#2-taking-him-apart)
- [3. His model](#3-his-model)
- [4. His animations](#4-his-animations)
- [5. Where he can be hit, and where he strikes](#5-where-he-can-be-hit-and-where-he-strikes)
- [6. His sounds and his voice](#6-his-sounds-and-his-voice)
- [7. His effects](#7-his-effects)
- [8. How he fights](#8-how-he-fights)
- [9. His scene, his song and his picture](#9-his-scene-his-song-and-his-picture)
- [10. His place](#10-his-place)
- [What each file is](#what-each-file-is)
- [Enemies from scratch](#enemies-from-scratch)
- [Before you publish it](#before-you-publish-it)

## What you need

| For | |
|---|---|
| The fight, how he fights, his scene and his effects | Only the editor, or FightKit |
| His textures | Any program that saves PNG |
| His song | Audacity, or ffmpeg |
| His model and his animations | A tool that writes the files of Birth by Sleep: **`.pmo`** for the model and **`.pam`** for the animations |
| His sounds and voices | A tool that writes the `.scd` of the PC version |

FightKit puts those files in their place, and checks that they go together. It does **not** turn an `.fbx`, a `.glb` or a `.wav` into them: the modding tools of the game do that.

You do not have to do it all, nor in order. With only new textures, a script and effects of your own he is already somebody else.

## The steps

```
fightkit.py boss   <mod> "Void Knight" --like "Master Eraqus" --blank
fightkit.py unpack <mod> "Void Knight"
        ... put your files in pieces/void_knight ...
fightkit.py pack   <mod> "Void Knight"
fightkit.py finish <mod>
```

`<mod>` is the folder of your mod, and `fightkit.py` is in the `fightkit` folder of this repository: `python fightkit/fightkit.py boss ...`. You need to have said once [where the game's files are](guide.md#bosses-enemies-and-maps-of-your-own).

Go step by step, and see him in the game after each one. If something breaks, you know what it was.

## 1. A boss who knows nothing

```
python fightkit/fightkit.py boss "C:\My mods\Void" "Void Knight" --like "Master Eraqus" --blank
```

This copies the files of Master Eraqus under a number of your own, like `b16ex00` (yours will be another), and leaves him without a script. In `assets/fights/void_knight.lua` there is one to start from, which says all that he does: how he stands, walks, throws and strikes. Nothing is left of how Master Eraqus fights.

Write a fight with him and try it before you change anything else:

```
name: The Void Knight
map: Arena
stars: 4
level: 15
round: Void Knight
script Void Knight: void_knight.lua
boss picture: The Unknown          # Until you have one of his.
```

`--like` can also be `"Master Xehanort"`. Choose the one whose body is more like yours: you start from their skeleton, their animations and the strength of their attacks.

## 2. Taking him apart

```
python fightkit/fightkit.py unpack "C:\My mods\Void" "Void Knight"
```

In `pieces/void_knight` there is a folder for each of his archives. The one that ends in `d` has nearly everything:

```
b16ex00d/
   contents.txt            what the archive has, in its order
   b16ex00.pmo             his model
   b16ex00.pmo-0.dds       its first HD texture, and -1, -2...
   b16ex0s.pmo             his shadow
   b16ex_000.pam           his animations
   b16ex00.abc             where he can be hit
   ...
```

`contents.txt` is a list. Each line is a file of the folder, or something of the game's that is loaded with him:

```
b16ex00.pmo
b16ex_000.pam
effect files: b_ex902
voice: vo0107
enemy sound: se0234
```

Change a file for yours with the same name. Take a line away and he goes without that; add one and he has it. `b16ex00.fep at 337952` is a file of effects, with the place of the picture that its HD texture replaces: leave that as it is unless you change the file.

The words that load something are `files`, `enemy files`, `script`, `effect files`, `enemy sound`, `weapon sound`, `sound` and `voice`.

Then put him together again:

```
python fightkit/fightkit.py pack "C:\My mods\Void" "Void Knight"
```

It writes nothing if something is missing or is not what its name says. What may be right but looks strange it tells you with `look:`. You can do it as many times as you like: your files stay in `pieces`, which is not part of the mod that the players get.

## 3. His model

`b16ex00.pmo`, and `b16ex0s.pmo` for his shadow: a simple one, with the same skeleton.

- **Bones**: up to 110. What holds his weapon is one more, and the weapon can be part of the model.
- **Textures**: the `.pmo` has small ones inside, and beside it there is an HD one for each, in its order: `b16ex00.pmo-0`, `-1`... Put a PNG (`b16ex00.pmo-0.png`) or a `.dds`. If there are both, the PNG is used. The sides of a PNG are taken to the nearest power of two, up to 1024, which is what the largest ones of the game have.
- If your model has another number of textures, there has to be that many, and no more.
- **Eyes**: `b16ex00.txa` moves the textures of the one you copied. If yours do not have the same names, take its line away. Most bosses have none.

The files that he starts with look for some bones by their name. Call yours the same and everything goes on working:

| Copied from | Bones that his files look for |
|---|---|
| Master Eraqus | `Root` (the ground under his feet), `center`, `koshi` (hips), `hara` (belly), `mune` (chest), `atama` (head), `Z_00` (his keyblade) |
| Master Xehanort | `Root`, `center`, `koshi`, `hara`, `mune`, `atama`, `L_te` (left hand), `L_buki` and `R_buki` (what each hand holds) |

`pack` tells you if one is missing from where he can be hit or from his strikes.

## 4. His animations

All of them are in `b16ex_000.pam`, each with a name of three digits. They are made for a skeleton: with another number of bones, he needs new ones. `pack` tells you which do not fit.

The game asks for some of them by itself, so these have to be there, with these names:

| | |
|---|---|
| `200`, `202` | A light hit |
| `220`, `222` | A strong one. From Eraqus, `221` and `223` too |
| `230`, `231` | Falling, and getting up |
| `400` | One more that both have in the same list |

The rest are yours, with any other number of three digits. In his script you give them a name; `idle` and `walk` are the two that he uses by himself between moves:

```lua
boss.motions.idle = "010"
boss.motions.walk = "030"
boss.motions.slash = "300"
boss.motions.cast = "310"
```

Most go at 30 frames a second, and `me:wait_frame(18)` counts the frames of the animation. In the editor they are all there to look at, with how many each one has.

## 5. Where he can be hit, and where he strikes

**Where he can be hit** is `b16ex00.abc`: some shapes on two of his bones. With the names of [the table above](#3-his-model) it serves for anybody of a similar size.

**Where he strikes** there are two ways:

- `b16ex00.aac` makes an animation strike by itself: at which frames, on which bone and how far. It goes by the number of the animation, so it only serves if yours strike at the same time. If not, take its line away from `contents.txt`.
- In his script, which is the easy one. You choose the frame, and you see it:

  ```lua
  boss.move("Slash", function(me)
      me:walk_to_player{ speed = 6, stop_at = 2, seconds = 2 }
      me:play("slash")
      me:wait_frame(18)
      me:shoot{ look = "slash", attack = 2, speed = 0, forward = 1.5, size = 1.5, seconds = 0.2, walls = false }
      me:wait_animation()
  end)
  ```

  For several blows in one animation, a `me:wait_frame` and a `me:shoot` for each.

### How much each attack hurts

`attack` is a row of a list that is in his `.epd`, which comes from the one you copied. Each row has its strength, next to the others:

| `attack` | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 |
|---|---|---|---|---|---|---|---|---|---|---|
| From Master Eraqus | 1 | 2 | 1 | 1.5 | 1 | 1.5 | 2.5 | 1.5 | | |
| From Master Xehanort | | 1 | 1.5 | 1.5 | 2 | 1 | 2 | 2 | 1 | 2.5 |

Do not use one that is not there. The level of the fight makes all of them stronger, and `boss.health` in the script says his health.

## 6. His sounds and his voice

A sound is one of a bank, and a bank is an `.scd` file. To have your own:

1. Put the file in your mod, with a number that nobody uses:

   | | |
   |---|---|
   | Sounds | `assets/sound/win/se/act/se0495.win32.scd`: from 0495 to 0499, or from 0559 to 0600 |
   | Voices | `assets/sound/win/voice/en/battle/vo0197.win32.scd`: from 0197 on |

2. In `contents.txt`, a line that loads it with him: `sound: se0495`, or `voice: vo0197`.
3. In his script, `me:sound(495 * 1024 + 2)` is the sound 2 of the bank 495. For the voice, `boss.voices = 197` and then `me:voice(2)`.

**Do not put a bank with a number of the game's.** It would change those sounds in the whole game, for everybody who installs your mod.

The sounds of his animations, his steps too, are in `b16ex_000.seb`. They go by the number of the animation and its frame. If yours are others, take its line away and play them from the script.

## 7. His effects

The easiest ones, and those that you can see while you make them, are the ones of the [guide](guide.md#effects): layers of PNGs. They serve as the look of a shot (`look`), of where it strikes (`hit_look`), on one of his bones (`me:own_effect("aura", { on = "center", stays = true })`) and in his scene.

Those of the one you copied are still there, in `b16ex00.fep` and `b16ex00.ese`. With `me:effect` and `effect = "..."` you can use them. `b16ex_000.ead` starts them with each animation: take its line away if they are not for yours. If you take away the three, take from his script the `boss.shots` that use them.

## 8. How he fights

All that the guide says about [scripts](guide.md#scripts-how-a-boss-fights) serves for him, and three things more are yours:

- He only has the moves that you write. `boss.phase` can name no others.
- Between moves he turns to the player and, if they are farther than `boss.keeps_at`, walks up to them at `boss.walk_speed`. With `boss.walk_speed = 0` he waits where he is.
- Without `boss.rest`, he waits for two seconds between moves.

If you already know the game's own scripts, you can write his whole class instead, in `assets/lua/b16ex00.lub`, as plain text or compiled. If it also keeps all the players in step by itself, its class says `plays_online = true` and nothing of what is above touches it. This is for who knows what they are doing: it is much more work, and the rest does not need it.

## 9. His scene, his song and his picture

As for anybody: a [`.scene`](guide.md#scenes-how-a-boss-comes-in), [an Ogg Vorbis file](guide.md#songs) and [a PNG](guide.md#pictures). He has no scene of his own, so without one he is just there when the round starts. In his scene he can do any of his animations, by the names of his script: `60 plays slash`.

## 10. His place

```
python fightkit/fightkit.py map    "C:\My mods\Void" "The Void" --like "Skull Rock"
python fightkit/fightkit.py unpack "C:\My mods\Void" "The Void"
```

Changing its textures is the same as with a boss. For a place made by you:

| | |
|---|---|
| `vs_63.pmp` | What is seen: the model, with its textures |
| `vs_63a.bcd` | What is touched: the floor and the walls. They have to be where the model shows them |
| `vs_63.pvd` | How far one sees, and the fog |
| `vs63.env`, `vs_63.mss` | Small things of the map that you can leave as they are |
| `vs63ex-btl.ptx`, `vs63-b01_.olo`... | Where the enemies and the players appear. `--center`, `--radius` and `--height` of `map` write them |

The cameras and the characters go where the `.bcd` lets them, so close it all round and leave nobody a way out.

## What each file is

Of a boss. All of them have the name of his files first, like `b16ex00`:

| File | What it is | Can he go without it? |
|---|---|---|
| `b16ex00.pmo` | His model | No |
| `b16ex0s.pmo` | His shadow | Better not |
| `b16ex_000.pam` | His animations | No |
| `b16ex00.abc` | Where he can be hit | No: nobody could hit him |
| `b16ex00.epd` | His health, and the strength of his attacks | No |
| `b16ex00.aac` | Which animations strike, and where | Yes, if his script does it |
| `b16ex_000.seb` | The sounds of his animations | Yes |
| `b16ex_000.ead` | The effects of his animations | Yes |
| `b16ex00.fep`, `b16ex00.ese` | The game's effects that he has | Yes, if nothing uses them |
| `b16ex00.bsd` | What is seen when he burns, freezes or is stunned | Yes |
| `b16ex00.txa` | Moving textures: his eyes | Yes |

Those with a *Yes* are missing from several bosses of the game too. The `.pmo`, `.pam`, `.abc`, `.epd`, `.aac` and the others are binary files: for most fights you only change the first ones.

## Enemies from scratch

`unpack` and `pack` do the same with an enemy (`fightkit.py enemy`), and its files are the same ones. Its way of fighting is a Lua file of the game's, `assets/lua/m61ex00.lub`: an enemy takes no `script` line. To write how somebody fights, make a boss, who can also come in any round, with others, and more than once.

## Before you publish it

- Try it with another player, as the host and as the guest.
- In a console too, if you can, with a mod manager: it brings files of its own.
- Do not publish `pieces`: the players do not need it.
- If the model, the music or the voices are from another game or from somebody else, you need their permission. Say in the description whose each thing is.
- The files that come from the one you copied are the game's. Leave in your mod only those that he uses.

# Making fights for the Mirage Arena

[En español](guia.md) · [Names of everything](names.md) · [A fight from scratch](from-scratch.md) · [Examples](../examples)

This is all that a fight for [Mirage Arena Reborn](https://github.com/Yokimitsuro/mirage-arena-reborn) can have, and how to write it. You can do nearly all of it with the [editor](../README.md), which shows you the result and explains each word beside it. Everything it makes is plain text, so you can also do it by hand, or start in one and go on in the other.

> Fights need a version of Mirage Arena Reborn that can load them. R268 cannot; it will be the next one.

- [What a fight is](#what-a-fight-is)
- [Your first fight](#your-first-fight)
- [The text of a fight](#the-text-of-a-fight)
- [Rounds](#rounds)
- [Songs](#songs)
- [Pictures](#pictures)
- [Scenes: how a boss comes in](#scenes-how-a-boss-comes-in)
- [Scripts: how a boss fights](#scripts-how-a-boss-fights)
- [Effects](#effects)
- [Walls](#walls)
- [Bosses, enemies and maps of your own](#bosses-enemies-and-maps-of-your-own)
- [Finishing, installing and publishing](#finishing-installing-and-publishing)
- [When something goes wrong](#when-something-goes-wrong)
- [Limits](#limits)

## What a fight is

A mod with one text file in `assets/fights`. That is enough for a fight with the enemies, bosses, maps and songs of the game. What else you want goes beside it:

| To have | You add | You need to know |
|---|---|---|
| Rounds, songs, places, pictures | nothing more | nothing |
| How the boss comes in | a `.scene` | where to put a camera |
| How the boss fights | a `.lua` | a little, or to copy an example |
| Effects that the game does not have | an `.effect` and its PNGs | how to draw them |
| A boss with other colors or another weapon | a copy of one of the game's | how to edit a texture |
| Somebody the game does not have | his model, animations and sounds | how to make those: see [A fight from scratch](from-scratch.md) |

One mod can have several fights. The same mod works on Steam, Epic Games, Switch and Switch 2.

**Never put the game's files in your mod for enemies that the game already has.** Call them by their name.

## Your first fight

With the editor it is three steps, which are in the [README](../README.md#your-first-fight). By hand:

1. Get the command line: download this repository (*Code*, *Download ZIP*) and install [Python](https://www.python.org/downloads/) 3.8 or later. There is nothing else to install.
2. Make a folder for your mod, with `assets/fights` inside, and in it a file called `my_fight.txt`:

   ```
   name: Night Watch
   map: Skull Rock
   stars: 2
   level: 10
   round: Flood x4
   round: Bruiser x2 then Scrapper x3
   round: Master Eraqus
   ```

3. In the folder of this repository, run this with the folder of your mod:

   ```
   python fightkit/fightkit.py finish "C:\My mods\Night Watch"
   ```

It says what is wrong and in which line, or makes the mod ready: [how to install it](#finishing-installing-and-publishing). The fight is then in the Mirage Arena's list of missions, after those of the game.

`python fightkit/fightkit.py list` says all the names that you can use. They are also in [names.md](names.md).

## The text of a fight

Each line is `word: value`. What goes after a `#` is a note for you. Save it as UTF-8.

| Line | What it is |
|---|---|
| `name: Night Watch` | How it is called in the list |
| `name es: Guardia nocturna` | The same in another language: `ja`, `en`, `fr`, `it`, `de`, `es` |
| `map: Skull Rock` | Where it is |
| `level: 10` | Of the enemies, from 1 to 20 |
| `stars: 2` | The difficulty that the list shows, from 1 to 5 |
| `arena level: 10` | The Arena Level that it asks for, up to 30. Without it, none |
| `round: Flood x4` | A round. Up to nine |
| `round map: Summit` | Under a round: that one is in another place |
| `round music: Black Powder` | Under a round: that one has another song |
| `music: Vim and Vigor` | One song for the whole fight |
| `boss music: The Unknown` | Only in the rounds with a boss |
| `song Night Battle: night.ogg` | A name for a song of yours, to use in the other lines |
| `scene: no` | The boss of the last round is there from the start, without a scene |
| `scene Master Eraqus: eraqus.scene` | He comes in with a scene of yours |
| `script Master Eraqus: eraqus.lua` | He fights as your script says |
| `boss picture: dark.png` | The figure that the list shows |
| `map picture: ruins.png` | The place that the list shows |
| `effects: dark_flame, ring` | Effects of yours: `dark_flame.effect` and `ring.effect` |
| `walls: ruins.walls` | Walls that show an effect when somebody runs into them |

`finish` adds other lines at the end: `boss ...:`, `enemy ...:`, `map ...:`, `files:`, `pictures:`, `effect files:` and `song files:`. Leave them there. They tell the game where your files are, and whether two players have the same ones.

The files that a text names go beside it, in the same folder.

## Rounds

```
round: Flood x4, Bruiser              # Both at the same time.
round: Flood x4 then Bruiser x2       # The Bruisers come when the Floods are gone.
```

- Up to ten enemies at once, four different ones in a round and four groups with `then`.
- A boss can have company, and can be there more than once: `round: Peter Pan x3`. The round ends when nobody is left.
- All the enemies and bosses, with what each one asks for, are in [names.md](names.md). Some of them take a round for themselves, or fight only in their own room. `finish` tells you.
- After a round with its own map, the next one goes back to the map of the fight.
- What they give when they die is what the Arena gives, and nothing that you can change: munny, health and experience, but no items nor focus.
- Each player who comes in makes the enemies stronger, as in the rest of the Arena. The health that you write is for one.

## Songs

A song is one of:

- a title of the game's: `music: Vim and Vigor`,
- the name of a boss, for his: `boss music: The Unknown`,
- a file of yours beside the text: `music: night.ogg`,
- `map`, for the map's own, in `boss music` and `round music`.

If you say nothing, each round has the map's song and the last round that of its boss, as in the game.

Yours has to be **Ogg Vorbis, stereo, at 44100 or 48000 Hz**. Audacity makes it: *File*, *Export Audio*, *Ogg Vorbis*. If you have `ffmpeg` installed, a WAV, MP3 or FLAC is turned into one by itself. When it ends it starts again, or goes back to where its `LOOPSTART` and `LOOPLENGTH` tags say, in samples.

## Pictures

The list of missions shows who waits there and where it is. Both lines take a name of the game's (`boss picture: The Unknown`, `map picture: Forest`) or a PNG of yours. Without them, it shows those of the boss and of the map.

- `boss picture`: a figure with a transparent background.
- `map picture`: a picture of the place. It is put in the round window of the game, unless it has transparent parts.

The game draws both 704 pixels wide and 672 high. Another size is fitted into that.

## Scenes: how a boss comes in

The boss of the last round comes in with the scene that the game has for him, and with his song. To write another one:

```
python fightkit/fightkit.py scene "C:\My mods\Night Watch" "Master Eraqus"
```

It writes `master_eraqus.scene`, with all that it can say explained at the top. In the fight's text it goes as `scene Master Eraqus: master_eraqus.scene`. It can be of anybody, an ordinary enemy too, if they come first in the last round.

A scene is a list of things that happen, each at its frame. There are 30 in a second:

```
scene 240
hidden
  0 white 25
  0 camera boss 0 0.4 5 sees 0 1.2 0 angle 35
  0 music
 60 moves 0 1.5 2.2 sees 0 1.6 0
121 camera boss -3 0.5 4 sees 0 1.2 0 angle 45 tilt 8
125 plays combo
196 camera player 0.9 1.9 -2.6 sees 0 1.2 6 angle 55
```

| Line | What it does |
|---|---|
| `scene 240` | How long it is |
| `faces 90` | Which way the boss looks: 0 is the map's z and 90 its x. Without it, at the players |
| `hidden` | Nobody sees him before the scene. `hidden 60`: nor in it, until that frame |
| `0 camera boss 0 1.2 4 sees 0 1.4 0 angle 45 tilt 0` | A camera: where it is and what it looks at, in metres from the boss. x is to his left, y up, z in front of him. `angle` is how much it takes in and `tilt` how much it leans |
| `0 camera player ...` | The same from the player. Each one sees their own |
| `0 camera map ...` | The same in a place of the map |
| `90 moves 1 1.2 3` | The same camera, which has gone on to there by that frame |
| `60 plays combo` | The boss does that animation in his place. `60 plays combo moving` lets him go where it takes him |
| `60 music` | The song starts. It is silent until then |
| `60 sound 504881` | A sound: bank × 1024 + its number in the bank |
| `60 white 20` | All white, and back in 20 frames |
| `60 spawn dark_flame 0 1 0` | An effect of yours, so far from the boss |
| `90 end dark_flame` | No more of it comes, and what there is goes out |
| `90 drop dark_flame` | It goes away at once |
| `60 over dark_flame 0.35` | It is drawn over what is a little in front of it |
| `60 room dark_flame 0 0 5` | An effect that stays for the whole fight |
| `effects he_007` | For those who make effects with other tools: a file of `kh1fx` with many of them. The lines above then say a number instead of a name |

The first camera is at frame 0. `hidden` and `plays` are only for bosses of the story and yours. In the editor you place the cameras by moving the view, which is much easier than with numbers.

A boss can also do something more elaborate while his scene goes on: that is [`boss.entrance`](#what-the-fight-is-like), in his script.

## Scripts: how a boss fights

The bosses of the story, and those of your own, take a script. It is a Lua file, and you need to know very little of it. This is a whole one:

```lua
boss.health = 2500
boss.rest = 1.5                                       -- seconds between his moves

boss.phase(100, { combo = 3, rush = 2, light_balls = { weight = 2, farther_than = 6 } })
boss.phase(50, { combo = 2, Ambush = 2, starts_with = "Ambush" })

boss.move("Ambush", function(me)
    me:vanish()
    me:wait(1)
    me:appear_behind_player()
    me:play_and_wait("combo")
end)
```

In the fight's text it goes as `script Master Eraqus: my_eraqus.lua`. `combo`, `rush` and `light_balls` are moves that he already has, and `Ambush` is one of ours. What each boss has is in [names.md](names.md).

You do not have to write everything. What the script does not say stays as in the game: with only `boss.health = 5000`, he is the same with more health.

### What the fight is like

| | |
|---|---|
| `boss.health = 2500` | His health, for one player |
| `boss.rest = 1.5` | Seconds between his moves |
| `boss.phase(100, { combo = 3, rush = 1 })` | From that much health on, in hundredths: which moves he does, and how often each next to the others. Here, three combos for each rush |
| `{ weight = 2, farther_than = 6, closer_than = 12 }` | Instead of the number: only when the player is that far, in metres |
| `starts_with = "Ambush"` | In a phase: what he does as soon as it starts |
| `boss.at_health(25, "Ambush")` | Once, when he gets to that health |
| `boss.move("Ambush", function(me) ... end)` | A move of yours |
| `boss.when_hit(function(me, hit) ... end)` | What he answers to a hit with. Return the name of a move, and after it `true` if the hit does nothing to him. `hit.strong` says whether it was more than an ordinary one |
| `boss.entrance(function(me) ... end)` | What he does while his scene goes on |
| `boss.motions.bow = "410"` | A name for one of his animations |
| `boss.shots.star = { look = "star", attack = 3, speed = 10 }` | A name for something that he throws, with any of the [options of a shot](#shots-and-blasts) |
| `boss.voices = 197` | The number of his bank of voices, for `me:voice` |
| `boss.walk_speed = 3`, `boss.keeps_at = 4` | Only for a [boss from scratch](from-scratch.md): how fast he walks between moves, and how near he comes |

```lua
-- A strong hit makes him answer, four times out of ten.
boss.when_hit(function(me, hit)
    if hit.strong and me:chance(40) then
        return "counter", true
    end
end)
```

### What a move can do

A move is a list of things in their order. It ends when the list does, and then what it has changed goes back to how it was: he is seen, he falls, he can be hit.

Distances are in metres, speeds in metres a second, angles in degrees and health in hundredths of the whole.

| Time | |
|---|---|
| `me:wait(1)` | Goes on as he is for that many seconds |
| `me:repeat_for(2, function() me:face_player(3) end)` | Does it all the time for so many seconds. If it returns `true`, it stops there |

| Animations | |
|---|---|
| `me:play("combo")` | Starts one, by its name or its number, and goes on with the next line. `me:play("combo", 1.5)`: faster |
| `me:play_and_wait("combo")` | Does it and waits for its end |
| `me:wait_frame(26)` | Waits until the animation gets to that frame, to strike at the right moment |
| `me:wait_animation()` | Waits for its end |
| `me:stay_put()` | His animations do not take him along until the move ends |

| Moving | |
|---|---|
| `me:face_player()` | Turns to the player. `me:face_player(5)`: five degrees a frame |
| `me:look_for("near")` | Whom the move is for: the one who hurts him most. `"far"`: the farthest |
| `me:walk_to_player{ speed = 4, stop_at = 2, seconds = 5, animation = "walk", turn = 6 }` | Goes to the player. It gives `true` if he got there |
| `me:dash{ speed = 20, seconds = 0.4, animation = "rush" }` | Straight on. With `sideways = 20`, to his left |
| `me:stop()` | Stands still |
| `me:appear_behind_player()` | Comes out behind the player |
| `me:appear_beside_player{ distance = 3, angle = 90 }` | Beside the player: 0 is in front and 180 behind |
| `me:appear_at(0, 0)` | In that place of the map: x and z |
| `me:floating()` | He does not fall |
| `me:distance()` | Metres to the player |
| `me:position()` | Where he is: `local x, y, z = me:position()` |
| `me:player_position()` | Where the player is |

| Out of reach | |
|---|---|
| `me:vanish(0.3)` | Fades away in that time. Nobody can hit him until he appears |
| `me:appear(0.3)` | Is seen again |
| `me:untouchable()` | Hits do nothing to him. `me:untouchable(false)`: now they do |
| `me:unstoppable()` | Hits hurt him but do not stop him |

| Attacks and effects | |
|---|---|
| `me:shoot("light_ball", { angle = 30, homing = 2 })` | One of his shots, with [what you change of it](#shots-and-blasts) |
| `me:shoot{ look = "star", attack = 3, speed = 10 }` | A new one |
| `me:blast{ look = "burst", attack = 2, size = 3 }` | A blast around him. With `at_player = true`, where the player is |
| `me:own_effect("dark_flame", { on = "center" })` | [An effect of yours](#effects) |
| `me:effect("B015_ISS_00_0", { on = "center" })` | An effect of the game's that his files have |
| `me:sound(504881)` | A sound: bank × 1024 + its number in the bank |
| `me:voice(1)` | A line of his own voice |
| `me:shake_camera()` | The camera shakes |

| Luck and health | |
|---|---|
| `me:chance(30)` | `true` three times out of ten |
| `me:between(1, 3)` | Any number between those two |
| `me:pick("combo", "rush")` | One of them |
| `me:health()` | How much health he has left |
| `me:heal(10)` | Gets that much of it back |
| `me:then_do("combo")` | The move that comes right after this one |

### Shots and blasts

Everything that `me:shoot` takes, with what it is if you do not say it:

| | | |
|---|---|---|
| `look` | | An effect of yours |
| `effect`, `file` | | Or one of the game's, and the file it is in if it is not his own |
| `hit_look`, `hit` | | What is seen where it strikes: an effect of yours, or the game's |
| `attack` | 1 | Which of his attacks it is. Each one has its strength and what it does to the player: [the numbers](from-scratch.md#how-much-each-attack-hurts) |
| `size` | 0.5 | How far from its center it strikes |
| `speed` | 12 | Metres a second. 0: it stays there |
| `homing` | 0 | Degrees that it turns to the player each frame |
| `angle`, `tilt` | 0 | To one side, and up |
| `forward`, `height` | 0, 1 | Where it comes out, from his feet |
| `delay` | 0 | Seconds that it waits before it goes |
| `seconds`, `reach` | 4, 60 | How long it lasts, and how far it gets |
| `walls` | true | Whether a wall stops it |
| `reflect` | true | Whether the player can send it back |

`me:blast` takes `look`, `effect`, `file`, `hit`, `hit_look`, `attack`, `size` (3), `seconds` (0.5), `height` (0), `delay` (0) and `at_player` (false).

A strike in front of him, for an animation that has none of its own, is a shot that does not move:

```lua
boss.move("Slash", function(me)
    me:face_player()
    me:play("combo")
    me:wait_frame(18)
    me:shoot{ look = "slash", attack = 2, speed = 0, forward = 1.5, size = 1.5, seconds = 0.2, walls = false }
    me:wait_animation()
end)
```

### So that everybody sees the same

One of the players, the host, decides which move comes. The others are told and do the same in their own game. So:

- For luck use `me:chance`, `me:between` and `me:pick`, which give the same to everybody.
- Do not keep things in variables from one move to another. Each player has their own, and a player who comes late has none.
- Ask `me:player_position()` when you need it. In each game it is the same player, but a moment apart.

The game's Lua is 5.1 without `math`, `os`, `io` and `debug`. For sums with sines and roots there is `Math`: `Math.Sin`, `Math.Cos`, `Math.Atan2`, `Math.Sqrt`.

The editor marks the mistakes while you write. By hand, a mistake is seen in the game's log: [When something goes wrong](#when-something-goes-wrong).

## Effects

An effect is made of layers, and each layer is a PNG of yours that is born, moves and goes.

```
python fightkit/fightkit.py effect "C:\My mods\Night Watch" dark_flame
```

It writes `dark_flame.effect`, with an example and every word explained. The pictures go beside it. Its name has small letters, digits and `_`.

```
layer: ring
picture: ring.png
faces: up
color: 120 60 255
size: 0.5 to 4
lasts: 0.6
fades: 0 0.3
```

| Line | What it is |
|---|---|
| `layer: ring` | A new layer, with any name. Up to eight |
| `picture: ring.png` | A PNG beside the text. The only line that has to be there |
| `frames: 4 x 2, 15 a second` | The picture has several drawings, by columns and rows |
| `light: glow` | `glow` adds light to what is behind, `solid` covers it and `shadow` takes light away |
| `color: 255 120 40 to 90 0 0` | Red, green and blue that tint it, as it is born and as it goes |
| `strength: 80` | How much it is seen, of 100 |
| `size: 0.5 to 1.5` | Metres of its longest side, as it is born and as it goes |
| `lasts: 0.6` | Seconds that each one lasts, or `always` |
| `fades: 0.1 0.3` | Seconds that it takes to be seen, and to go |
| `amount: 40 a second` | How many. `amount: 12`: so many and all at once |
| `during: 2`, `after: 0.5` | For how many seconds they come, and how long before the first |
| `faces: camera` | `camera`; `up`, lying on the ground; or `front`, where the boss looks |
| `turns: 90 random` | Degrees a second. `random` starts each at any angle |
| `height: 1`, `from: 0.5` | Where they are born: how high, and how far from the middle. `from: 0 to 0.5`: anywhere up to there |
| `goes: up 20` | Which way: `out`, `up`, `down`, `front` or `flat`, and how much it strays |
| `speed: 2 to 0`, `rises: 1 to -2` | Metres a second that way, and up besides |
| `stays: yes` | Each one stays where it was born though the effect moves: a trail |

To see it in the fight, put `effects: dark_flame` in its text and start it from a script, from a scene (`60 spawn dark_flame 0 1 0`) or as the look of a shot:

```lua
local flame = me:own_effect("dark_flame", { on = "center", stays = true })
me:wait(3)
flame:fade(1)
```

| Options of `me:own_effect` | |
|---|---|
| `on = "center"` | It goes with him, on that bone. `Root` is his feet and `center` his middle |
| `at_player = true`, `at = {5, 0, -3}` | Where the player is, or in a place of the map |
| `forward`, `left`, `height`, `angle` | Metres and degrees from there. On a bone, only `height` |
| `size = 2`, `seconds = 3` | Larger, and for how long |
| `stays = true` | It does not stop with the move |
| `number = 12` | Which one, of a file with many |

What it gives can be changed later: `flame:move(x, y, z)`, `flame:resize(2)`, `flame:spin(90)`, `flame:fade(1)` and `flame:stop()`.

## Walls

To show an effect where a player runs into the edge of the place:

```
python fightkit/fightkit.py walls "C:\My mods\Night Watch" "Arena" --effect ring
```

It writes `arena.walls` with the walls that the map has. Those that nobody sees are ready; the others have a `#` in front, for you to take it away from the ones you want. In the fight's text: `walls: arena.walls`. They stop nobody; the map does that.

| Line | What it is |
|---|---|
| `effect: ring` | One of the fight's effects |
| `lasts: 0.85` | Seconds |
| `wall: -5 3 to 5 3` | From one point of the map to another: x and z |
| `wall: -5 3 to 5 3 height 0 to 4` | Only between those heights |
| `circle: 0 0 radius 12` | A round one |

## Bosses, enemies and maps of your own

These copy files of the game under a new name, for you to change them. First say where the game's files are, once:

```
python fightkit/fightkit.py setup --data "D:\bbs" --game "C:\...\KINGDOM HEARTS -HD 1.5+2.5 ReMIX-\Image\dt"
```

`--data` is the folder with the files extracted from Birth by Sleep, the one that has `arc` and `lua`; many mod managers can extract them. They are only read. Then:

```
python fightkit/fightkit.py boss  "C:\My mods\Night Watch" "Dark Eraqus" --like "Master Eraqus"
python fightkit/fightkit.py enemy "C:\My mods\Night Watch" "Blue Chili" --like "Red Hot Chili"
python fightkit/fightkit.py map   "C:\My mods\Night Watch" "Old Ruins" --like "Skull Rock"
```

From then on `Dark Eraqus`, `Blue Chili` and `Old Ruins` are names that your fights can use. `names.txt`, in your mod, keeps which files each one has.

- **Bosses**: a copy of Master Eraqus or Master Xehanort. The game has code of its own for the rest, by their name, and a copy of them would stand still.
- **Enemies**: any but Flood, Archraven, Sonic Blaster and Prize Pod.
- **Maps**: any of the Arena, or any other place of the game by the name of its file: `--like dp16 --center -25 0 -5 --radius 9`. `--center` is where the fight is, and `--radius` how much floor there is around. In the editor you click on it.

**To change how it looks**, edit its textures. They are `.dds` files in `assets/remastered`, in the folder with the name of its files. For PNGs, or to change its model, animations or sounds, take it apart:

```
python fightkit/fightkit.py unpack "C:\My mods\Night Watch" "Dark Eraqus"
python fightkit/fightkit.py pack   "C:\My mods\Night Watch" "Dark Eraqus"
```

[A fight from scratch](from-scratch.md) explains what is inside, and how to make somebody whom the game does not have.

Other options: `--code` and `--number` choose the number of the files; `--from` copies from the `assets` of another mod instead of from the game; `--script` brings another script; `--blank` leaves it empty; `--entrance` and `--plate` bring the scene and the plate with the name that the copied one has there, and need `--from`; `--height` is how far over the center they appear.

## Finishing, installing and publishing

After **every** change:

```
python fightkit/fightkit.py finish "C:\My mods\Night Watch"
```

In the editor it is *Make the mod*, which also leaves a zip ready to publish. It checks everything and writes what the game needs: the songs, the effects and the pictures in its own format, and a number that says whether two players have the same fight. It also writes `mod.yml`: put your name and a description there.

| | |
|---|---|
| Steam, Epic Games | With your mod manager, like any other mod |
| Switch, Switch 2 | Copy its `atmosphere` or `kaihen` folder to the SD card. If the fight brings a boss, enemy, map, song or pictures of its own, use a mod manager for the console |

Publish the folder of the mod, or the zip. What you make is yours. If you bring somebody else's model, music or drawings, ask them first and say whose they are.

Everybody in the room needs Mirage Arena Reborn and **the same version of your mod**. Who does not have it sees the room, but cannot come in.

## When something goes wrong

`finish` says it with the line. What it cannot know is in the log of the mod, `bbspspnet_log.txt`, in the folder of the game: look for `[FIGHT-PACKS]`. There it says which fights it found, why it left one out and what fails in a script.

| What you see | What it usually is |
|---|---|
| The fight is not in the list | The mod is not ticked or built in your mod manager, or Mirage Arena Reborn is older than the fights. If the log has no `[FIGHT-PACKS]` at all, it is the second |
| It is in the list, but a friend cannot come in | You do not have the same version. Run `finish` once and give everybody that same mod |
| The boss stands still | Something fails in his script: it is in the log. Or the phase names a move that he does not have |
| The boss fights as always | The text has no `script` line with his name |
| An attack is not seen | The `effects:` line does not have it |
| No song on a console | The mod was copied by hand, and needs a mod manager |

Test with somebody else before you publish. Most of what fails does so only with two players.

## Limits

| | |
|---|---|
| Fights of mods in the list | 11 |
| Rounds, and groups in each one | 9, and 4 |
| Enemies at once, and different ones in a round | 10, and 4 |
| Bosses and enemies of your own in a fight | 4 |
| Effects, and songs of your own | 8, and 8 |
| Scenes in a fight | 1, in the last round |
| Name of the fight | 53 letters. Those with an accent count as two, and the Japanese ones as three |
| Name of a file | 60 letters |
| Script | 64 KB |
| Level of the enemies | 20, the highest that the game has |

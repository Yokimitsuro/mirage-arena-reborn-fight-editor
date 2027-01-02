// What a script can say, for the list beside it: [what is put in the script, English, Spanish].
// fightkit/lua/me and fightkit/lua/script.lua are where each one is.
export const GROUPS = [
  ["time", [
    ["me:wait(1)", "goes on as it is for that many seconds", "sigue como está esos segundos"],
    ["me:repeat_for(2, function()\n    me:face_player(3)\nend)", "does it all the time for so many seconds; if it returns true, it stops there", "lo hace sin parar esos segundos; si devuelve true, para ahí"],
  ]],
  ["animations", [
    ['me:play("combo")', "does an animation, by its name or its number, and goes on", "hace una animación, por su nombre o su número, y sigue"],
    ['me:play_and_wait("combo")', "does it and waits for its end", "la hace y espera a que acabe"],
    ["me:wait_frame(26)", "waits until the animation gets there, to strike at the right moment", "espera a que la animación llegue ahí, para golpear en su momento"],
    ["me:wait_animation()", "waits for the end of the animation", "espera a que acabe la animación"],
    ["me:stay_put()", "the animations do not take him along until the move ends", "las animaciones no lo mueven del sitio hasta que acabe el movimiento"],
  ]],
  ["moving", [
    ["me:face_player()", "turns to the player; me:face_player(5), five degrees a frame", "se gira hacia el jugador; me:face_player(5), cinco grados por fotograma"],
    ["me:look_for(\"near\")", "whom the move is for: near, who hurts him most; or \"far\"", "a por quién va: \"near\", quien más daño le hace; o \"far\", el más lejano"],
    ["me:walk_to_player{ speed = 4, stop_at = 2, seconds = 3, animation = \"walk\" }", "goes to the player; true if he got there", "va hacia el jugador; devuelve true si llega"],
    ["me:dash{ speed = 20, seconds = 0.4 }", "straight on, fast; with sideways = 20, to his left", "sale disparado hacia delante; con sideways = 20, a su izquierda"],
    ["me:stop()", "stands still", "se para"],
    ["me:appear_behind_player()", "comes out behind the player", "aparece detrás del jugador"],
    ["me:appear_beside_player{ distance = 3, angle = 90 }", "beside the player: 0 is in front, 180 behind", "junto al jugador: 0 es delante y 180 detrás"],
    ["me:appear_at(0, 0)", "comes out in that place of the map", "aparece en ese punto del mapa"],
    ["me:floating()", "does not fall, until the move ends", "no cae, hasta que acabe el movimiento"],
    ["me:distance()", "metres to the player", "metros hasta el jugador"],
    ["me:position()", "where he is: x, y, z", "dónde está: x, y, z"],
    ["me:player_position()", "where the player is: x, y, z", "dónde está el jugador: x, y, z"],
  ]],
  ["hidden", [
    ["me:vanish(0.3)", "fades away in that time; nobody can hit him until he appears", "se desvanece en ese tiempo; nadie puede darle hasta que aparezca"],
    ["me:appear(0.3)", "is seen again", "vuelve a verse"],
    ["me:untouchable()", "hits do nothing to him, until the move ends", "los golpes no le hacen nada, hasta que acabe el movimiento"],
    ["me:unstoppable()", "hits hurt him but do not stop him", "los golpes le duelen pero no lo cortan"],
  ]],
  ["attacks", [
    ['me:shoot("light_ball", { angle = 0, homing = 2, speed = 10 })', "throws one of his shots; homing, how much it follows; delay, the seconds it waits", "lanza uno de sus disparos; homing, cuánto persigue; delay, los segundos que espera"],
    ['me:shoot{ look = "dark_flame", hit_look = "burst", attack = 3, speed = 10 }', "a shot with effects of yours", "un disparo con efectos tuyos"],
    ['me:blast{ look = "burst", attack = 2, size = 3, at_player = true }', "a blast round him, or where the player is", "una explosión a su alrededor, o donde está el jugador"],
  ]],
  ["effects", [
    ['me:own_effect("dark_flame", { on = "center" })', "an effect of yours on a bone of his; or at_player = true, at = {5, 0, -3}, seconds = 3, size = 2", "un efecto tuyo sobre un hueso suyo; o at_player = true, at = {5, 0, -3}, seconds = 3, size = 2"],
    ['local flame = me:own_effect("dark_flame", { stays = true })\nflame:move(0, 0, 0)\nflame:resize(2)\nflame:spin(90)\nflame:fade(1)', "keeps it, to move it, make it larger, turn it, or stop it later (flame:stop())", "lo guarda, para moverlo, agrandarlo, girarlo o pararlo después (flame:stop())"],
    ['me:effect("B015_ISS_00_0", { on = "center" })', "an effect of the game's, by its name", "un efecto del juego, por su nombre"],
    ["me:sound(504881)", "a sound of the game's: bank * 1024 + sound", "un sonido del juego: banco * 1024 + sonido"],
    ["me:voice(1)", "a line of his own voice", "una frase de su propia voz"],
    ["me:shake_camera()", "the camera shakes", "tiembla la cámara"],
  ]],
  ["luck", [
    ["if me:chance(30) then\n    me:wait(1)\nend", "true three times out of ten, and the same for all the players", "cierto tres de cada diez veces, e igual para todos los jugadores"],
    ["me:between(1, 3)", "any number between those two", "un número cualquiera entre esos dos"],
    ['me:pick("combo", "rush")', "one of them", "uno de ellos"],
    ["me:health()", "how much health is left, in hundredths", "cuánta vida le queda, en centésimas"],
    ["me:heal(10)", "gets that much of it back", "recupera esa parte de la vida"],
    ['me:then_do("combo")', "the move that comes right after this one", "el movimiento que viene justo después de este"],
  ]],
  ["fight", [
    ['boss.move("My move", function(me)\n    me:face_player()\n    me:play_and_wait("combo")\nend)', "a move of your own", "un movimiento tuyo"],
    ["boss.phase(50, { combo = 2, rush = 1 })", "from half his health on: how often each move", "desde la mitad de la vida: cuántas veces cada movimiento"],
    ['boss.at_health(25, "My move")', "once, when he gets to that health", "una vez, cuando llega a esa vida"],
    ["boss.when_hit(function(me, hit)\n    if hit.strong and me:chance(30) then\n        return \"counter\", true\n    end\nend)", "what he answers to a hit with; the true, that the hit does nothing", "con qué responde a un golpe; el true, que el golpe no le hace nada"],
    ["boss.entrance(function(me)\n    me:wait(1)\n    me:play_and_wait(\"combo\")\nend)", "what he does while his scene goes on", "qué hace mientras dura su escena"],
    ["boss.health = 3000", "his health, for one player", "su vida, para un jugador"],
    ["boss.rest = 2", "seconds between his moves", "segundos entre sus movimientos"],
    ['boss.motions.bow = "410"', "a name for one of his animations", "un nombre para una de sus animaciones"],
  ]],
];
export const BOSS_WORDS = ["move", "phase", "at_health", "when_hit", "entrance", "health", "rest", "motions", "shots", "voices", "name", "file", "walk_speed", "keeps_at", "idle", "moves"];
export const ME_WORDS = new Set(GROUPS.flatMap(([, rows]) => rows).flatMap(([put]) => [...put.matchAll(/\bme:(\w+)/g)].map(found => found[1])));

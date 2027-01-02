# Cómo hacer combates para el Coso Virtual

[In English](guide.md) · [Nombres de todo](names.md) · [Un combate desde cero](desde-cero.md) · [Ejemplos](../examples)

Aquí está todo lo que puede tener un combate de [Mirage Arena Reborn](https://github.com/Yokimitsuro/mirage-arena-reborn) y cómo se escribe. Casi todo se puede hacer con el [editor](../README.md), que te enseña el resultado y te explica cada palabra al lado. Lo que hace son textos normales, así que también puedes escribirlos a mano, o empezar de una forma y seguir de la otra.

> Los combates necesitan una versión de Mirage Arena Reborn que sepa cargarlos. La R268 no puede; será la siguiente.

- [Qué es un combate](#qué-es-un-combate)
- [Tu primer combate](#tu-primer-combate)
- [El texto de un combate](#el-texto-de-un-combate)
- [Rondas](#rondas)
- [Canciones](#canciones)
- [Imágenes](#imágenes)
- [Escenas: cómo entra un jefe](#escenas-cómo-entra-un-jefe)
- [Guiones: cómo pelea un jefe](#guiones-cómo-pelea-un-jefe)
- [Efectos](#efectos)
- [Muros](#muros)
- [Jefes, enemigos y mapas propios](#jefes-enemigos-y-mapas-propios)
- [Terminar, instalar y publicar](#terminar-instalar-y-publicar)
- [Cuando algo va mal](#cuando-algo-va-mal)
- [Límites](#límites)

## Qué es un combate

Un mod con un archivo de texto en `assets/fights`. Con eso basta para un combate con los enemigos, jefes, mapas y canciones del juego. Lo demás que quieras va a su lado:

| Para tener | Añades | Tienes que saber |
|---|---|---|
| Rondas, canciones, sitios, imágenes | nada más | nada |
| Cómo entra el jefe | un `.scene` | dónde poner una cámara |
| Cómo pelea el jefe | un `.lua` | un poco, o copiar un ejemplo |
| Efectos que el juego no tiene | un `.effect` y sus PNG | dibujarlos |
| Un jefe con otros colores u otra arma | una copia de uno del juego | editar una textura |
| A alguien que el juego no tiene | su modelo, sus animaciones y sus sonidos | hacerlos: mira [Un combate desde cero](desde-cero.md) |

Un mod puede traer varios combates. El mismo mod funciona en Steam, Epic Games, Switch y Switch 2.

**No metas nunca en tu mod archivos del juego de enemigos que el juego ya tiene.** Llámalos por su nombre.

## Tu primer combate

Con el editor son tres pasos, que están en el [README](../README.md#your-first-fight). A mano:

1. Consigue la línea de comandos: descarga este repositorio (*Code*, *Download ZIP*) e instala [Python](https://www.python.org/downloads/) 3.8 o posterior. No hay que instalar nada más.
2. Haz una carpeta para tu mod, con `assets/fights` dentro, y en ella un archivo llamado `my_fight.txt`:

   ```
   name: Night Watch
   map: Skull Rock
   stars: 2
   level: 10
   round: Flood x4
   round: Bruiser x2 then Scrapper x3
   round: Master Eraqus
   ```

3. En la carpeta de este repositorio, ejecuta esto con la carpeta de tu mod:

   ```
   python fightkit/fightkit.py finish "C:\My mods\Night Watch"
   ```

Te dice qué está mal y en qué línea, o deja el mod listo: [cómo se instala](#terminar-instalar-y-publicar). El combate sale entonces en la lista de misiones del Coso, después de las del juego.

`python fightkit/fightkit.py list` dice todos los nombres que puedes usar. También están en [names.md](names.md). Las palabras y los nombres van siempre en inglés, como en el editor.

## El texto de un combate

Cada línea es `palabra: valor`. Lo que va detrás de `#` es una nota para ti. Guárdalo en UTF-8.

| Línea | Qué es |
|---|---|
| `name: Night Watch` | Cómo se llama en la lista |
| `name es: Guardia nocturna` | Lo mismo en otro idioma: `ja`, `en`, `fr`, `it`, `de`, `es` |
| `map: Skull Rock` | Dónde es |
| `level: 10` | El de los enemigos, de 1 a 20 |
| `stars: 2` | La dificultad que enseña la lista, de 1 a 5 |
| `arena level: 10` | El nivel de Coso que pide, hasta 30. Sin ella, ninguno |
| `round: Flood x4` | Una ronda. Hasta nueve |
| `round map: Summit` | Debajo de una ronda: esa es en otro sitio |
| `round music: Black Powder` | Debajo de una ronda: esa tiene otra canción |
| `music: Vim and Vigor` | Una canción para todo el combate |
| `boss music: The Unknown` | Solo en las rondas con jefe |
| `song Night Battle: night.ogg` | Un nombre para una canción tuya, para usarlo en las demás líneas |
| `scene: no` | El jefe de la última ronda está ahí desde el principio, sin escena |
| `scene Master Eraqus: eraqus.scene` | Entra con una escena tuya |
| `script Master Eraqus: eraqus.lua` | Pelea como dice tu guion |
| `boss picture: dark.png` | La figura que enseña la lista |
| `map picture: ruins.png` | El sitio que enseña la lista |
| `effects: dark_flame, ring` | Efectos tuyos: `dark_flame.effect` y `ring.effect` |
| `walls: ruins.walls` | Muros que enseñan un efecto cuando alguien choca con ellos |

`finish` añade otras líneas al final: `boss ...:`, `enemy ...:`, `map ...:`, `files:`, `pictures:`, `effect files:` y `song files:`. Déjalas ahí. Le dicen al juego dónde están tus archivos, y si dos jugadores tienen los mismos.

Los archivos que nombra un texto van a su lado, en la misma carpeta.

## Rondas

```
round: Flood x4, Bruiser              # Los dos a la vez.
round: Flood x4 then Bruiser x2       # Los Bruiser salen cuando ya no quedan Flood.
```

- Hasta diez enemigos a la vez, cuatro distintos por ronda y cuatro grupos con `then`.
- Un jefe puede ir acompañado, y salir más de una vez: `round: Peter Pan x3`. La ronda acaba cuando no queda nadie.
- Todos los enemigos y jefes, con lo que pide cada uno, están en [names.md](names.md). Algunos necesitan una ronda para ellos solos, o solo pelean en su propia sala. `finish` te lo dice.
- Después de una ronda con mapa propio, la siguiente vuelve al mapa del combate.
- Al morir dan lo mismo que en el Coso, y eso no se puede cambiar: platines, salud y experiencia, pero no objetos ni nexo.
- Cada jugador que entra hace más fuertes a los enemigos, como en el resto del Coso. La vida que escribes es para uno.

## Canciones

Una canción es una de estas cosas:

- un título del juego: `music: Vim and Vigor`,
- el nombre de un jefe, para usar la suya: `boss music: The Unknown`,
- un archivo tuyo al lado del texto: `music: night.ogg`,
- `map`, para la del propio mapa, en `boss music` y `round music`.

Si no dices nada, cada ronda tiene la canción del mapa y la última la de su jefe, como en el juego.

La tuya tiene que ser **Ogg Vorbis, estéreo, a 44100 o 48000 Hz**. Se hace con Audacity: *Archivo*, *Exportar audio*, *Ogg Vorbis*. Si tienes `ffmpeg` instalado, un WAV, MP3 o FLAC se convierte solo. Cuando acaba vuelve a empezar, o vuelve a donde digan sus etiquetas `LOOPSTART` y `LOOPLENGTH`, en muestras.

## Imágenes

La lista de misiones enseña quién espera allí y dónde es. Las dos líneas admiten un nombre del juego (`boss picture: The Unknown`, `map picture: Forest`) o un PNG tuyo. Sin ellas, enseña las del jefe y las del mapa.

- `boss picture`: una figura con el fondo transparente.
- `map picture`: una imagen del sitio. Se pone en la ventana redonda del juego, salvo que ya tenga partes transparentes.

El juego dibuja las dos a 704 píxeles de ancho y 672 de alto. Si son de otro tamaño, se encajan ahí.

## Escenas: cómo entra un jefe

El jefe de la última ronda entra con la escena que el juego tiene para él, y con su canción. Para escribir otra:

```
python fightkit/fightkit.py scene "C:\My mods\Night Watch" "Master Eraqus"
```

Escribe `master_eraqus.scene`, con todo lo que puede decir explicado arriba. En el texto del combate va como `scene Master Eraqus: master_eraqus.scene`. Puede ser de cualquiera, también de un enemigo normal, si sale el primero en la última ronda.

Una escena es una lista de cosas que pasan, cada una en su fotograma. Hay 30 por segundo:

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

| Línea | Qué hace |
|---|---|
| `scene 240` | Cuánto dura |
| `faces 90` | Hacia dónde mira el jefe: 0 es la z del mapa y 90 su x. Sin ella, hacia los jugadores |
| `hidden` | Nadie lo ve antes de la escena. `hidden 60`: ni en ella, hasta ese fotograma |
| `0 camera boss 0 1.2 4 sees 0 1.4 0 angle 45 tilt 0` | Una cámara: dónde está y hacia dónde mira, en metros desde el jefe. La x es hacia su izquierda, la y hacia arriba y la z hacia delante. `angle` es cuánto abarca y `tilt` cuánto se inclina |
| `0 camera player ...` | Lo mismo desde el jugador. Cada uno ve el suyo |
| `0 camera map ...` | Lo mismo en un sitio del mapa |
| `90 moves 1 1.2 3` | La misma cámara, que para ese fotograma ya ha llegado hasta ahí |
| `60 plays combo` | El jefe hace esa animación sin moverse de su sitio. `60 plays combo moving` lo deja ir a donde lo lleve |
| `60 music` | Empieza la canción. Hasta entonces no suena |
| `60 sound 504881` | Un sonido: banco × 1024 + su número en el banco |
| `60 white 20` | Todo blanco, y vuelve en 20 fotogramas |
| `60 spawn dark_flame 0 1 0` | Un efecto tuyo, a esa distancia del jefe |
| `90 end dark_flame` | No sale más, y lo que hay se apaga |
| `90 drop dark_flame` | Desaparece de golpe |
| `60 over dark_flame 0.35` | Se dibuja por encima de lo que tenga un poco delante |
| `60 room dark_flame 0 0 5` | Un efecto que se queda todo el combate |
| `effects he_007` | Para quien haga efectos con otras herramientas: un archivo de `kh1fx` con muchos. Las líneas de arriba dicen entonces un número en vez de un nombre |

La primera cámara está en el fotograma 0. `hidden` y `plays` son solo para los jefes de la historia y los tuyos. En el editor, las cámaras se colocan moviendo la vista, que es mucho más fácil que con números.

Un jefe también puede hacer algo más elaborado mientras dura su escena: eso es [`boss.entrance`](#cómo-es-el-combate), en su guion.

## Guiones: cómo pelea un jefe

Los jefes de la historia, y los tuyos, admiten un guion. Es un archivo Lua, y hace falta saber muy poco. Este está entero:

```lua
boss.health = 2500
boss.rest = 1.5                                       -- segundos entre sus movimientos

boss.phase(100, { combo = 3, rush = 2, light_balls = { weight = 2, farther_than = 6 } })
boss.phase(50, { combo = 2, Ambush = 2, starts_with = "Ambush" })

boss.move("Ambush", function(me)
    me:vanish()
    me:wait(1)
    me:appear_behind_player()
    me:play_and_wait("combo")
end)
```

En el texto del combate va como `script Master Eraqus: my_eraqus.lua`. `combo`, `rush` y `light_balls` son movimientos que ya tiene, y `Ambush` es uno nuestro. Lo que tiene cada jefe está en [names.md](names.md).

No hay que escribirlo todo. Lo que el guion no dice se queda como en el juego: con solo `boss.health = 5000`, es el mismo con más vida.

### Cómo es el combate

| | |
|---|---|
| `boss.health = 2500` | Su vida, para un jugador |
| `boss.rest = 1.5` | Segundos entre sus movimientos |
| `boss.phase(100, { combo = 3, rush = 1 })` | Desde esa vida, en centésimas: qué movimientos hace, y cuántas veces cada uno respecto a los demás. Aquí, tres combos por cada rush |
| `{ weight = 2, farther_than = 6, closer_than = 12 }` | En vez del número: solo cuando el jugador está a esa distancia, en metros |
| `starts_with = "Ambush"` | En una fase: lo que hace nada más empezar |
| `boss.at_health(25, "Ambush")` | Una vez, cuando llega a esa vida |
| `boss.move("Ambush", function(me) ... end)` | Un movimiento tuyo |
| `boss.when_hit(function(me, hit) ... end)` | Con qué responde a un golpe. Devuelve el nombre de un movimiento, y detrás `true` si el golpe no le hace nada. `hit.strong` dice si ha sido más que uno normal |
| `boss.entrance(function(me) ... end)` | Lo que hace mientras dura su escena |
| `boss.motions.bow = "410"` | Un nombre para una de sus animaciones |
| `boss.shots.star = { look = "star", attack = 3, speed = 10 }` | Un nombre para algo que lanza, con cualquiera de las [opciones de un disparo](#disparos-y-explosiones) |
| `boss.voices = 197` | El número de su banco de voces, para `me:voice` |
| `boss.walk_speed = 3`, `boss.keeps_at = 4` | Solo para un [jefe desde cero](desde-cero.md): a qué velocidad anda entre movimientos, y cuánto se acerca |

```lua
-- Un golpe fuerte le hace responder, cuatro de cada diez veces.
boss.when_hit(function(me, hit)
    if hit.strong and me:chance(40) then
        return "counter", true
    end
end)
```

### Qué puede hacer un movimiento

Un movimiento es una lista de cosas en su orden. Acaba cuando acaba la lista, y entonces lo que haya cambiado vuelve a como estaba: se le ve, cae, se le puede dar.

Las distancias van en metros, las velocidades en metros por segundo, los ángulos en grados y la vida en centésimas del total.

| Tiempo | |
|---|---|
| `me:wait(1)` | Sigue como está esos segundos |
| `me:repeat_for(2, function() me:face_player(3) end)` | Lo hace sin parar esos segundos. Si devuelve `true`, para ahí |

| Animaciones | |
|---|---|
| `me:play("combo")` | Empieza una, por su nombre o su número, y pasa a la línea siguiente. `me:play("combo", 1.5)`: más rápida |
| `me:play_and_wait("combo")` | La hace y espera a que acabe |
| `me:wait_frame(26)` | Espera a que la animación llegue a ese fotograma, para golpear en su momento |
| `me:wait_animation()` | Espera a que acabe |
| `me:stay_put()` | Sus animaciones no lo mueven del sitio hasta que acabe el movimiento |

| Moverse | |
|---|---|
| `me:face_player()` | Se gira hacia el jugador. `me:face_player(5)`: cinco grados por fotograma |
| `me:look_for("near")` | A por quién va: quien más daño le hace. `"far"`: el que esté más lejos |
| `me:walk_to_player{ speed = 4, stop_at = 2, seconds = 5, animation = "walk", turn = 6 }` | Va hacia el jugador. Da `true` si llega |
| `me:dash{ speed = 20, seconds = 0.4, animation = "rush" }` | Sale recto. Con `sideways = 20`, hacia su izquierda |
| `me:stop()` | Se para |
| `me:appear_behind_player()` | Aparece detrás del jugador |
| `me:appear_beside_player{ distance = 3, angle = 90 }` | Junto al jugador: 0 es delante y 180 detrás |
| `me:appear_at(0, 0)` | En ese sitio del mapa: x y z |
| `me:floating()` | No cae |
| `me:distance()` | Metros hasta el jugador |
| `me:position()` | Dónde está: `local x, y, z = me:position()` |
| `me:player_position()` | Dónde está el jugador |

| Fuera de alcance | |
|---|---|
| `me:vanish(0.3)` | Se desvanece en ese tiempo. Nadie puede darle hasta que aparezca |
| `me:appear(0.3)` | Vuelve a verse |
| `me:untouchable()` | Los golpes no le hacen nada. `me:untouchable(false)`: ya sí |
| `me:unstoppable()` | Los golpes le duelen pero no lo cortan |

| Ataques y efectos | |
|---|---|
| `me:shoot("light_ball", { angle = 30, homing = 2 })` | Uno de sus disparos, con [lo que le cambies](#disparos-y-explosiones) |
| `me:shoot{ look = "star", attack = 3, speed = 10 }` | Uno nuevo |
| `me:blast{ look = "burst", attack = 2, size = 3 }` | Una explosión a su alrededor. Con `at_player = true`, donde está el jugador |
| `me:own_effect("dark_flame", { on = "center" })` | [Un efecto tuyo](#efectos) |
| `me:effect("B015_ISS_00_0", { on = "center" })` | Un efecto del juego que tengan sus archivos |
| `me:sound(504881)` | Un sonido: banco × 1024 + su número en el banco |
| `me:voice(1)` | Una frase de su propia voz |
| `me:shake_camera()` | Tiembla la cámara |

| Suerte y vida | |
|---|---|
| `me:chance(30)` | `true` tres de cada diez veces |
| `me:between(1, 3)` | Un número cualquiera entre esos dos |
| `me:pick("combo", "rush")` | Uno de ellos |
| `me:health()` | Cuánta vida le queda |
| `me:heal(10)` | Recupera esa parte |
| `me:then_do("combo")` | El movimiento que viene justo después de este |

### Disparos y explosiones

Todo lo que admite `me:shoot`, con lo que vale si no lo dices:

| | | |
|---|---|---|
| `look` | | Un efecto tuyo |
| `effect`, `file` | | O uno del juego, y el archivo en el que está si no es el suyo |
| `hit_look`, `hit` | | Lo que se ve donde da: un efecto tuyo, o del juego |
| `attack` | 1 | Cuál de sus ataques es. Cada uno tiene su fuerza y lo que le hace al jugador: [los números](desde-cero.md#cuánto-daño-hace-cada-ataque) |
| `size` | 0.5 | Hasta qué distancia de su centro da |
| `speed` | 12 | Metros por segundo. 0: se queda ahí |
| `homing` | 0 | Grados que se gira hacia el jugador en cada fotograma |
| `angle`, `tilt` | 0 | Hacia un lado, y hacia arriba |
| `forward`, `height` | 0, 1 | De dónde sale, desde sus pies |
| `delay` | 0 | Segundos que espera antes de salir |
| `seconds`, `reach` | 4, 60 | Cuánto dura, y hasta dónde llega |
| `walls` | true | Si lo para un muro |
| `reflect` | true | Si el jugador puede devolverlo |

`me:blast` admite `look`, `effect`, `file`, `hit`, `hit_look`, `attack`, `size` (3), `seconds` (0.5), `height` (0), `delay` (0) y `at_player` (false).

Un golpe delante de él, para una animación que no lo trae, es un disparo que no se mueve:

```lua
boss.move("Slash", function(me)
    me:face_player()
    me:play("combo")
    me:wait_frame(18)
    me:shoot{ look = "slash", attack = 2, speed = 0, forward = 1.5, size = 1.5, seconds = 0.2, walls = false }
    me:wait_animation()
end)
```

### Para que todos vean lo mismo

Uno de los jugadores, el anfitrión, decide qué movimiento toca. Los demás se enteran y hacen lo mismo en su juego. Así que:

- Para la suerte usa `me:chance`, `me:between` y `me:pick`, que dan lo mismo a todos.
- No guardes cosas en variables de un movimiento a otro. Cada jugador tiene las suyas, y quien llega tarde no tiene ninguna.
- Pide `me:player_position()` cuando la necesites. En cada juego es el mismo jugador, pero con un instante de diferencia.

El Lua del juego es el 5.1 sin `math`, `os`, `io` ni `debug`. Para senos y raíces está `Math`: `Math.Sin`, `Math.Cos`, `Math.Atan2`, `Math.Sqrt`.

El editor marca los fallos mientras escribes. A mano, un fallo se ve en el registro del juego: [Cuando algo va mal](#cuando-algo-va-mal).

## Efectos

Un efecto está hecho de capas, y cada capa es un PNG tuyo que nace, se mueve y se va.

```
python fightkit/fightkit.py effect "C:\My mods\Night Watch" dark_flame
```

Escribe `dark_flame.effect`, con un ejemplo y todas las palabras explicadas. Las imágenes van a su lado. Su nombre lleva letras minúsculas, cifras y `_`.

```
layer: ring
picture: ring.png
faces: up
color: 120 60 255
size: 0.5 to 4
lasts: 0.6
fades: 0 0.3
```

| Línea | Qué es |
|---|---|
| `layer: ring` | Una capa nueva, con cualquier nombre. Hasta ocho |
| `picture: ring.png` | Un PNG al lado del texto. La única línea obligatoria |
| `frames: 4 x 2, 15 a second` | La imagen tiene varios dibujos, por columnas y filas |
| `light: glow` | `glow` suma luz a lo que hay detrás, `solid` lo tapa y `shadow` quita luz |
| `color: 255 120 40 to 90 0 0` | Rojo, verde y azul que la tiñen, al nacer y al irse |
| `strength: 80` | Cuánto se ve, de 100 |
| `size: 0.5 to 1.5` | Metros de su lado más largo, al nacer y al irse |
| `lasts: 0.6` | Segundos que dura cada una, o `always` |
| `fades: 0.1 0.3` | Segundos que tarda en verse, y en irse |
| `amount: 40 a second` | Cuántas. `amount: 12`: esas y todas a la vez |
| `during: 2`, `after: 0.5` | Durante cuántos segundos salen, y cuánto espera la primera |
| `faces: camera` | `camera`; `up`, tumbada en el suelo; o `front`, hacia donde mira el jefe |
| `turns: 90 random` | Grados por segundo. Con `random`, cada una empieza en un ángulo cualquiera |
| `height: 1`, `from: 0.5` | Dónde nacen: a qué altura, y a qué distancia del centro. `from: 0 to 0.5`: en cualquier punto hasta ahí |
| `goes: up 20` | Hacia dónde: `out`, `up`, `down`, `front` o `flat`, y cuánto se desvía |
| `speed: 2 to 0`, `rises: 1 to -2` | Metros por segundo hacia ahí, y además hacia arriba |
| `stays: yes` | Cada una se queda donde nació aunque el efecto se mueva: una estela |

Para verlo en el combate, pon `effects: dark_flame` en su texto y lánzalo desde un guion, desde una escena (`60 spawn dark_flame 0 1 0`) o como aspecto de un disparo:

```lua
local flame = me:own_effect("dark_flame", { on = "center", stays = true })
me:wait(3)
flame:fade(1)
```

| Opciones de `me:own_effect` | |
|---|---|
| `on = "center"` | Va con él, en ese hueso. `Root` son sus pies y `center` su centro |
| `at_player = true`, `at = {5, 0, -3}` | Donde está el jugador, o en un sitio del mapa |
| `forward`, `left`, `height`, `angle` | Metros y grados desde ahí. En un hueso, solo `height` |
| `size = 2`, `seconds = 3` | Más grande, y cuánto tiempo |
| `stays = true` | No se para con el movimiento |
| `number = 12` | Cuál, de un archivo con muchos |

Lo que devuelve se puede cambiar después: `flame:move(x, y, z)`, `flame:resize(2)`, `flame:spin(90)`, `flame:fade(1)` y `flame:stop()`.

## Muros

Para enseñar un efecto donde un jugador choca con el borde del sitio:

```
python fightkit/fightkit.py walls "C:\My mods\Night Watch" "Arena" --effect ring
```

Escribe `arena.walls` con los muros que tiene el mapa. Los que nadie ve ya están listos; los demás llevan un `#` delante, para que se lo quites a los que quieras. En el texto del combate: `walls: arena.walls`. No paran a nadie; eso lo hace el mapa.

| Línea | Qué es |
|---|---|
| `effect: ring` | Uno de los efectos del combate |
| `lasts: 0.85` | Segundos |
| `wall: -5 3 to 5 3` | De un punto del mapa a otro: x y z |
| `wall: -5 3 to 5 3 height 0 to 4` | Solo entre esas alturas |
| `circle: 0 0 radius 12` | Uno redondo |

## Jefes, enemigos y mapas propios

Esto copia archivos del juego con un nombre nuevo, para que los cambies. Primero di dónde están los archivos del juego, una sola vez:

```
python fightkit/fightkit.py setup --data "D:\bbs" --game "C:\...\KINGDOM HEARTS -HD 1.5+2.5 ReMIX-\Image\dt"
```

`--data` es la carpeta con los archivos extraídos de Birth by Sleep, la que tiene `arc` y `lua`; muchos gestores de mods saben extraerlos. Solo se leen. Después:

```
python fightkit/fightkit.py boss  "C:\My mods\Night Watch" "Dark Eraqus" --like "Master Eraqus"
python fightkit/fightkit.py enemy "C:\My mods\Night Watch" "Blue Chili" --like "Red Hot Chili"
python fightkit/fightkit.py map   "C:\My mods\Night Watch" "Old Ruins" --like "Skull Rock"
```

Desde entonces `Dark Eraqus`, `Blue Chili` y `Old Ruins` son nombres que pueden usar tus combates. `names.txt`, en tu mod, guarda qué archivos tiene cada uno.

- **Jefes**: una copia de Master Eraqus o de Master Xehanort. Para los demás el juego tiene código propio, por su nombre, y una copia se quedaría quieta.
- **Enemigos**: cualquiera menos Flood, Archraven, Sonic Blaster y Prize Pod.
- **Mapas**: cualquiera del Coso, o cualquier otro sitio del juego por el nombre de su archivo: `--like dp16 --center -25 0 -5 --radius 9`. `--center` es dónde se pelea, y `--radius` cuánto suelo hay alrededor. En el editor basta con hacer clic.

**Para cambiar su aspecto**, edita sus texturas. Son archivos `.dds` en `assets/remastered`, en la carpeta con el nombre de sus archivos. Para usar PNG, o para cambiar su modelo, sus animaciones o sus sonidos, ábrelo:

```
python fightkit/fightkit.py unpack "C:\My mods\Night Watch" "Dark Eraqus"
python fightkit/fightkit.py pack   "C:\My mods\Night Watch" "Dark Eraqus"
```

[Un combate desde cero](desde-cero.md) explica qué hay dentro, y cómo hacer a alguien que el juego no tiene.

Otras opciones: `--code` y `--number` eligen el número de los archivos; `--from` copia de los `assets` de otro mod en vez del juego; `--script` trae otro guion; `--blank` lo deja vacío; `--entrance` y `--plate` traen la escena y el cartel con el nombre que el copiado tenga allí, y necesitan `--from`; `--height` es a qué altura sobre el centro aparecen.

## Terminar, instalar y publicar

Después de **cada** cambio:

```
python fightkit/fightkit.py finish "C:\My mods\Night Watch"
```

En el editor es *Preparar el mod*, que además deja un zip listo para publicar. Lo comprueba todo y escribe lo que necesita el juego: las canciones, los efectos y las imágenes en su formato, y un número que dice si dos jugadores tienen el mismo combate. También escribe `mod.yml`: pon ahí tu nombre y una descripción.

| | |
|---|---|
| Steam, Epic Games | Con tu gestor de mods, como cualquier otro mod |
| Switch, Switch 2 | Copia su carpeta `atmosphere` o `kaihen` a la tarjeta SD. Si el combate trae jefe, enemigo, mapa, canción o imágenes propias, usa un gestor de mods para la consola |

Publica la carpeta del mod, o el zip. Lo que haces es tuyo. Si traes el modelo, la música o los dibujos de otra persona, pídele permiso antes y di de quién son.

Todos en la sala necesitan Mirage Arena Reborn y **la misma versión de tu mod**. Quien no lo tenga ve la sala, pero no puede entrar.

## Cuando algo va mal

`finish` lo dice con la línea. Lo que no puede saber está en el registro del mod, `bbspspnet_log.txt`, en la carpeta del juego: busca `[FIGHT-PACKS]`. Ahí dice qué combates ha encontrado, por qué ha dejado uno fuera y qué falla en un guion.

| Lo que ves | Lo que suele ser |
|---|---|
| El combate no está en la lista | El mod no está marcado o aplicado en tu gestor de mods, o Mirage Arena Reborn es anterior a los combates. Si en el registro no hay ningún `[FIGHT-PACKS]`, es lo segundo |
| Está en la lista, pero un amigo no puede entrar | No tenéis la misma versión. Ejecuta `finish` una vez y dale a todos ese mismo mod |
| El jefe se queda quieto | Algo falla en su guion: está en el registro. O la fase nombra un movimiento que no tiene |
| El jefe pelea como siempre | En el texto falta la línea `script` con su nombre |
| Un ataque no se ve | No está en la línea `effects:` |
| En una consola no suena la canción | El mod se copió a mano, y necesita un gestor de mods |

Pruébalo con otra persona antes de publicarlo. Casi todo lo que falla, falla solo con dos jugadores.

## Límites

| | |
|---|---|
| Combates de mods en la lista | 11 |
| Rondas, y grupos en cada una | 9, y 4 |
| Enemigos a la vez, y distintos en una ronda | 10, y 4 |
| Jefes y enemigos propios en un combate | 4 |
| Efectos, y canciones propias | 8, y 8 |
| Escenas en un combate | 1, en la última ronda |
| Nombre del combate | 53 letras. Las que llevan tilde cuentan por dos, y las japonesas por tres |
| Nombre de un archivo | 60 letras |
| Guion | 64 KB |
| Nivel de los enemigos | 20, el más alto que tiene el juego |

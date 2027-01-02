# Un combate desde cero

[In English](from-scratch.md) · [La guía](guia.md) · [Nombres de todo](names.md) · [Ejemplo](../examples/from-scratch)

Cómo traer a alguien que el juego no tiene, con su propio modelo, sus animaciones, sus sonidos, sus efectos, su forma de pelear, su escena, su canción y su sitio. Sigue a la [guía](guia.md): aquí está solo lo que ella no dice.

- [Qué necesitas](#qué-necesitas)
- [Los pasos](#los-pasos)
- [1. Un jefe que no sabe nada](#1-un-jefe-que-no-sabe-nada)
- [2. Abrirlo](#2-abrirlo)
- [3. Su modelo](#3-su-modelo)
- [4. Sus animaciones](#4-sus-animaciones)
- [5. Dónde se le puede dar, y dónde da él](#5-dónde-se-le-puede-dar-y-dónde-da-él)
- [6. Sus sonidos y su voz](#6-sus-sonidos-y-su-voz)
- [7. Sus efectos](#7-sus-efectos)
- [8. Cómo pelea](#8-cómo-pelea)
- [9. Su escena, su canción y su imagen](#9-su-escena-su-canción-y-su-imagen)
- [10. Su sitio](#10-su-sitio)
- [Qué es cada archivo](#qué-es-cada-archivo)
- [Enemigos desde cero](#enemigos-desde-cero)
- [Antes de publicarlo](#antes-de-publicarlo)

## Qué necesitas

| Para | |
|---|---|
| El combate, cómo pelea, su escena y sus efectos | Solo el editor, o FightKit |
| Sus texturas | Cualquier programa que guarde PNG |
| Su canción | Audacity, o ffmpeg |
| Su modelo y sus animaciones | Una herramienta que escriba los archivos de Birth by Sleep: **`.pmo`** para el modelo y **`.pam`** para las animaciones |
| Sus sonidos y voces | Una herramienta que escriba los `.scd` de la versión de PC |

FightKit pone esos archivos en su sitio, y comprueba que encajan entre ellos. **No** convierte en ellos un `.fbx`, un `.glb` ni un `.wav`: eso lo hacen las herramientas de modding del juego.

No hace falta hacerlo todo, ni en orden. Solo con texturas nuevas, un guion y efectos tuyos ya es otra persona.

## Los pasos

```
fightkit.py boss   <mod> "Void Knight" --like "Master Eraqus" --blank
fightkit.py unpack <mod> "Void Knight"
        ... pon tus archivos en pieces/void_knight ...
fightkit.py pack   <mod> "Void Knight"
fightkit.py finish <mod>
```

`<mod>` es la carpeta de tu mod, y `fightkit.py` está en la carpeta `fightkit` de este repositorio: `python fightkit/fightkit.py boss ...`. Antes tienes que haber dicho una vez [dónde están los archivos del juego](guia.md#jefes-enemigos-y-mapas-propios).

Ve paso a paso, y míralo en el juego después de cada uno. Si algo se rompe, sabrás qué ha sido.

## 1. Un jefe que no sabe nada

```
python fightkit/fightkit.py boss "C:\My mods\Void" "Void Knight" --like "Master Eraqus" --blank
```

Esto copia los archivos de Master Eraqus con un número tuyo, como `b16ex00` (el tuyo será otro), y lo deja sin guion. En `assets/fights/void_knight.lua` hay uno para empezar, que dice todo lo que hace: cómo está parado, cómo anda, lanza y golpea. De la forma de pelear de Master Eraqus no queda nada.

Escribe un combate con él y pruébalo antes de cambiar nada más:

```
name: The Void Knight
map: Arena
stars: 4
level: 15
round: Void Knight
script Void Knight: void_knight.lua
boss picture: The Unknown          # Hasta que tengas una suya.
```

`--like` también puede ser `"Master Xehanort"`. Elige el que tenga el cuerpo más parecido al tuyo: empiezas con su esqueleto, sus animaciones y la fuerza de sus ataques.

## 2. Abrirlo

```
python fightkit/fightkit.py unpack "C:\My mods\Void" "Void Knight"
```

En `pieces/void_knight` hay una carpeta por cada uno de sus archivos. La que acaba en `d` tiene casi todo:

```
b16ex00d/
   contents.txt            lo que tiene el archivo, en su orden
   b16ex00.pmo             su modelo
   b16ex00.pmo-0.dds       su primera textura HD, y -1, -2...
   b16ex0s.pmo             su sombra
   b16ex_000.pam           sus animaciones
   b16ex00.abc             dónde se le puede dar
   ...
```

`contents.txt` es una lista. Cada línea es un archivo de la carpeta, o algo del juego que se carga con él:

```
b16ex00.pmo
b16ex_000.pam
effect files: b_ex902
voice: vo0107
enemy sound: se0234
```

Cambia un archivo por el tuyo con el mismo nombre. Quita una línea y va sin eso; añade una y lo tiene. `b16ex00.fep at 337952` es un archivo de efectos, con el lugar de la imagen que sustituye su textura HD: déjalo así si no cambias el archivo.

Las palabras que cargan algo son `files`, `enemy files`, `script`, `effect files`, `enemy sound`, `weapon sound`, `sound` y `voice`.

Después vuelve a juntarlo:

```
python fightkit/fightkit.py pack "C:\My mods\Void" "Void Knight"
```

No escribe nada si falta algo o no es lo que dice su nombre. Lo que puede estar bien pero parece raro te lo dice con `look:`. Puedes hacerlo todas las veces que quieras: tus archivos se quedan en `pieces`, que no forma parte del mod que reciben los jugadores.

## 3. Su modelo

`b16ex00.pmo`, y `b16ex0s.pmo` para su sombra: uno sencillo, con el mismo esqueleto.

- **Huesos**: hasta 110. Lo que sujeta su arma es uno más, y el arma puede ser parte del modelo.
- **Texturas**: el `.pmo` lleva dentro unas pequeñas, y a su lado hay una HD para cada una, en su orden: `b16ex00.pmo-0`, `-1`... Pon un PNG (`b16ex00.pmo-0.png`) o un `.dds`. Si están los dos, se usa el PNG. Los lados de un PNG se llevan a la potencia de dos más cercana, hasta 1024, que es lo que miden las más grandes del juego.
- Si tu modelo tiene otra cantidad de texturas, tiene que haber esas, y ninguna más.
- **Ojos**: `b16ex00.txa` mueve las texturas del que copiaste. Si las tuyas no se llaman igual, quita su línea. La mayoría de los jefes no lo tiene.

Los archivos con los que empieza buscan algunos huesos por su nombre. Si los tuyos se llaman igual, todo sigue funcionando:

| Copiado de | Huesos que buscan sus archivos |
|---|---|
| Master Eraqus | `Root` (el suelo bajo sus pies), `center`, `koshi` (cadera), `hara` (vientre), `mune` (pecho), `atama` (cabeza), `Z_00` (su llave espada) |
| Master Xehanort | `Root`, `center`, `koshi`, `hara`, `mune`, `atama`, `L_te` (mano izquierda), `L_buki` y `R_buki` (lo que sujeta cada mano) |

`pack` te avisa si falta alguno de donde se le puede dar o de sus golpes.

## 4. Sus animaciones

Están todas en `b16ex_000.pam`, cada una con un nombre de tres cifras. Están hechas para un esqueleto: con otra cantidad de huesos, necesita otras nuevas. `pack` te dice cuáles no encajan.

Algunas las pide el juego por su cuenta, así que tienen que estar, con estos nombres:

| | |
|---|---|
| `200`, `202` | Un golpe flojo |
| `220`, `222` | Uno fuerte. Copiado de Eraqus, también `221` y `223` |
| `230`, `231` | Caer, y levantarse |
| `400` | Una más que los dos tienen en esa misma lista |

Las demás son tuyas, con cualquier otro número de tres cifras. En su guion les pones nombre; `idle` y `walk` son las dos que usa él solo entre movimientos:

```lua
boss.motions.idle = "010"
boss.motions.walk = "030"
boss.motions.slash = "300"
boss.motions.cast = "310"
```

La mayoría va a 30 fotogramas por segundo, y `me:wait_frame(18)` cuenta los de la animación. En el editor están todas para verlas, con cuántos tiene cada una.

## 5. Dónde se le puede dar, y dónde da él

**Dónde se le puede dar** es `b16ex00.abc`: unas formas sobre dos de sus huesos. Con los nombres de [la tabla de arriba](#3-su-modelo) sirve para cualquiera de un tamaño parecido.

**Dónde da él** se hace de dos maneras:

- `b16ex00.aac` hace que una animación golpee sola: en qué fotogramas, en qué hueso y hasta dónde. Va por el número de la animación, así que solo sirve si las tuyas golpean en el mismo momento. Si no, quita su línea de `contents.txt`.
- En su guion, que es la fácil. Tú eliges el fotograma, y lo ves:

  ```lua
  boss.move("Slash", function(me)
      me:walk_to_player{ speed = 6, stop_at = 2, seconds = 2 }
      me:play("slash")
      me:wait_frame(18)
      me:shoot{ look = "slash", attack = 2, speed = 0, forward = 1.5, size = 1.5, seconds = 0.2, walls = false }
      me:wait_animation()
  end)
  ```

  Para varios golpes en una animación, un `me:wait_frame` y un `me:shoot` para cada uno.

### Cuánto daño hace cada ataque

`attack` es una fila de una lista que está en su `.epd`, que viene del que copiaste. Cada fila tiene su fuerza, respecto a las demás:

| `attack` | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 |
|---|---|---|---|---|---|---|---|---|---|---|
| De Master Eraqus | 1 | 2 | 1 | 1.5 | 1 | 1.5 | 2.5 | 1.5 | | |
| De Master Xehanort | | 1 | 1.5 | 1.5 | 2 | 1 | 2 | 2 | 1 | 2.5 |

No uses uno que no esté. El nivel del combate los hace más fuertes a todos, y su vida la dice `boss.health` en el guion.

## 6. Sus sonidos y su voz

Un sonido es uno de un banco, y un banco es un archivo `.scd`. Para tener los tuyos:

1. Pon el archivo en tu mod, con un número que no use nadie:

   | | |
   |---|---|
   | Sonidos | `assets/sound/win/se/act/se0495.win32.scd`: del 0495 al 0499, o del 0559 al 0600 |
   | Voces | `assets/sound/win/voice/en/battle/vo0197.win32.scd`: del 0197 en adelante |

2. En `contents.txt`, una línea que lo cargue con él: `sound: se0495`, o `voice: vo0197`.
3. En su guion, `me:sound(495 * 1024 + 2)` es el sonido 2 del banco 495. Para la voz, `boss.voices = 197` y luego `me:voice(2)`.

**No pongas un banco con un número del juego.** Cambiaría esos sonidos en todo el juego, a todo el que instale tu mod.

Los sonidos de sus animaciones, también sus pasos, están en `b16ex_000.seb`. Van por el número de la animación y su fotograma. Si las tuyas son otras, quita su línea y hazlos sonar desde el guion.

## 7. Sus efectos

Los más fáciles, y los que puedes ver mientras los haces, son los de la [guía](guia.md#efectos): capas de PNG. Sirven como aspecto de un disparo (`look`), de donde da (`hit_look`), en uno de sus huesos (`me:own_effect("aura", { on = "center", stays = true })`) y en su escena.

Los del que copiaste siguen ahí, en `b16ex00.fep` y `b16ex00.ese`. Puedes usarlos con `me:effect` y con `effect = "..."`. `b16ex_000.ead` los lanza con cada animación: quita su línea si no van con las tuyas. Si quitas los tres, quita de su guion los `boss.shots` que los usan.

## 8. Cómo pelea

Todo lo que dice la guía sobre los [guiones](guia.md#guiones-cómo-pelea-un-jefe) le sirve, y hay tres cosas más que son cosa tuya:

- Solo tiene los movimientos que escribas. `boss.phase` no puede nombrar otros.
- Entre movimientos se gira hacia el jugador y, si está más lejos de `boss.keeps_at`, va hacia él a `boss.walk_speed`. Con `boss.walk_speed = 0` espera donde está.
- Sin `boss.rest`, espera dos segundos entre movimientos.

Si ya conoces los guiones del propio juego, puedes escribir su clase entera, en `assets/lua/b16ex00.lub`, como texto o compilada. Si además sabe llevar a todos los jugadores a la vez por su cuenta, su clase dice `plays_online = true` y nada de lo de arriba la toca. Esto es para quien sabe lo que hace: es mucho más trabajo, y para lo demás no hace falta.

## 9. Su escena, su canción y su imagen

Como para cualquiera: un [`.scene`](guia.md#escenas-cómo-entra-un-jefe), [un archivo Ogg Vorbis](guia.md#canciones) y [un PNG](guia.md#imágenes). No tiene escena propia, así que sin una está ahí cuando empieza la ronda. En su escena puede hacer cualquiera de sus animaciones, por los nombres de su guion: `60 plays slash`.

## 10. Su sitio

```
python fightkit/fightkit.py map    "C:\My mods\Void" "The Void" --like "Skull Rock"
python fightkit/fightkit.py unpack "C:\My mods\Void" "The Void"
```

Cambiar sus texturas es igual que con un jefe. Para un sitio hecho por ti:

| | |
|---|---|
| `vs_63.pmp` | Lo que se ve: el modelo, con sus texturas |
| `vs_63a.bcd` | Lo que se toca: el suelo y los muros. Tienen que estar donde los enseña el modelo |
| `vs_63.pvd` | Hasta dónde se ve, y la niebla |
| `vs63.env`, `vs_63.mss` | Cosas pequeñas del mapa que puedes dejar como están |
| `vs63ex-btl.ptx`, `vs63-b01_.olo`... | Dónde aparecen los enemigos y los jugadores. Los escriben `--center`, `--radius` y `--height` de `map` |

Las cámaras y los personajes van por donde les deja el `.bcd`, así que ciérralo por todas partes y que nadie pueda salirse.

## Qué es cada archivo

De un jefe. Todos llevan delante el nombre de sus archivos, como `b16ex00`:

| Archivo | Qué es | ¿Puede ir sin él? |
|---|---|---|
| `b16ex00.pmo` | Su modelo | No |
| `b16ex0s.pmo` | Su sombra | Mejor no |
| `b16ex_000.pam` | Sus animaciones | No |
| `b16ex00.abc` | Dónde se le puede dar | No: nadie podría darle |
| `b16ex00.epd` | Su vida, y la fuerza de sus ataques | No |
| `b16ex00.aac` | Qué animaciones golpean, y dónde | Sí, si lo hace su guion |
| `b16ex_000.seb` | Los sonidos de sus animaciones | Sí |
| `b16ex_000.ead` | Los efectos de sus animaciones | Sí |
| `b16ex00.fep`, `b16ex00.ese` | Los efectos del juego que tiene | Sí, si nada los usa |
| `b16ex00.bsd` | Lo que se ve cuando se quema, se congela o queda aturdido | Sí |
| `b16ex00.txa` | Texturas que se mueven: sus ojos | Sí |

Los que dicen *Sí* faltan también en varios jefes del juego. Los `.pmo`, `.pam`, `.abc`, `.epd`, `.aac` y los demás son archivos binarios: en la mayoría de los combates solo cambias los primeros.

## Enemigos desde cero

`unpack` y `pack` hacen lo mismo con un enemigo (`fightkit.py enemy`), y sus archivos son los mismos. Su forma de pelear es un archivo Lua del juego, `assets/lua/m61ex00.lub`: un enemigo no admite la línea `script`. Para escribir cómo pelea alguien, haz un jefe, que también puede salir en cualquier ronda, con otros, y más de una vez.

## Antes de publicarlo

- Pruébalo con otro jugador, como anfitrión y como invitado.
- En una consola también, si puedes, con un gestor de mods: trae archivos propios.
- No publiques `pieces`: a los jugadores no les hace falta.
- Si el modelo, la música o las voces son de otro juego o de otra persona, necesitas su permiso. Di en la descripción de quién es cada cosa.
- Los archivos que vienen del que copiaste son del juego. Deja en tu mod solo los que use.

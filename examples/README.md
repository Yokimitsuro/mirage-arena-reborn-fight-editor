# Examples

Copy one of these folders to another place, change what you like and [finish it](../docs/guide.md#finishing-installing-and-publishing):

```
python fightkit/fightkit.py finish "C:\My mods\first-fight"
```

Or open your copy with the editor. None of them has files of the game.

*Copia una de estas carpetas a otro sitio, cambia lo que quieras y termínala: [la guía](../docs/guia.md#terminar-instalar-y-publicar) lo explica en español. También puedes abrir tu copia con el editor. Ninguna lleva archivos del juego.*

| | |
|---|---|
| [first-fight](first-fight/assets/fights) | Only a text: three rounds, two places and a song. *Solo un texto: tres rondas, dos sitios y una canción.* |
| [own-way](own-way/assets/fights) | A boss of the story who comes in and fights in another way. *Un jefe de la historia que entra y pelea de otra manera.* |
| [own-effects](own-effects/assets/fights) | Effects made of a PNG: on him, in his shots and on the walls. *Efectos hechos con un PNG: en él, en sus disparos y en los muros.* |
| [from-scratch](from-scratch/assets/fights) | A boss whom the game does not have: how he fights, ready for your model. *Un jefe que el juego no tiene: cómo pelea, listo para tu modelo.* |

The last one needs the game's files. With your copy in `C:\My mods\from-scratch`, before `finish`:

*La última necesita los archivos del juego. Con tu copia en `C:\My mods\from-scratch`, antes de `finish`:*

```
python fightkit/fightkit.py setup --data "D:\bbs" --game "C:\...\KINGDOM HEARTS -HD 1.5+2.5 ReMIX-\Image\dt"
python fightkit/fightkit.py boss "C:\My mods\from-scratch" "Void Knight" --like "Master Eraqus" --blank
```

He looks like the one he is copied from until you [put your model in his place](../docs/from-scratch.md#2-taking-him-apart). *Se parece al copiado hasta que [pongas tu modelo en su lugar](../docs/desde-cero.md#2-abrirlo).*

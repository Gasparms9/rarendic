# Rarèndic — La Travessa

Joc de lèxic en català. Cada paraula té una raresa (Habitual, Sorprenent, Excepcional, Rarèndic) i, com més rara és, més lluny arribes.

## La Travessa

L'enxaneta avança cap a la dreta muntat en un **caga tió**, sortint de Barcelona per fer la volta al món. Cada resposta correcta fa avançar el tió per la ruta amb una seqüència èpica que creix amb la raresa: **anticipació** (s'ajup, la pols s'aspira cap als peus), **llançament** (hit-stop, ona expansiva, flaix, aberració cromàtica, i el tió **caga** regals cap enrere com l'escapament d'un coet), **esprint** (línies de velocitat en tres capes, imatges fantasma, guspires, cinta de senyera, fons amb rastre) i **frenada** (derrapada, squash & stretch, i als Rarèndic focs artificials, càmera lenta i bloom).

La ruta surt de Catalunya (Barcelona, Sagrada Família, Montserrat) i fa la volta al món: París, Roma, Giza, el Taj Mahal, la Gran Muralla, el Fuji i Nova York. El cel canvia amb els quilòmetres: alba, dia, hora daurada, capvespre i nit estelada.

Les fites del món es dibuixen per codi amb `tools/make-world.js`. Compte: les eines antigues (`make-art.js`, `make-buildings.js`, `places-to-pixels.js`, `gba-remap.js`) escriuen els mateixos `art/lm*.png`; si les fas servir, torna a executar `make-world.js` després.

## Enquadrament
L'escena és 4:5 al mòbil vertical i 16:9 a l'escriptori (fins a 1100 px), amb el HUD a dalt i la pregunta/resposta a sota. La resolució interna es fixa per alçada (~216 px), així que el món sempre es veu proporcionat. El shake retalla un buffer, sense vores buides, i `prefers-reduced-motion` desactiva shake, flaix, hit-stop, càmera lenta i partícules massives.

## VFX i animació
- **Personatges**: tió amb cicle de marxa de 4 tempos (peus clavats al terra, cos més baix al contacte i més alt al pas), squash & stretch, cara amb expressions i parpelleig, borla i faldilla amb física de molla, enxaneta que saluda i s'inclina, bandera amb cordes verlet; gegants que giren, castell que es munta pis a pis, drac amb ales en perspectiva i alè de foc.
- **Fons**: raigs de llum a l'alba i al capvespre, núvols il·luminats pel sol, boira animada, pobles llunyans amb finestres que s'encenen, aigua a Mont-rebei i Aigüestortes, pètals, fulles, neu amb vent, cuques de llum, aurora, estels fugaços i bloom en llums registrades.

## Preguntes
Cada partida té 10 preguntes: 4 de llista (respostes tancades dins index.html i sinonims.js), 2 de món (mon.js, països i capitals de Wikidata, CC0, `tools/make-mon.js`) i 4 de regla (regles.js), que es comproven per codi contra lexic.js (dades de Softcatalà) i treuen la raresa de la freqüència real. Es regenera amb `node tools/make-lexicon.js <carpeta amb diccionari.txt i lemmas.txt>`.

Les preguntes de sinònims (sinonims.js) surten de [sinonims-cat](https://github.com/Softcatala/sinonims-cat) de Softcatalà (dades CC BY 4.0) amb `tools/make-sinonims.js`.

## Passaport
Segells de cada parada, 20 assoliments, rècord i Repte del dia (assoliments.js, desat al navegador).

## Comodins i proves
Una pista i +15 s per partida. `node tools/test.js` comprova totes les preguntes sense navegador.

## Com es juga

Obre `index.html` en un navegador. No cal compilar ni instal·lar res: web estàtica sense build ni dependències.

- **10 rondes**, 30 segons per respondre.
- Si falles, pots tornar-ho a provar mentre quedi temps.
- Com més rara és la paraula, més lluny arribes.
- Al final, veus els quilòmetres recorreguts i l'última fita superada.
- El botó de la cantonada superior dreta activa o silencia el so.

## Crèdits

Les llistes de paraules s'han revisat amb el diccionari ortogràfic de Softcatalà (Jaume Ortolà), doble llicència GPL 2 / LGPL 2.1 (vegeu `LLICENCIA-diccionari.txt`).

Els gràfics són pixel-art procedural (sprites de mapa de píxels dibuixats a mà, paleta de rampes de cinc tons) i el so és chiptune sintetitzat amb WebAudio.

## Art de les fites
Els sprites de les deu fites (`art/lm*.png`) són fotos amb llicència lliure de Wikimedia Commons passades a píxels amb [codixel](https://github.com/mankidev/codixel) (MIT). Autors i llicències a [`art/CREDITS.md`](art/CREDITS.md). Algunes fotos són CC BY-SA: els sprites que en deriven comparteixen aquesta llicència. Es poden regenerar amb `tools/fetch-places.js` i `tools/places-to-pixels.js`. La Barceloneta ja no hi és.

## Eines (`tools/`)
Totes fan servir [codixel](https://github.com/mankidev/codixel) (MIT); indica'n la carpeta amb `CODIXEL=<carpeta>`.
- `make-art.js`: massissos (Montserrat, Pica d'Estats, Siurana, Aigüestortes) i el congost de Mont-rebei amb perspectiva (`ONLY=montrebei` per regenerar-ne només un).
- `make-trees.js`: roure, pollancre, olivera, pi i avet (3 mides x estiu/tardor/nevat) a `art/trees/` amb `P.branchTree`, `P.conifer` i `P.hueRamp`.
- `places-to-pixels.js`, `fetch-places.js`, `anim-refs/`: sprites de les fites i de les animacions catalanes (gegants, castell, drac).

## Aspecte i moviment «GBA»
Animació a cels (tió, enxaneta, senyera, gegants, drac) precuinades una vegada i mostrades a un rellotge de 12 fps; efectes fets de petits sprites (pols, ona expansiva, impacte, espurnes, regals que giren), flaix i shake per fotogrames, hit-stop de tota l'escena, càmera d'esprint amb creuer constant, cel en bandes planes i sprites sense dither. `tools/gba-clean.js` requantitza les fites i les animacions (14-16 colors, sense dither).

## Escena per capes (ronda 3)
Resolució interna de 160 px d'alçada (com la GBA). Capes, de darrere cap endavant, amb paleta i desplaçament enter propis: cel en bandes, núvols (5 cels), cims, turons B i A (bosquets, vinyes, terrasses, masies) amb les fites sobre un mont de terra, prat, capa propera (bardisses, marges de pedra seca, oliveres, tanques, pobles), plaça amb garlandes, gent i gegants/castell, camí empedrat amb fites kilomètriques i rètols, heroi, i un primer pla (parallax 1,4) en silueta fosca. El temps del dia són 5 paletes (alba, dia, hora daurada, capvespre, nit) que canvien a salts. Mont-rebei és una gorja amb un pont penjat sobre el riu.
Art: `tools/make-art.js` (roques), `tools/make-buildings.js` (Sagrada, Poblet, Seu Vella) i `tools/gba-remap.js` (una sola paleta, vora fosca, perspectiva atmosfèrica, mida màxima 0,45 H; gegants i castell a mida humana). Ordre: make-art (ONLY=...), make-buildings, gba-remap.

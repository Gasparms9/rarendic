# Rarèndic — La Travessa

Joc de lèxic en català. Cada paraula té una raresa (Habitual, Sorprenent, Excepcional, Rarèndic) i, com més rara és, més lluny arribes.

## La Travessa

L'enxaneta avança cap a la dreta muntat en un **caga tió**, de la platja de la Barceloneta fins a la Vall d'Aran. Cada resposta correcta fa avançar el tió per la ruta — i, de passada, el tió **caga** regals: caramels blaus, neules vermelles, regals liles o una pluja daurada d'estrelles i focs artificials, segons la raresa.

El camí travessa deu fites de Catalunya (Barceloneta, Sagrada Família, Montserrat, Poblet, Siurana, Seu Vella de Lleida, Congost de Mont-rebei, Aigüestortes, Pica d'Estats i la Vall d'Aran), i el cel canvia amb els quilòmetres: alba, dia, hora daurada, capvespre i nit estelada amb aurores quan t'acostes a la meta.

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
Els sprites de les deu fites (`art/lm*.png`) són fotos amb llicència lliure de Wikimedia Commons passades a píxels amb [codixel](https://github.com/mankidev/codixel) (MIT). Autors i llicències a [`art/CREDITS.md`](art/CREDITS.md). Algunes fotos són CC BY-SA: els sprites que en deriven comparteixen aquesta llicència. Es poden regenerar amb `tools/fetch-places.js` i `tools/places-to-pixels.js`.

# Brillenpas

Pas brillen op ware grootte op je eigen gezicht. Plak de link van een bril; de tool haalt de foto en de maten van de pagina.

## Starten

Nodig: [Node.js](https://nodejs.org) 20 of nieuwer.

```
cd brillenpas
npm install
npm start
```

Open daarna http://localhost:5178. De eerste keer wordt het gezichtsmodel (±4 MB) gedownload.
Je camerabeeld blijft in je browser. Alleen de productpagina en de foto's daarvan worden opgehaald.

## Gebruik

1. **Jouw maat.** Vul je pupilafstand (PD) in, of meet ze met een bankkaart. Zonder dat wordt ze geschat.
2. **Bril toevoegen.** Plak een link. Controleer in het venster dat de blauwe kaders precies rond de glazen liggen.
3. **Passen.** Schuif de bril op de juiste hoogte en bewaar beelden om te vergelijken.

Getest in december 2026: Ochis en Ace & Tate geven foto's en maten door. Ray-Ban en Zalando weigeren automatische bezoekers.
Bij bleke of doorzichtige monturen kies je best zelf de rechte voorfoto in het venster.

Weigert een webshop automatische bezoekers, of staan er geen maten op de pagina? Kies "Zelf een foto en maten ingeven".
De maat staat meestal in de poot, bijvoorbeeld `52-18-145`: glasbreedte, brug, pootlengte.

## Hoe klopt de grootte?

- De foto wordt geschaald op glasbreedte + brug: dat is de afstand tussen de midden van beide glazen.
  Vermeldt de winkel geen glasbreedte (zoals Ochis), dan telt de totale breedte van het montuur.
- Je gezicht wordt geschaald op je pupilafstand, met correctie voor de blik naar de camera en voor de 13 mm tussen bril en oog.

| Bron van je maat | Verwachte afwijking |
| --- | --- |
| PD van je voorschrift | ±1-2% |
| Bankkaart | ±2% |
| Automatisch (iris) | ±5%, dus tot ±7 mm op een montuur van 140 mm |

Dit zijn schattingen op basis van de meetkunde, geen gemeten resultaten op een groep mensen.

Beperkingen: de bril is een licht gebogen foto, geen 3D-model. Recht van voren is het nauwkeurigst; de poten zijn een
benadering. Randloze en doorzichtige monturen hebben vaak wat hulp nodig bij de kaders. Bestel nooit glazen op basis van deze PD.

## Testen

`npm test`

## Op je telefoon

`npm run build:online` maakt `dist/`: een versie zonder server, met de brillen uit `presets/` vooraf ingeladen.
Productlinks ophalen kan daar niet; een nieuwe bril voeg je toe in `presets/presets.json` (foto, maten en glaskaders).
De productfoto's zijn van Ochis, Vinylize, Herrlicht en Ace & Tate; enkel voor eigen gebruik.

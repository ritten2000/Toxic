# TV Cast – prototype

Zet het hele scherm van je iPhone, met geluid, op een Chromecast. Geen server: alles gaat rechtstreeks over je wifi.

- `ios/App` – kiest de Chromecast en toont de knop om de uitzending te starten.
- `ios/Broadcast` – neemt het scherm op en stuurt het door. Draait los van de app, dus je kunt naar elke andere app gaan.
- `ios/CastProtocol` – de taal van de Chromecast (Cast v2). Tests: `swift test`.
- `receiver/` – de pagina die op de Chromecast draait.

De extensie praat zelf met de Chromecast, zonder Googles Cast SDK. Dat protocol is niet officieel gedocumenteerd: Google kan het wijzigen.

## Installeren zonder Mac

Je hebt een Windows-pc met een usb-kabel nodig.

1. **Ontvanger online zetten.** Voeg deze branch samen met `main`. Daarna staat de pagina op `https://ritten2000.github.io/Toxic/cast/receiver/`.
2. **Ontvanger registreren.** Maak een account op <https://cast.google.com/publish> (eenmalig ongeveer $5). Kies *Add new application* → *Custom Receiver* en vul het adres hierboven in. Je krijgt een App-ID van 8 tekens.
3. **Chromecast registreren.** Kies daar ook *Add new device* en vul het serienummer in. Wacht ongeveer 15 minuten en herstart de Chromecast.
4. **App-ID invullen** in `ios/Config.xcconfig` (kan op github.com). GitHub bouwt de app dan opnieuw.
5. **App downloaden.** Open op GitHub *Actions* → *TV Cast (iPhone)* → de nieuwste run → *Artifacts* → `TVCast`. Pak de zip uit: daarin zit `TVCast.ipa`.
6. **App op je iPhone zetten** met [Sideloadly](https://sideloadly.io) of [AltStore](https://altstore.io). Die ondertekent met je Apple-account; een apart, gratis account is het veiligst. Laat app-extensies behouden als het programma ernaar vraagt.
7. Zet op je iPhone *Instellingen → Privacy en beveiliging → Ontwikkelaarsmodus* aan en vertrouw je account bij *Algemeen → VPN- en apparaatbeheer*.

Met een gratis Apple-account werkt de app 7 dagen. Daarna installeer je hem opnieuw.

## Wat dit prototype moet uitwijzen

| Vraag | Waar je het ziet |
|---|---|
| Blijft de opname onder de geheugenlimiet van iOS? | “Laagste vrije geheugen” in de app; onder 5 MB is het krap |
| Blijft het beeld lopen als je naar een andere app gaat? | Speel 10 minuten iets in een andere app |
| Hoe groot is de vertraging? | Film een stopwatch op telefoon en tv samen |
| Loopt het geluid gelijk? | Speel een eigen video af |

## Bekende grenzen

- Netflix, Disney+ en andere beveiligde video blijven zwart.
- Beeld maximaal 1280 pixels aan de lange kant, 30 beelden per seconde.
- Valt de wifi weg, dan stopt de uitzending; er is nog geen herverbinding.
- De telefoon speelt het geluid ook zelf af; zet hem zachter.

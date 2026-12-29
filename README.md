# LeMeeLaPlace

[Wohnungssammlung öffnen](https://xripture.github.io/LeMeeLaPlace/) · [Neue Wohnungen vom 29.12.](https://xripture.github.io/LeMeeLaPlace/?vergleich=georgien-2026-12-29) · [Whirlpoolwannen im Bildvergleich](https://xripture.github.io/LeMeeLaPlace/?auswahl=whirlpool-2026-12-29&bilder=bad) · [Whirlpools und große Wannen vom 27.12.](https://xripture.github.io/LeMeeLaPlace/?vergleich=whirlpool-2026-12-27)

## Wohnungen finden

- [Gebäude und Gelände ansehen](docs/comparisons/georgien-2026-12-29.md) führt zu 37 Galerien und Projektseiten. Die Kürzel daneben öffnen die zugehörigen Wohnungen.
- Die Suche versteht Orte, Kennungen wie `SP-04` und Ausstattungsmerkmale. Mehrere gewählte Merkmale müssen alle zutreffen. Offene Angaben zählen bei gesetzter Grenze oder geforderter Ausstattung nicht als Treffer.
- Über **Suchlabels** öffnet ihr die datierten Auswahlen für Whirlpool, Wohnanlagen und Hotels, Luxus, Krtsanisi oder Jameels manuelle Funde. Die farbigen Labels auf den Karten sind anklickbar.
- **Badfotos zuerst** zeigt bei einem Wannenfilter das passende Foto direkt auf der Karte, sofern eines vorhanden ist. Die Bilder in der Galerie behalten ihre Reihenfolge. Fotos und Videos des Komplexes findet ihr unter **Gebäude & Gelände**.
- **Preis**, **Fläche** und **Zimmer** bieten eigene Bereiche. Unter **Alle Filter** stehen auch Schlafzimmer, Viertel, Portal, Gruppe, Bewertung und die detaillierte Ausstattung. Der Link der gefilterten Sammlung lässt sich teilen.
- Preise sind je Währung und Zeitraum gruppiert. Der Preisfilter kann günstigere Zweitangebote derselben Wohnung mit einbeziehen. Der angezeigte Betrag ist dann als Zweitangebot markiert. Vor einer Besichtigung Preise, Möblierung und Verfügbarkeit beim Anbieter klären.
- Wohnung anklicken, durch **Alle Bilder ansehen** scrollen und ein Bild für die Großansicht wählen. Schließen mit Escape, × oder einem Klick außerhalb. Der kopierte Wohnungslink öffnet direkt die Wohnung, etwa [SP-04](https://xripture.github.io/LeMeeLaPlace/?wohnung=tbilisi-kazbegi-ss-37542620).
- Zwei oder drei Wohnungen lassen sich nebeneinander vergleichen. Diese Auswahl gilt für den aktuellen Tab. Die Liste der Wohnungseinträge und die gemeinsamen Bewertungen bleiben davon unabhängig.
- Der Filter für große Whirlpools schließt breite Düsenwannen ein. Zwei Kopfstützen sind ein Hinweis auf die Größe. Maße und Sitzplätze sind nur dann bestätigt, wenn dies ausdrücklich angegeben ist.

## Gemeinsam entscheiden

Über **Anmelden** oben rechts das eigene Profil auswählen. Auf das Herz tippen und **Gefällt mir sehr**, **Mittelmäßig** oder **Gefällt mir nicht** wählen. Erst nach deiner eigenen Bewertung siehst du bei dieser Wohnung, ob und wie die andere Person abgestimmt hat. Das gilt für die Karte, die Detailansicht und den Vergleich. **Zurücksetzen** löscht nur deine Stimme und verdeckt die andere wieder. Über **Profil wechseln** können beide dasselbe Gerät verwenden.

Der Filter **Bewertung** zeigt zum Beispiel [gemeinsame Favoriten](https://xripture.github.io/LeMeeLaPlace/?mood=love), [unterschiedliche Stimmen](https://xripture.github.io/LeMeeLaPlace/?mood=different) oder [Wohnungen, die ich noch bewerten kann](https://xripture.github.io/LeMeeLaPlace/?mood=todo). Unter **Alle Filter** lässt sich die Auswahl für Jameel und Leonora einzeln einstellen. Filter und Trefferzahlen berücksichtigen nur sichtbare Stimmen. **Zweite Stimme offen** zeigt Wohnungen, die du schon bewertet hast und bei denen die andere Person noch nicht abgestimmt hat. Kommentare und Reaktionen bleiben unabhängig von der Bewertung sichtbar.

Der getrennte [Bewertungsdienst](https://lemeelaplace-feedback.jrossow69129.chatgpt.site/feedback) prüft das Passwort und speichert die gemeinsamen Daten. Die Website fragt bei aktivem Tab regelmäßig Änderungen ab. Die Sitzung wird auf dem Gerät gespeichert und lässt sich über das Profil beenden. Die alten GitHub Discussions bleiben als separates Archiv erhalten. Die Website lädt sie nicht mehr.

Website, Fotos und Repository sind öffentlich. Der Zugang zu den Bewertungen bietet nur einen einfachen Schutz. Keine vertraulichen Informationen, persönlichen Kontaktdaten oder Zugangsdaten einstellen. Passwörter und Sitzungsschlüssel gehören weder in die Dateien noch in die URL.

## Eine Wohnung hinzufügen

**Hinzufügen** erstellt aus Anzeigenlink und Notiz einen Auftrag zum Kopieren. Diesen an einen Chat mit Schreibzugriff auf das Repository schicken. Den Rechercheablauf und das Datenformat erklären [AGENTS.md](AGENTS.md) und [docs/DATA_FORMAT.md](docs/DATA_FORMAT.md).

Die Sammlung kommt aus `data/listings.json`. Anzeigenbilder liegen in `assets/wohnungen/<id>/`, Umgebungsbilder im Unterordner `umgebung/`. Veröffentlichte IDs bleiben für Verlinkung und Kommentare unverändert. Die interaktive Google-Maps-Ansicht lädt beim Scrollen externe Inhalte von Google. Standortgenauigkeit, Prüfdatum, Quellen und offene Fragen stehen in der Detailansicht.

Anzeigen und Preise können sich nach der Prüfung ändern. Bildnachweise und bekannte Nutzungsgrundlagen stehen bei den Fotos im Datensatz. Der Auftrag zur Archivierung ist kein Nachweis einer Freigabe durch Rechteinhaber. Originaltexte nur bei belegter Erlaubnis übernehmen. Unsichere oder fehlende Angaben kennzeichnen.

## Entwicklung

Statisches HTML, CSS und ES-Module ohne Build. Für lokale Prüfungen ab Node.js 22

```sh
node scripts/validate.mjs
node --test tests/model.test.mjs
node scripts/serve.mjs
```

[Lokale Vorschau](http://127.0.0.1:4173/). Mit `node scripts/serve.mjs --fixture` erscheinen ausschließlich fiktive Testdaten. Die lokale Website verwendet für Feedback den relativen Pfad `/feedback`. Der statische Vorschau-Server enthält diesen Dienst nicht und greift dadurch nicht auf gemeinsame Bewertungen zu.

GitHub Pages veröffentlicht das Stammverzeichnis von `main` mit `.nojekyll`. Bei Änderungen an CSS oder JavaScript alle Versionsparameter der Importe und in `index.html` zusammen aktualisieren. Die Schrift DM Sans wird lokal geladen. Siehe [SIL Open Font License](assets/dm-sans-OFL.txt).

# LeMeeLaPlace

Unsere gemeinsame Wohnungssammlung: entdecken, vergleichen und zusammen entscheiden.

**Website:** https://xripture.github.io/LeMeeLaPlace/

## Eine Wohnung hinzufügen

Dem Chat mit Schreibzugriff auf dieses Repository den Anzeigenlink schicken:

> Bitte füge diese Wohnung zu LeMeeLaPlace hinzu: [Link]. Lies zuerst AGENTS.md und docs/DATA_FORMAT.md.

ChatGPT/Codex und Claude Code können dasselbe Datenformat bearbeiten. Die jeweilige Verbindung benötigt Schreibzugriff; eine reine Wissens-/Leseintegration reicht zum Veröffentlichen nicht. Claude ist durch die Erstellung dieses Repositories noch nicht verbunden.

Die Website lädt `data/listings.json`. Verwendbare Bilder werden unter `assets/wohnungen/<id>/` gespeichert, Bilder der Gegend im Unterordner `umgebung/`. Alle zugänglichen Anzeigenfotos werden mit Quellen- und Nutzungshinweisen archiviert. Jede Wohnung erhält zusätzlich eine geprüfte, realistische Google-Maps-Satellitenansicht oder Street View, die direkt in der Detailseite verschoben und vergrößert werden kann und per Tastatur erreichbar bleibt. Ein separater Link öffnet den zugehörigen Gebäudepin bzw. die bekannte Adresse in einem neuen Tab; ungenaue Standorte und nicht verfügbare Ansichten werden ausdrücklich markiert. Die Google-Einbettung lädt beim Scrollen Inhalte von Google; deren Bildnachweise bleiben sichtbar.

## Funktionen

- Suche nach Kennung, Ort oder Ausstattung; Länder-, Orts-, Vergleichsgruppen- und Statusfilter. Sortierung nach Datum, Fläche oder Preis (nach Währung und Zeitraum gruppiert).
- Sichtbare Kennungen pro Recherchevergleich (z.B. `BG-01` und `GE-01`) und teilbare Gruppenlinks über `?vergleich=<gruppen-id>#sammlung`. Die dauerhaften Wohnungs-IDs und Kommentarzuordnungen bleiben unabhängig davon erhalten.
- Eigene Detailansicht und teilbarer Link für jede Wohnung, Galerie, Quellen, Informationen zur Gegend und offene Fragen.
- Vergleich von bis zu drei Wohnungen. Die Auswahl ist sitzungslokal; sie ist keine gemeinsame Merkliste.
- Gemeinsame Kommentare und Reaktionen über giscus/GitHub Discussions. Eigener GitHub-Login pro Person; Laden erst beim Öffnen der Kommentare.
- „Wohnung hinzufügen“ erstellt einen kopierbaren Chat-Auftrag; es ist kein automatischer Importdienst.
- Gemeinsame Favoriten und Statusänderungen durch Änderung des Datensatzes über den Chat.

## Entwicklung und Veröffentlichung

Keine Dependencies, kein Build, keine API-Schlüssel. Node.js 22+ nur für lokale Prüfung:

```sh
node scripts/validate.mjs
node --test tests/model.test.mjs
node scripts/serve.mjs
```

Danach http://127.0.0.1:4173 öffnen. Mit `node scripts/serve.mjs --fixture` werden ausschließlich lokal fiktive Testdaten eingeblendet.

GitHub Pages veröffentlicht `main` aus dem Stammverzeichnis. `.nojekyll` verhindert eine Jekyll-Verarbeitung. Ein Commit auf `main` aktualisiert die Website; die Veröffentlichung kann einige Minuten brauchen.

## Feedback und Öffentlichkeit

giscus ist auf **dieses eine Repository** begrenzt. Berechtigungen: Metadaten lesen, Discussions lesen/schreiben. Kategorie `Announcements`, pro Wohnung ein stabiler `specific`-Schlüssel. Keine persönlichen GitHub-Tokens in der Website.

Website, Repository, Bilder und Kommentare sind öffentlich. `noindex` bittet Suchmaschinen um Nichtaufnahme, schützt aber keine Daten. Keine privaten Kontaktdaten, Zugangskennungen, Ausweise oder vertraulichen Unterlagen hochladen. Nicht nur ihr beide, sondern auch andere angemeldete GitHub-Nutzer können kommentieren; Moderation erfolgt in GitHub Discussions.

## Inhalte und Grenzen

Quellen können verschwinden, Preise und Verfügbarkeit können sich ändern. Das Prüfdatum wird angezeigt. Keine erfundenen Angaben und keine ungeprüften Ortsbehauptungen. Bei übernommenen Inhalten die tatsächliche Nutzungsgrundlage dokumentieren und keine Lizenzen erfinden. Die Anzeigenfotos werden auf ausdrücklichen Nutzerauftrag archiviert; dieser Auftrag ist kein Nachweis einer Freigabe durch den Fotografen. Original-Volltexte nur mit passender Grundlage übernehmen. Wenn Übernahme oder Abruf nicht möglich sind: Quelle verlinken, eigenständig zusammenfassen und fehlende Inhalte kennzeichnen.

Fiktive Prüfdaten unter `tests/fixtures/` sind ausdrücklich keine Wohnungsangebote und werden von der Website nicht geladen.

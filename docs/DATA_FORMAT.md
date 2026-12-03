# Datenformat

`data/listings.json` ist die gemeinsame Quelle der Website:

```json
{"version": 1, "listings": []}
```

Jeder Eintrag folgt diesem Schema. Der vollständige, ausdrücklich fiktive Syntax-Test befindet sich unter `tests/fixtures/listings.json`; nicht als echte Anzeige übernehmen.

| Feld | Inhalt |
| --- | --- |
| `id` | Dauerhaft eindeutige ID aus Kleinbuchstaben, Ziffern und Bindestrichen; z.B. `sofia-lozenets-anbieter-12345`. Nie nachträglich ändern. |
| `title` | Prägnanter Titel, ohne unbelegte Werbeversprechen. |
| `city`, `country` | Tatsächlicher Ort und Land. |
| `district` | Optionaler Stadtteil. Unbekannt: Feld weglassen. |
| `type` | `rent` oder `buy`. |
| `status` | `new`, `favorite`, `viewing`, `rejected`, `unavailable`. |
| `addedAt`, `checkedAt` | ISO-Datum `YYYY-MM-DD`; Original-Speicherdatum und letztes Prüfdatum. |
| `price` | `{ "amount": 1200, "currency": "EUR", "period": "month", "note": "…" }`; Zahlenbeispiel ist fiktiv. Betrag unbekannt: `null`. Zeitraum `month` oder `total`. Bei Tages-/Wochenmiete zunächst nicht in eine erfundene Monatsmiete umrechnen. |
| `area`, `rooms` | Zahlen oder `null`, Fläche in m². Null ist nicht 0. |
| `source` | `{ "name": "Anbieter", "url": "https://…" }`. Kanonischer Anzeigenlink ohne Trackingparameter. |
| `summary` | Eigene kurze Zusammenfassung. |
| `description` | Optionaler ausführlicher eigener Text; Absätze mit `\n\n`. |
| `originalDescription` | Optionaler Originaltext nur bei erlaubter Übernahme; zusätzlich `originalDescriptionRights` dokumentieren. |
| `features` | Liste belegter Ausstattungsmerkmale. |
| `photos` | Liste der gespeicherten Wohnungsbilder, Format unten. Leer ist zulässig. |
| `neighborhood` | `{ "summary": "…", "highlights": [], "sources": [], "photos": [] }`. Nicht recherchiert ausdrücklich schreiben. Quellenformat `{ "title": "…", "url": "https://…" }`. |
| `openQuestions` | Liste offener Fragen, z.B. Nebenkosten, Mindestmietdauer, Haustiere. |
| `mapUrl` | Optionaler HTTPS-Kartenlink. Bei unbekannter Adresse nur Gegend zeigen. |

## Bildobjekt

```json
{
  "src": "assets/wohnungen/wohnungs-id/01.webp",
  "alt": "Sachliche Beschreibung des tatsächlichen Bildes",
  "caption": "Optionaler Bildtext",
  "sourceUrl": "https://quellseite.example/bild",
  "credit": "Name des Fotografen oder Rechteinhabers",
  "rights": "Konkrete Lizenz oder dokumentierte Zustimmung zur Veröffentlichung"
}
```

Die URL im Beispiel ist nur ein Platzhalter. Relative Pfade müssen innerhalb von `assets/` liegen; keine `..`-Segmente. Externe Bilder nur über HTTPS und mit dauerhafter erlaubter Einbettung; für ein verlässliches Archiv lokale Dateien bevorzugen. Große Bilder sinnvoll verkleinern, keine unnötigen Duplikate oder fremde Metadaten mit privaten Angaben übernehmen.

## Prüfung

`npm run validate` prüft Pflichtfelder, IDs, Zahlen, Quellen, Bildnachweise und lokale Dateipfade. `npm test` prüft Filter, Währungssortierung, Sicherheitsgrenzen und Kommentarzuordnung. Eine erfolgreiche technische Prüfung ersetzt keine sachliche Quellenprüfung.

Einträge nicht löschen, wenn sie vermietet/verkauft wurden: Status auf `unavailable`, Originalinformationen und Diskussion behalten. Jede Preisänderung mit Datum dokumentieren; keine stillen Währungsumrechnungen. Gleichzeitige Änderungen von zwei Agenten vor dem Push zusammenführen.

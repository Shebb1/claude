# Midnight Neon

Claude-Code-Theme (Mod). Folgt dem Hell/Dunkel-Modus des Systems.

- Tag: helle, natürliche Farben (warmes Papier, Ton-Orange)
- Abend: Mitternachtsblau/-lila mit Neon-Komplementärakzenten
- Panel „Halle 3“ (`/halle`): isometrische Fabrikhalle, in der Figuren live zeigen, was die Sitzung tut

## Installieren

```
/plugin install midnight-neon --marketplace Shebb1/claude
```

Aktualisieren, danach Claude Code neu starten:

```
claude plugin marketplace update shebb1-claude
claude plugin update midnight-neon@shebb1-claude
```

## Die Halle

Fünf Designs, alle mit Tag und Nacht:

- **Claude** (Standard): Claudes Blockfiguren mit `> <`-Augen
- **Claude Figuren**: Crew mit großen Köpfen am Laptop, Mütze, Kopfhörer oder Brille je Rolle
- **Schmiede**: vier Rüstungen in der Werkstatt, Fable gold mit Heiligenschein, Opus rot mit Umhang, Sonnet blau mit Umlaufbahn, Haiku grün
- **Sternkerne**: schwebende Sterne im Leitstand, je Modell eine andere Zahl von Umlaufbahnen
- **Literatur**: Fabelbuch, Bücherstapel, Tintenfass und Papierlaterne in der Bibliothek

In den letzten drei gibt es kein Laufband: Die Figuren holen den Auftrag in der Mitte ab, bearbeiten ihn, übergeben ihn persönlich und liefern ihn wieder ab.

Die ersten beiden stehen in einer warmen Holzwerkstatt mit Laufband.

Oben im Panel, im Kopf „Halle 3“ mit Status und Auftrag: Auswahl „Design“, „Größe“ (50–200 %) und Knopf Hell/Dunkel. Alle drei bleiben über Sitzungen hinweg gespeichert.

| Ereignis der Sitzung | In der Halle |
| --- | --- |
| Frage ohne Agenten | Paket fährt zur Station des Modells, das im Chat gewählt ist |
| Agent startet | Paket wird zum Playbook und fährt die Stationen in Reihenfolge ab, die Figur arbeitet (Ring, Nicken) |
| Agent beendet seinen Lauf | Station stempelt das Paket, Tafel hakt den Schritt ab |
| Turn endet | Paket rollt über das Band zurück in den Chat |

Im Terminal zeigt das Panel eine Textliste statt der Zeichnung.

Vorschau ohne Sitzung: `previews/halle-vorschau.html` im Browser öffnen. Die Seite spielt einen Beispielablauf mit beiden Designs ab.

Weiterentwickeln: siehe [ENTWICKLUNG.md](ENTWICKLUNG.md).

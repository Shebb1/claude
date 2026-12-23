# Entwicklung

Alles, was man für eine neue Version wissen muss.

## Dateien

| Datei | Inhalt |
| --- | --- |
| `.claude-plugin/plugin.json` | Name, Version, Verweis auf die Typen |
| `hooks/hooks.json` | lädt `register.tsx` |
| `hooks/register.tsx` | Theme-Farben, `/halle`, Ereignisse → Zustand, Panel |
| `hooks/scene.js` | zeichnet die Halle als SVG aus dem Zustand, Designs, Stationen |
| `hooks/forge.js` | zeichnet die 3D-Designs und ihre Bewegungen |
| `hooks/forge-assets.js` | je 3D-Design Raum (Tag/Nacht), Figuren und Positionen, erzeugt |
| `../3d-kit/` | Three.js-Quellen für Figur und Räume |
| `hooks/make-colors.js` | baut die Theme-Farben aus wenigen Ankerfarben |
| `hooks/halle.test.tsx` | Test für Panel, Design-Auswahl, Hell/Dunkel |
| `types/index.d.ts` | Typ des Zustands (`FloorState`) und der gespeicherten Werte |
| `previews/halle-vorschau.html` | eigenständige Demo, enthält eine Kopie von `scene.js` |
| `../.claude-plugin/marketplace.json` | Marktplatz `shebb1-claude` im Repo-Root |

## Wie es zusammenhängt

1. `register.tsx` hört auf `turn.start`, `agent.spawn` und `turn.complete` und schreibt den Zustand in das Atom `floor`.
2. Jede Änderung zeichnet das Panel neu: `renderScene(state, design, note, mode, now)` aus `scene.js` liefert das SVG.
3. Die Paketfahrt wird nur aus `movedAt` berechnet. Ein Neuzeichnen setzt die Fahrt dort fort, wo sie ist. Es gibt keinen Timer.
4. Zeichenreihenfolge: Band und Figuren hinter dem Band, dann das fahrende Paket, dann die übrigen Figuren. So fährt das Paket hinter den Figuren am Band entlang statt über ihre Köpfe.

Gespeicherte Werte (Atom und `$.store`, über Sitzungen): `design`, `mode` (`hell`/`dunkel`), `zoom`.
Ändert sich die Form eines Atoms, muss sein `shape` hochgezählt werden (aktuell `floor-7`, `design-1`, `zoom-1`, `mode-1`).

## Stationen

In `STATIONS` (`scene.js`). Jede Station hat eine feste Position, ein Modell, Hut und Gegenstand (`hat`, `hold`) für die Blockfiguren und ein `look` für die Crew-Figuren.

| # | Modell | Rolle | Crew-Look |
| --- | --- | --- | --- |
| 0 | Fable | plant den Auftrag | weiße Haare, runde Brille, Schnurrbart, Anzug |
| 1 | Opus | plant mit | Baskenmütze, Schal |
| 2 | Haiku | einfache Aufgaben | Kappe |
| 3 | Sonnet | erster Entwurf | Mütze, Kopfhörer |
| 4 | Opus | überarbeitet | eckige Brille, Kapuze |
| 5 | Fable | Sicherheit + Abnahme | Sonnenbrille, Kapuze |
| – | Orchestrator | verteilt | breiter Kopf, Sonnenbrille |

Eine einfache Frage geht an die Station des gewählten Modells (`HOME` in `register.tsx`). Sobald ein Agent startet, wird der Auftrag ein Playbook, und das Paket fährt die Stationen nur vorwärts ab.

## Designs

Ein Design ist ein Eintrag in `DESIGNS` (`scene.js`):

- `k`, `name`: Schlüssel und Anzeigename
- `fig.kind`: `clawd` (Blockfigur) oder `crew` (Figur mit großem Kopf)
- `col`: Farbe je Modell
- `night` / `day`: Palette pro Modus (Boden, Band, Wand, Tafel, Schilder)
- `paint(p, n)`: zeichnet Hintergrund, Boden und Overlay (Lampen, Vignette)

Der Standard steht in `DEFAULT_DESIGN`. Gibt es nur ein Design, blendet das Panel die Auswahl aus.

### 3D-Designs (Schmiede, Sternkerne, Literatur)

- `renderScene` gibt alle Designs, die in `FORGE` stehen, an `forge.js` weiter. Die sechs Stationen werden dort auf vier Figuren abgebildet (`OF`), der Orchestrator fehlt.
- `lead` im Zustand merkt sich das im Chat gewählte Modell.
- `route` ist die Warteschlange der Übergaben. Jede spielt ganz ab, die nächste startet erst danach (`addLeg`):
  - `fetch`: das gewählte Modell holt den Auftrag am Amboss
  - `pass`: wer fertig ist, übergibt an das nächste Modell
  - `share`: arbeiten andere noch, verteilt das gewählte Modell den nächsten Teil
  - `done`: das letzte Modell liefert ab
- Die Tafel läuft im Takt der Figuren (`rowTimes`): Ein Schritt beginnt, wenn der Auftrag ankommt, und ist erledigt, wenn er weitergeht.
- Laufen nach der Antwort noch Agenten im Hintergrund, bleibt die Halle in Arbeit (`main` ist dann falsch). Der letzte Agent liefert ab.
- `catchUp` gleicht beim Wiederbetreten des Chats, bei `/halle` und beim Laden mit den wirklich laufenden Agenten ab (`$.agent.list`).
- Jeder erledigte Schritt hinterlässt einen farbigen Stempel auf dem Auftrag.
- Bewegungen sind einfache Animationen, die nacheinander starten, ohne `keyTimes`: Die App hielt solche schon am ersten Punkt fest und sprang am Ende.
- Ins Bild kommen nur die Posen, die der Zustand zeigt. Wird es trotzdem zu groß, zeichnet `renderForge` mit weniger Posen je Figur. Mehr als fünf wartende Übergaben werden nicht eingereiht.
- Bilder neu rechnen: Ordner `3d-kit/out/` anlegen, dort `THREE_DIR=<Ordner von three> node server.mjs` starten, `figure.html` und `halls.html` auf Port 8741 öffnen, dann `python to-avif.py` und `node make-assets.mjs ../midnight-neon/hooks/forge-assets.js`.

## Was man wissen muss

- **Keine `isInteractive`-Zeichnung:** Als Frame lädt das Panel bei jeder Änderung neu und blitzt weiß auf. Als Bild laufen die SMIL-Animationen trotzdem. Der Test prüft das.
- **Glow-Filter in `userSpaceOnUse`:** Sonst verschwinden waagerechte Linien wie der Rand des Bands, weil sie keine Höhe haben.
- **SVG-Grenze:** Höchstens 131 072 Zeichen. Der volle Zustand braucht etwa 95 000. Neue Details sparsam halten.
- **Szene ist Deko:** Fehler beim Schreiben des Zustands gehen über `safely` ins Log, nie in den Turn.
- **Kopfzeile:** Auf Desktop zeichnet das Panel den Kopf (Knöpfe, Titel, Status, Auftrag) als echte Zeile über dem SVG, `renderScene(..., header = false)`. Nie Knöpfe absolut über das SVG legen: Zellen und Bildpixel skalieren verschieden.
- **Ungenutzt:** `orchTool`, `tool` und `counts.tools` im Zustand werden nicht mehr gefüllt. Werkzeugaufrufe werden absichtlich nicht gezeichnet, weil jedes Neuzeichnen pro Werkzeug ruckelte.

## Prüfen

```
claude plugin validate midnight-neon
claude plugin test midnight-neon
```

Live: `claude --plugin-dir midnight-neon`, `/halle` öffnen, eine Frage stellen.

Vorschau neu bauen nach Änderungen an `scene.js`: Den Teil zwischen `<script>` und `// The same steps` in `previews/halle-vorschau.html` durch den Inhalt von `scene.js` ersetzen, ohne die Wörter `export`.

## Veröffentlichen

1. `version` in `.claude-plugin/plugin.json` erhöhen.
2. Committen und auf den Standard-Branch des Repos pushen. Er heißt `main`. Von dort installiert der Marktplatz.
3. Lokal aktualisieren:
   ```
   claude plugin marketplace update shebb1-claude
   claude plugin update midnight-neon@shebb1-claude
   ```
   Danach Claude Code neu starten.

## Ideen für später

- Dauer des Auftrags auf dem Schild beim Orchestrator
- Ungenutzte Felder im Zustand entfernen (dabei `floor`-`shape` hochzählen)

# Playbook: neue Version der Halle

Ein Durchlauf = eine Version. Ein Punkt aus dem Backlog, nicht mehr.

## 1. Vorbereiten (2 Min.)
1. Im Repo: `git pull`, dann `git switch -c halle/<kurzname>`
2. Grundlinie, beides muss grün sein:
   ```
   claude plugin validate midnight-neon
   claude plugin test midnight-neon
   ```

## 2. Punkt wählen
Obersten offenen Punkt aus dem Backlog nehmen. Unklar? Erst präzisieren, dann bauen.

## 3. Bauen (15–60 Min.)
- Ereignisse und Zustand: `hooks/register.tsx`, Typen in `types/index.d.ts`
- Zeichnung: `hooks/scene.js`. Ein Design ist ein Eintrag in `DESIGNS` mit `night`- und `day`-Palette und `paint()`.
- Neues Feld im Zustand: `shape` des Atoms hochzählen (`floor-4` → `floor-5`).
- Die Szene ist Deko: Fehler nie in Turns oder Werkzeuge durchreichen (`safely`).

## 4. Prüfen
1. Test in `hooks/halle.test.tsx` anpassen oder ergänzen.
2. `claude plugin validate midnight-neon` und `claude plugin test midnight-neon`: grün.
3. Sichtprüfung ohne Sitzung: jedes Design in beiden Modi als SVG rendern
   (`renderScene(state, key, '', 'dunkel'|'hell')`) und nebeneinander ansehen.
4. Live: `claude --plugin-dir midnight-neon`, `/halle` öffnen, eine Frage stellen.

## 5. Ausliefern
1. `version` in `.claude-plugin/plugin.json` erhöhen (Patch für Fix, Minor für Funktion).
2. README anpassen, falls die Halle etwas Neues zeigt.
3. Punkt im Backlog abhaken, Commit `Halle 3: <was jetzt geht>`.
4. Push, PR, mergen. Danach lokal:
   `claude plugin marketplace update shebb1-claude` und `claude plugin update midnight-neon@shebb1-claude`

## Backlog
- [x] 0.5.0: Nur noch Design „Claude“, neu „Claude 3D“ (Holzwerkstatt, Sockel, Hängelampen)
- [x] 0.6.0: Nur noch Claude 3D, Crew-Figuren wie in den Vorlagen, Rand ums ganze Band, ohne Sockel und Orchestrator-Kiste
- [x] 0.7.0: Zwei Designs: „Claude“ (Blockfiguren) und „Claude Figuren“ (Crew), je Tag und Nacht
- [x] 0.7.1: Kein weißes Aufblitzen mehr beim Neuzeichnen (Bild statt Rahmen)
- [ ] Dauer des Auftrags auf dem Schild beim Orchestrator
- [ ] Tote Felder `orchTool`, `tool`, `counts.tools` nutzen oder entfernen
- [ ] `previews/halle-designs.html` zeigt noch die alten Designs: aktualisieren oder löschen
- [ ] README: Install-Zeile `/plugin install midnight-neon --marketplace Shebb1/claude`

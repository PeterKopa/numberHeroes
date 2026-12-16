# NumberHeroes

[Deutsch](#deutsch) · [English](#english)

## Deutsch

Mit NumberHeroes übst du das kleine Einmaleins. Jede Reihe von 2 bis 9 hat eine eigene Winterfigur, die mit richtigen Antworten im Rennen vorankommt.

[**Jetzt spielen**](https://numberheroes.poisedlilac32.chatgpt.site/) · Direkt im Browser, sofort spielbar

NumberHeroes startet auf Deutsch oder Englisch, je nach Browsersprache. Du kannst oben im Spiel jederzeit wechseln.

### So spielst du

1. Wähle die Reihen und den Modus **Reihe für Reihe** oder **Gemischt**.
2. Stelle das Zeitlimit auf 10 bis 120 Sekunden und starte die Runde.
3. Gib deine Antwort ein und drücke Enter oder **OK**.

Am Ende siehst du deine stärksten Reihen auf dem Siegerpodest. Unter **Noch mal üben** kannst du Aufgaben in deinem Tempo wiederholen.

### Offline spielen

Lade das Repository als ZIP herunter, entpacke es und öffne `index.html` im Browser.

### Online-Version aktualisieren

Führe in einem Git-Klon nach `git fetch origin --tags` diesen Befehl aus:

```sh
node prepare-site.cjs origin/main ../numberheroes-site
```

Der Zielordner darf noch nicht existieren. Prüfe dort `index.html` und veröffentliche den Inhalt des Ordners über die bestehende ChatGPT Site. Der Footer zeigt die Version bei einem exakt passenden `v`-Tag, sonst den Commit und, falls vorhanden, den letzten erreichbaren Versions-Tag. Du kannst statt `origin/main` auch einen anderen Branch, Tag oder Commit mit dieser Funktion wählen. Ein Push auf GitHub aktualisiert die ChatGPT Site nicht.

### Ergebnis teilen und prüfen

Unter **Ergebnis teilen** kannst du dein Rennen als Markdown, JSON oder CSV kopieren oder speichern. Füge das vollständige Ergebnis unter **Ergebnis prüfen** ein, um die Prüfsumme zu kontrollieren.

Im Terminal geht das mit `node verify-report.cjs mein-rennen.md`. Auf dem Mac prüfst du den kopierten Text mit `pbpaste | node verify-report.cjs`. Das Ergebnis erscheint auf Deutsch bei deutscher Terminalsprache oder mit `--lang=de`, sonst auf Englisch.

Die Prüfsumme bestätigt, dass der Berichtstext nach dem Export unverändert blieb. Die Echtheit des Spielverlaufs bleibt eine Frage des Vertrauens zur Person, die den Bericht teilt.

### Datenschutz

Aufgaben, Antworten, Zeiten und Einstellungen bleiben im Browser. Das Spiel startet sofort, und der Bildschirm gehört allein dem Spiel. Beim Laden der Webseite erhält der Hostingdienst OpenAI technische Daten wie IP-Adresse, Browserdaten und den Zeitpunkt des Abrufs. [Datenschutzhinweise von OpenAI](https://openai.com/policies/privacy-policy/)

### Tests

`node --test tests/*.test.cjs` mit Node.js ab Version 18.

## English

NumberHeroes helps you practise your times tables. Each table from 2 to 9 has its own winter hero. Correct answers move your hero forward in the race.

[**Play now**](https://numberheroes.poisedlilac32.chatgpt.site/) · Play right away in your browser

NumberHeroes starts in German or English, depending on your browser language. You can switch languages at the top of the game at any time.

### How to play

1. Choose your tables and select **One table at a time** or **Mixed**.
2. Set a time limit from 10 to 120 seconds and start the round.
3. Type your answer and press Enter or **OK**.

At the end, your strongest tables appear on the podium. Choose **Practise again** to try questions at your own pace.

### Play offline

Download the repository as a ZIP file, extract it, and open `index.html` in your browser.

### Update the published site

In a Git clone, run `git fetch origin --tags`, then:

```sh
node prepare-site.cjs origin/main ../numberheroes-site
```

The output directory must not already exist. Check its `index.html` and publish the directory contents through the existing ChatGPT Site. The footer shows the version when a `v` tag points to the exact commit; otherwise it shows the commit and the nearest reachable version tag, if one exists. You can use another branch, tag, or commit that supports this feature instead of `origin/main`. Pushing to GitHub does not update the ChatGPT Site.

### Share and check results

Under **Share results**, copy or save your results as Markdown, JSON, or CSV. Paste the full results under **Check results** to verify the checksum.

In the terminal, run `node verify-report.cjs my-race.md`. On a Mac, check copied results with `pbpaste | node verify-report.cjs`. The verdict is printed in German for a German terminal language or with `--lang=de`, and in English otherwise.

The checksum confirms that the report text stayed unchanged after export. Whether the game actually took place remains a matter of trust in the person who shares the report.

### Privacy

Questions, answers, times, and settings stay in your browser. The game starts right away, and the screen belongs to the game alone. When you load the website, hosting provider OpenAI receives technical data such as your IP address, browser details, and the time of the request. [OpenAI Privacy Policy](https://openai.com/policies/privacy-policy/)

### Running the tests

Run `node --test tests/*.test.cjs` with Node.js 18 or later.

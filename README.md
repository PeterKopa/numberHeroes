# NumberHeroes

[Deutsch](#deutsch) · [English](#english)

## Deutsch

Mit NumberHeroes übst du Mal, Geteilt, Plus und Minus. Jede Reihe von 2 bis 9 hat eine eigene Winterfigur, die mit richtigen Antworten im Rennen vorankommt.

[**Jetzt spielen**](https://numberheroes.poisedlilac32.chatgpt.site/) · Direkt im Browser, sofort spielbar

NumberHeroes startet auf Deutsch oder Englisch, je nach Browsersprache. Du kannst oben im Spiel jederzeit wechseln.

### So spielst du

1. Wähle eine oder mehrere Rechenarten. Für Mal und Geteilt brauchst du mindestens eine Reihe. Jede Reihe zählt einmal. Plus und Minus bis 100 bilden je eine eigene Gruppe und enthalten immer einen Zehnerübergang.
2. Wähle **Gruppe für Gruppe** oder **Gemischt**. Gemischt brauchst du mindestens zwei Gruppen. Die Gruppe wechselt nach jeder Aufgabe. Jede Gruppe bekommt gleich viele Aufgaben.
3. Stelle 4 bis 8 Aufgaben und 10 bis 120 Sekunden pro Runde ein. Bei der 6er-Reihe und Minus sind das mit der Voreinstellung zwei Runden mit je fünf Aufgaben.
4. Schalte bei Bedarf **Negative Zahlen** ein. Mit der Minus-Taste kannst du das Vorzeichen vor oder nach dem Tippen ändern. Bestätige mit Enter oder **OK**.

Bei Mal mit mindestens zwei Reihen kannst du freiwillige Bonusaufgaben ohne Zeitlimit einschalten. Sie zählen nicht zum Ergebnis. Unter **Noch mal üben** wiederholst du Fehler und gezeigte offene Aufgaben ohne Zeitdruck. Die Wertung bleibt dabei gleich.

Auf dem Podest stehen Gruppen mit richtigen Antworten. Bei Gleichstand zählt die kürzere aktive Rundenzeit, gemischt die kürzere Gesamtzeit für richtige Antworten. Bei einem Abbruch entfällt die gemischte Rangliste.

### Offline spielen

Lade `numberheroes-site.zip` unter [GitHub Releases](https://github.com/PeterKopa/numberHeroes/releases) herunter, entpacke es und öffne `index.html` im Browser. Bei älteren Releases ohne dieses ZIP kannst du stattdessen den Quellcode herunterladen und genauso öffnen.

### Online-Version aktualisieren

Sobald ein GitHub-Release veröffentlicht wird, hängt GitHub Actions die spielbare Kopie als `numberheroes-site.zip` an. Bei einem Versions-Tag wie `v1.1.0` zeigt ihr Footer `Version 1.1.0`. Entpacke das ZIP, prüfe `index.html` und veröffentliche den Inhalt des Ordners über die bestehende ChatGPT Site.

Für einen Stand ohne Release kannst du die Kopie in einem Git-Klon auch lokal vorbereiten:

```sh
node prepare-site.cjs origin/main ../numberheroes-site
```

Der Zielordner darf noch nicht existieren. Bei einem ungetaggten Commit zeigt der Footer den Commit und, falls vorhanden, den letzten erreichbaren Versions-Tag.

### Ergebnis teilen und prüfen

Unter **Ergebnis teilen** kannst du dein Rennen als Markdown, JSON oder CSV kopieren oder speichern. Füge den vollständigen Bericht unter **Ergebnis prüfen** ein. Die Prüfung zeigt, ob der eingefügte Text zur enthaltenen Prüfsumme passt.

Im Terminal geht das mit `node verify-report.cjs mein-rennen.md`. Auf dem Mac prüfst du den kopierten Text mit `pbpaste | node verify-report.cjs`. Das Ergebnis erscheint auf Deutsch bei deutscher Terminalsprache oder mit `--lang=de`, sonst auf Englisch.

#### Berichtsformat

Markdown zeigt die Einstellungen und die Rechnung mit Rechenart und Gruppe. JSON enthält in `config` die Rechenarten `operations` (Liste aus `multiply`, `divide`, `add`, `subtract`), `groups` (2–9, `add`, `subtract`), aktive `rows`, `negative` (wahr/falsch) und `questionCount`. Unter `rounds[].tasks[]` stehen `operator`, `group`, `left`, `right`, `expected` und bei Zahlenreihen `row`. In `rowResults` und der Rangliste bezeichnet `row` die Gruppen-ID.

CSV ergänzt direkt vor der Prüfsumme die Rechenarten und Gruppen als Listen mit Leerzeichen, negative Zahlen (ja/nein), die Rechenart der Aufgabe und ihre Gruppen-ID. Der Download nutzt UTF-8 mit BOM und CRLF. Die NH1-Prüfung funktioniert auch für frühere Exporte.

### Datenschutz

Aufgaben, Antworten, Zeiten und Einstellungen bleiben im Browser. Das Spiel startet sofort, und der Bildschirm gehört allein dem Spiel. Beim Laden der Webseite erhält der Hostingdienst OpenAI technische Daten wie IP-Adresse, Browserdaten und den Zeitpunkt des Abrufs. [Datenschutzhinweise von OpenAI](https://openai.com/policies/privacy-policy/)

### Tests

`node --test tests/*.test.cjs` mit Node.js ab Version 18.

## English

NumberHeroes helps you practise multiplication, division, addition and subtraction. Each table from 2 to 9 has its own winter hero. Correct answers move your hero forward in the race.

[**Play now**](https://numberheroes.poisedlilac32.chatgpt.site/) · Play right away in your browser

NumberHeroes starts in German or English, depending on your browser language. You can switch languages at the top of the game at any time.

### How to play

1. Pick one or more operations. Multiplication and division share one group per selected table. Choose at least one table for either operation. Addition and subtraction up to 100 each form a group and always cross a ten.
2. Choose **One group at a time** or **Mixed**. Mixed requires two or more groups and switches groups after every question. Each group gets the same number of questions.
3. Choose 4 to 8 questions and 10 to 120 seconds per round. With the 6 times table and subtraction, the default gives two rounds of five questions each.
4. Turn on **Negative numbers** if needed. Tap the minus button before or after entering digits to change the sign. Press Enter or **OK**.

Multiplication with at least two tables unlocks optional untimed bonus questions. They do not affect your score. **Practise again** lets you retry incorrect and shown unanswered questions without a timer or changes to your score.

Only groups with correct answers qualify for the podium. Ties use the shorter active round time or, in Mixed mode, the shorter total time for correct answers. Stopping a mixed round suspends the entire ranking.

### Play offline

Download `numberheroes-site.zip` from [GitHub Releases](https://github.com/PeterKopa/numberHeroes/releases), extract it, and open `index.html` in your browser. For older releases without this ZIP, download the source code and open it the same way.

### Update the published site

When a GitHub release is published, GitHub Actions attaches the playable copy as `numberheroes-site.zip`. For a version tag such as `v1.1.0`, its footer shows `Version 1.1.0`. Extract the ZIP, check `index.html`, and publish the directory contents through the existing ChatGPT Site.

To try a commit without a release, you can also prepare a copy locally from a Git clone:

```sh
node prepare-site.cjs origin/main ../numberheroes-site
```

The output directory must not already exist. For an untagged commit, the footer shows the commit and the nearest reachable version tag, if one exists.

### Share and check results

Under **Share results**, copy or save your results as Markdown, JSON, or CSV. Paste the full report under **Check results** to see whether the pasted text matches the included checksum.

In the terminal, run `node verify-report.cjs my-race.md`. On a Mac, check copied results with `pbpaste | node verify-report.cjs`. The verdict is printed in German for a German terminal language or with `--lang=de`, and in English otherwise.

#### Report format

Markdown shows settings and each expression with its operation and group. JSON stores `operations` (a list of `multiply`, `divide`, `add`, `subtract`), `groups` (2–9, `add`, `subtract`), active `rows`, `negative` (boolean) and `questionCount` in `config`. Training questions in `rounds[].tasks[]` contain `operator`, `group`, `left`, `right`, `expected` and, for tables, `row`. In `rowResults` and rankings, `row` identifies the group.

CSV adds space-separated lists of operations and groups, negative numbers (yes/no), the task operation and group ID immediately before the checksum. Downloads use UTF-8 with a BOM and CRLF. NH1 verification also supports older exports.

### Privacy

Questions, answers, times, and settings stay in your browser. The game starts right away, and the screen belongs to the game alone. When you load the website, hosting provider OpenAI receives technical data such as your IP address, browser details, and the time of the request. [OpenAI Privacy Policy](https://openai.com/policies/privacy-policy/)

### Running the tests

Run `node --test tests/*.test.cjs` with Node.js 18 or later.

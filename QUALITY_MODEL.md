# Qualitätsmodell des Google-Ads-Audit-Agenten

## Ziel

Der Agent soll keine möglichst große Zahl an Empfehlungen erzeugen, sondern nur Entscheidungen, die durch Kontodaten, Unternehmenskontext und ausreichendes Volumen gedeckt sind. Unsicherheit wird sichtbar ausgewiesen und nicht sprachlich versteckt.

## Vier Qualitätskomponenten

1. **Leistungsdaten (50 %):** Kernspalten, Datenqualität und Quality Gate des Exports beziehungsweise der API-Daten.
2. **Trenddaten (25 %):** Tagesdaten, aktive Tage, Klick- und Conversion-Volumen sowie Vergleichbarkeit zweier 30-Tage-Zeiträume.
3. **Kontoabdeckung (15 %):** Kampagnen, Suchbegriffe, Anzeigen, Conversion-Aktionen, Geräte, Standorte, Zeitpläne, Zielseiten und Historie.
4. **Unternehmenskontext (10 %):** Website, Angebot, Branche, Zielregion und Geschäftsziel.

Ab 80 Punkten gilt die Analyse als hoch belastbar, ab 60 als mittel. Darunter dürfen keine harten Kontoänderungen empfohlen werden.

## Trendlogik

- Kurzfristiger Trend: letzte 30 vollständige Tage gegen die vorherigen 30 Tage.
- Rauschen: Veränderungen müssen sowohl einen fachlichen Mindestwert als auch die aus Wochenwerten geschätzte Schwankungsgrenze überschreiten.
- Volumenschutz: CPA und Conversion-Rate werden bei weniger als acht Conversions nicht als entscheidungssicher bewertet.
- Anomalien: ungewöhnliche Tageswerte werden über Median und Median Absolute Deviation markiert.
- Wochentage: Muster werden getrennt ausgewertet, aber nicht automatisch als Ursache dargestellt.
- Saisonalität: Unter 365 Tagen Historie wird keine belastbare jährliche Saisonalität behauptet.
- Externe Marktnachfrage: Der Google-Ads-Keyword-Planer liefert monatliche Suchvolumina der letzten zwölf Monate. Diese Daten werden getrennt von der Leistung des Kundenkontos dargestellt und nicht als Kausalitätsbeweis verwendet.

## Entscheidungsmodi

- **Jetzt umsetzen:** direkte Evidenz, hohe Confidence, niedriges Risiko.
- **Kontrolliert testen:** potenziell wirksame, aber reversible oder risikoreiche Änderung.
- **Nur beobachten:** unzureichende Daten, niedrige Confidence oder unklarer Trend.

Jede Maßnahme enthält Beleg, Trendkontext, Sicherheitsregel und eine konkrete Handlungsanweisung.

## Einsparpotenzial

Es wird keine Punktprognose ausgegeben. Der Report zeigt eine vorsichtige Bandbreite aus einem Anteil der Kosten ohne gemessene Conversion. Bei niedriger Analysequalität wird das Potenzial bewusst nicht beziffert. Die Bandbreite ist keine Leistungs- oder Umsatzgarantie.

## Bewusste Grenzen

- Google-Ads-Metriken beweisen keine Kausalität.
- Externe Einflüsse wie Preise, Wettbewerb, Wetter, Vertriebskapazität oder Website-Änderungen müssen separat geprüft werden.
- Die aktuelle API-Verbindung ist read-only. Änderungen werden beschrieben, aber nicht automatisch geschrieben.
- Echte Live-Qualität kann erst mit einem autorisierten realen Konto und dessen tatsächlichem Datenvolumen end-to-end validiert werden.

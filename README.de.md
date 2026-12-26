# sonnenBatterie Eclipse Card

[English](https://github.com/TableByteStudio/sonnenbatterie-eclipse-card/blob/main/README.md) | **Deutsch**

Eine Dashboard-Karte für Home Assistant, die den Eclipse-LED-Ring einer sonnenBatterie nachbildet, mit Ladestand und Lade-/Entladeleistung.

**Inoffizielles Community-Projekt.** Es steht in keiner Verbindung zu sonnen und wird von sonnen weder empfohlen noch unterstützt. „sonnen“ und „sonnenBatterie“ sind Marken ihres Inhabers.

![Karte im Normalbetrieb, bei Batteriepflege und bei Netzausfall (Demowerte)](images/screenshot.de.png)

*Screenshot der Demoseite mit erfundenen Werten.*

## Voraussetzungen

Die [Integration `sonnenbatterie`](https://github.com/weltmeyer/ha_sonnenbatterie). Ab Version 2026.12.4 meldet sie, was der echte LED-Ring anzeigt; bei älteren Versionen leitet die Karte den Ring aus anderen Sensoren ab.

## Installation

[![Dieses Repository in deinem Home Assistant öffnen](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=TableByteStudio&repository=sonnenbatterie-eclipse-card&category=plugin)

Der Button öffnet dieses Repository im Marketplace (vor Version 2026.11: HACS) deines eigenen Home Assistant. Lade es dort herunter, lade den Browser neu und mach mit Schritt 4 weiter.

Oder füge es von Hand hinzu:

1. Öffne in Home Assistant **Einstellungen → Marketplace** (vor Version 2026.11: HACS).
2. Füge dieses Repository über seinen Link hinzu, Typ **Dashboard**:
   `https://github.com/TableByteStudio/sonnenbatterie-eclipse-card`
3. Lade es herunter und lade den Browser neu.
4. Bearbeite ein Dashboard und füge die Karte **sonnenBatterie Eclipse Ring** hinzu.

Manuelle Installation: Kopiere `sonnenbatterie-eclipse-card.js` nach `/config/www/` und trage `/local/sonnenbatterie-eclipse-card.js` in den Dashboard-Ressourcen als **JavaScript-Modul** ein.

## Konfiguration

Alles lässt sich im Karteneditor einstellen. Bei nur einer Batterie musst du nichts auswählen.

```yaml
type: custom:sonnenbatterie-eclipse-card
# alles optional:
device_id: 0123456789abcdef   # die Batterie, im Editor ausgewählt
title: Keller
show_title: true
show_soc: true                # Ladestand und Lade-/Entladeleistung
show_state: true              # Betriebszustand unter dem Ring
style: classic                # realistic (realistisch) oder classic (klassisch); neue Karten aus dem Editor starten mit realistic
blue: 35                      # nur classic: Hellblau-Anteil im weißen Ring, 0-100 %
corona: 100                   # Größe des Leuchtens, 0-150 %
brightness: 100               # 20-100 %
pulse: swell                  # nur classic: swell (atmender Umlauf), orbit (Umlauf), breathe (Atmen) oder none (aus, auch kein Blinken)
reverse: false                # nur classic, true: Umlauf gegen den Uhrzeigersinn
entities:                     # nur, um die automatische Zuordnung zu überschreiben
  status: sensor.my_system_status
  care: sensor.my_battery_care
  flow: sensor.my_operating_state
  soc: sensor.my_charge_level
  power: sensor.my_charge_power
  led: sensor.my_status_led
```

Die Sensoren werden über das ausgewählte Gerät und die internen Schlüssel der Integration gefunden, umbenannte Entitäten funktionieren also weiterhin. Die Karte spricht Deutsch und Englisch und richtet sich nach der Sprache deines Home Assistant.

Die gezeigten Werte sind die Voreinstellungen (außer `device_id`, `title` und `entities`). `style: realistic` bildet das echte Gerät nach: eine versetzte Sichel zwischen zwei weißen Kanten, der ganze Ring pulsiert langsam. Blau und Puls sind an ein Video einer echten Eclipse angepasst, die anderen Farben davon abgeleitet. Im Normalbetrieb ist der Ring blau statt weiß. Karten ohne `style` behalten den klassischen Ring, ein Update ändert sie also nicht. Der Pulseffekt ist abgeschaltet, wenn dein System reduzierte Bewegung verlangt. Blendest du den Betriebszustand aus, zeigt nur noch die Ringfarbe eine Störung an.

## Ringfarben

Hat die Integration den Sensor „Status-LED“, übernimmt der Ring Farbe und Animation der echten LED: pulsierend, blinkend, rotierend oder dauerhaft. Ohne den Sensor wird beides abgeleitet.

| Ring | Bedeutung | Ohne LED-Sensor abgeleitet aus |
| --- | --- | --- |
| weiß (realistisch: blau), pulsierend | Normalbetrieb | Systemstatus „on grid“ |
| grün, pulsierend | Netzausfall, Notstrom | Systemstatus / LED-Statuscode |
| orange, pulsierend | keine Internetverbindung | LED-Statuscode |
| rot | Fehler | LED-Statuscode |
| lila, pulsierend | Batteriepflege | Sensor für die Batteriepflege |
| lila, blinkend | Softwareupdate | nicht verfügbar |
| andere Farben und Animationen | werden unter dem Ring beschrieben, z. B. „LED leuchtet blau“ | nicht verfügbar |
| grau, pulsierend oder blinkend | eine Farbe, die die Karte nicht kennt; sie steht unter dem Ring | nicht verfügbar |
| grau, dauerhaft | LED aus oder keine Daten | Statussensor nicht verfügbar |

Weiß, Grün, Orange und dauerhaftes Rot entsprechen der Betriebsanleitung von sonnen für die sonnenBatterie 10. Laut ihr kann die LED bei einem Netzausfall auch ganz ausgehen.

## Einschränkungen

- **Die LED wird nur alle paar Minuten gelesen** (mit dem voreingestellten Intervall der Integration alle 3), kurze Zustände erscheinen also spät oder gar nicht. Meldet der Systemstatus schon einen Netzausfall, während der LED-Wert noch weiß ist, zeigt die Karte Grün.
- **Tempo und Farbverlauf sind angenähert.** Die Batterie meldet weder, wie schnell der Ring blinkt oder rotiert, noch die Farben des „sonnenGradient“.
- **Mit dem LED-Sensor wurde an einer echten Anlage nur der Normalbetrieb beobachtet.** Die anderen Zustände wurden in der Demo simuliert. Ohne LED-Sensor sind die Statuscodes für „Fehler“ und „kein Internet“ Annahmen.
- **Nur mit einer Batterie getestet** (eco 8.0). Andere Modelle und Anlagen mit mehreren Batterien wurden nur in der Demo simuliert.

## Demo

`demo/index.html` zeigt alle Zustände mit erfundenen Werten. Stelle den Ordner des Repositorys lokal bereit:

```bash
python3 -m http.server 8765 --bind 127.0.0.1
```

Öffne dann `http://127.0.0.1:8765/demo/index.html?lang=de` (auch `?theme=light`, `?style=classic`). `?set=led` zeigt die Zustände des LED-Sensors, `?set=effects` die Ringeinstellungen, mit `?set=editor` kannst du sie ausprobieren.

## Lizenz

[MIT](LICENSE)

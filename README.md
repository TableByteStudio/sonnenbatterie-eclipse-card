# sonnenBatterie Eclipse Card

**English** | [Deutsch](https://github.com/TableByteStudio/sonnenbatterie-eclipse-card/blob/main/README.de.md)

A Home Assistant dashboard card that mimics the Eclipse LED ring of a sonnenBatterie, with charge level and charge/discharge power.

**Unofficial community project.** Not affiliated with, endorsed or supported by sonnen. "sonnen" and "sonnenBatterie" are trademarks of their owner.

![Card in normal operation, battery care and grid outage (demo values)](images/screenshot.png)

*Screenshot from the demo page with invented values.*

## Requirements

The [`sonnenbatterie` integration](https://github.com/weltmeyer/ha_sonnenbatterie). From version 2026.12.4 it reports what the real LED ring shows; with older versions the card derives the ring from other sensors.

## Installation

[![Open this repository in your Home Assistant](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=TableByteStudio&repository=sonnenbatterie-eclipse-card&category=plugin)

The button opens this repository in the Marketplace (HACS on versions before 2026.11) of your own Home Assistant. Download it there, reload the browser and continue with step 4.

Or add it by hand:

1. In Home Assistant open **Settings → Marketplace** (HACS on versions before 2026.11).
2. Add this repository from its link, type **Dashboard**:
   `https://github.com/TableByteStudio/sonnenbatterie-eclipse-card`
3. Download it and reload the browser.
4. Edit a dashboard and add the card **sonnenBatterie Eclipse Ring**.

Manual installation: copy `sonnenbatterie-eclipse-card.js` to `/config/www/` and add `/local/sonnenbatterie-eclipse-card.js` as a **JavaScript module** under dashboard resources.

## Configuration

Everything can be set in the card editor. With a single battery nothing has to be selected.

```yaml
type: custom:sonnenbatterie-eclipse-card
# all optional:
device_id: 0123456789abcdef   # the battery, chosen in the editor
title: Basement
show_title: true
show_soc: true                # charge level and charge/discharge power
show_state: true              # operating state below the ring
style: classic                # realistic or classic; new cards from the editor start with realistic
blue: 35                      # classic only: light blue in the white ring, 0-100 %
corona: 100                   # size of the glow, 0-150 %
brightness: 100               # 20-100 %
pulse: swell                  # classic only: swell (breathing orbit), orbit, breathe or none (also stops blinking)
reverse: false                # classic only, true: orbit runs counterclockwise
entities:                     # only to override the automatic mapping
  status: sensor.my_system_status
  care: sensor.my_battery_care
  flow: sensor.my_operating_state
  soc: sensor.my_charge_level
  power: sensor.my_charge_power
  led: sensor.my_status_led
```

The sensors are found through the selected device and the integration's internal keys, so renamed entities keep working. The card speaks German and English, following your Home Assistant language.

The values shown above are the defaults (except `device_id`, `title` and `entities`). `style: realistic` imitates the real device: an off-center crescent between two white edges, with the whole ring pulsing slowly. Its blue and its pulse were matched to a video of a real Eclipse, the other colors are derived from it. In normal operation it is blue instead of white. Cards without `style` keep the classic ring, so an update does not change them. The pulse is switched off if your system asks for reduced motion. If you hide the operating state, only the ring color indicates a fault.

## Ring colors

If the integration has the "Status LED" sensor, the ring takes its color and animation from the real LED: pulsing, blinking, rotating or steady. Without the sensor both are derived.

| Ring | Meaning | Without the LED sensor derived from |
| --- | --- | --- |
| white (realistic: blue), pulsing | normal operation | system status "on grid" |
| green, pulsing | grid outage, backup power | system status / LED status code |
| orange, pulsing | no internet connection | LED status code |
| red | error | LED status code |
| purple, pulsing | battery care | battery care sensor |
| purple, blinking | software update | not available |
| other colors and animations | described below the ring, e.g. "LED solid blue" | not available |
| grey, pulsing or blinking | a color the card does not know, named below the ring | not available |
| grey, steady | LED off, or no data | status sensor unavailable |

White, green, orange and steady red follow sonnen's operating instructions for the sonnenBatterie 10. According to them the LED can also switch off during a grid outage.

## Limitations

- **The LED is read every few minutes** (every 3 with the integration's default interval), so short states can show up late or not at all. If the system status already reports a grid outage while the LED value is still white, the card shows green.
- **Speeds and the color gradient are approximations.** The battery does not report how fast the ring blinks or rotates, nor the colors of the "sonnenGradient".
- **Only normal operation has been observed with the LED sensor on a real system.** The other states have been simulated in the demo. Without the LED sensor, the status codes for "error" and "no internet" are assumptions.
- **Tested with one battery only** (eco 8.0). Other models and setups with several batteries have only been simulated in the demo.

## Demo

`demo/index.html` shows all states with invented values. Serve the repository folder locally and open it:

```bash
python3 -m http.server 8765 --bind 127.0.0.1
```

Then visit `http://127.0.0.1:8765/demo/index.html` (`?lang=de`, `?theme=light`, `?style=classic`). `?set=led` shows the states of the LED sensor, `?set=effects` the ring settings, `?set=editor` lets you try them out.

## License

[MIT](LICENSE)

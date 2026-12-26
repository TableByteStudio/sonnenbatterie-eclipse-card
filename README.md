# sonnenBatterie Eclipse Card

**English** | [Deutsch](https://github.com/TableByteStudio/sonnenbatterie-eclipse-card/blob/main/README.de.md)

A Home Assistant dashboard card that mimics the Eclipse LED ring of a sonnenBatterie, with charge level and charge/discharge power.

**Unofficial community project.** Not affiliated with, endorsed or supported by sonnen. "sonnen" and "sonnenBatterie" are trademarks of their owner.

![Card in normal operation, battery care and grid outage (demo values)](images/screenshot.png)

*Screenshot from the demo page with invented values.*

## Requirements

The [`sonnenbatterie` integration](https://github.com/weltmeyer/ha_sonnenbatterie).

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
pulse: swell                  # classic only: swell (breathing orbit), orbit, breathe or none
reverse: false                # classic only, true: orbit runs counterclockwise
entities:                     # only to override the automatic mapping
  status: sensor.my_system_status
  care: sensor.my_battery_care
  flow: sensor.my_operating_state
  soc: sensor.my_charge_level
  power: sensor.my_charge_power
```

The sensors are found through the selected device and the integration's internal keys, so renamed entities keep working. The card speaks German and English, following your Home Assistant language.

The values shown above are the defaults (except `device_id`, `title` and `entities`). `style: realistic` imitates the real device: an off-center crescent between two white edges, with the whole ring pulsing slowly. Its blue and its pulse were matched to a video of a real Eclipse, the other colors are derived from it. In normal operation it is blue instead of white. Cards without `style` keep the classic ring, so an update does not change them. The pulse is switched off if your system asks for reduced motion. If you hide the operating state, only the ring color indicates a fault.

## Ring colors

| Ring | Meaning | Derived from |
| --- | --- | --- |
| white (realistic: blue), pulsing | normal operation | system status "on grid" |
| purple, pulsing | battery care | battery care sensor |
| green, pulsing | grid outage, backup power | system status / LED status code |
| orange, pulsing | no internet connection | LED status code |
| red, steady | error | LED status code |
| grey | no data | status sensor unavailable |

## Limitations

- **The ring is derived, not read.** The integration does not report the color or animation of the real LED, so the card can differ from the battery. Blinking during software updates is not shown. See [the feature request](https://github.com/weltmeyer/ha_sonnenbatterie/issues/188).
- **The fault colors are untested.** The status codes for "error" and "no internet" are assumptions and have not been observed on a real system.
- **Tested with one battery only** (eco 8.0). Other models and setups with several batteries have only been simulated in the demo.

## Demo

`demo/index.html` shows all states with invented values. Serve the repository folder locally and open it:

```bash
python3 -m http.server 8765 --bind 127.0.0.1
```

Then visit `http://127.0.0.1:8765/demo/index.html` (`?lang=de`, `?theme=light`, `?style=classic`). `?set=effects` shows the ring settings, `?set=editor` lets you try them out.

## License

[MIT](LICENSE)

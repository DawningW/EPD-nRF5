# EPD-nRF5

当前分支 `custom` 为定制化分支，默认启用相册模式，新增备忘录功能，并包含默认周一、设备过滤、仅启用 `SSD1619 4.2" BWR` 屏幕驱动等修改。

- 上游分支：[tsl0922/EPD-nRF5](https://github.com/tsl0922/EPD-nRF5)
- 仅包含相册功能并同步上游修改的分支：[`dev`](https://github.com/DawningW/EPD-nRF5/tree/dev)

E-paper display calendar firmware with support for Chinese lunar calendar, solar terms, and holiday schedules. It can also transmit images via Bluetooth to the e-paper display for use as a digital photo frame. The calendar interface is adapted for common 4.2-inch and 7.5-inch e-paper resolutions, and the same firmware can drive different screen sizes (screen size and driver can be switched online through the web interface).

Supported MCUs: `nrf51822` / `nrf51802` / `nrf52811` / `nrf52810`. For e-paper displays, it supports common `UC81xx` / `SSD16xx` series drivers (black & white / 3-color / 4-color). It also supports custom pin mapping from the e-paper display to the MCU, sleep/wake functionality (NFC / wireless charger), and Bluetooth OTA firmware updates.

![](docs/images/3.jpg)

## Web Interface

This project includes a web-based interface implemented using Web Bluetooth API. You can use it on your phone or computer by visiting the URL below, or by directly double-clicking `web/dist/epd.html` locally.

- URL: https://dawningw.github.io/EPD-nRF5
- Demo Video: TODO

![](docs/images/0.jpg)

The web interface supports multiple image dithering algorithms and allows you to doodle on images and add text. In addition to displaying images as a digital photo frame, it can also switch to calendar mode to display monthly calendars, Chinese lunar calendar solar terms, holidays, and work schedule adjustments.

Use following commands to develop or build the web interface:

```bash
cd web
npm install
npm run dev           # dev server with HMR at http://localhost:8080
npm run build         # build multi-file site and single-file site into web/dist/
```

## Supported Devices

[View Documentation](docs/devices.md).

## Development

[View Documentation](docs/develop.md).

## RLE Image Format

[View Documentation](docs/rle.md).

## Acknowledgments

This project uses or references code from the following projects:

- [ZinggJM/GxEPD2](https://github.com/ZinggJM/GxEPD2)
- [waveshareteam/e-Paper](https://github.com/waveshareteam/e-Paper)
- [atc1441/ATC_TLSR_Paper](https://github.com/atc1441/ATC_TLSR_Paper)
- [salamiGeek/EPD-nRF5_memo](https://github.com/salamiGeek/EPD-nRF5_memo)
- [jam422470459/EPD-nRF52-hema213](https://github.com/jam422470459/EPD-nRF52-hema213)

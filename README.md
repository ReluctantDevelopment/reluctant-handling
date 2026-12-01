# reluctant-handling

In-game vehicle handling editor for FiveM. Tune a vehicle live, see the result as `handling.meta`, and save tunes to reuse later.

<p align="center">
  <img src=".github/preview.png" alt="Handling editor panel with engine and drive parameters" width="420">
</p>

- Live editing of every `CHandlingData` value, with sliders, typed input and mouse-wheel stepping
- Sub-handling for cars, bikes, planes, helicopters and boats
- Code view that shows the tune as `handling.meta`; edit the XML and apply it
- Export copies the `handling.meta` entry to your clipboard
- Presets: three quick slots, named saves and shareable tune codes
- Modified values are highlighted, with a per-value reset and a reset-all button
- Max upgrade, remove mods and reload buttons
- Standalone: no framework or dependencies needed

## Install

1. Download the [latest release](https://github.com/ReluctantDevelopment/reluctant-handling/releases/latest).
2. Drop `reluctant-handling` into your resources folder.
3. Add `ensure reluctant-handling` to your `server.cfg`.
4. Give yourself access (see [Permissions](#permissions)).

Get in a vehicle as the driver and press **F7**, or use `/handling`. Press **Esc** to close.

## Config

Everything is in `config.lua`.

| Option | Default | What it does |
|---|---|---|
| `Config.cmdName` | `'handling'` | Command that opens the editor |
| `Config.keybind` | `'F7'` | Default key; players can change it in Settings > Key Bindings > FiveM |
| `Config.checkAce` | `true` | Only allow players with the ace below |
| `Config.ace` | `'reluctant.handling'` | Ace that grants access |
| `Config.keepVehicleFixed` | `true` | Keep the vehicle repaired, fuelled and running while the editor is open |

## Permissions

With `Config.checkAce = true` (the default), only players with the ace can open the editor. Add one of these to your `server.cfg`.

Allow a group, such as admins:

```
add_ace group.admin reluctant.handling allow
add_principal identifier.license:xxxxxxxx group.admin
```

Allow one player:

```
add_ace identifier.license:xxxxxxxx reluctant.handling allow
```

Allow everyone, or set `Config.checkAce = false`:

```
add_ace builtin.everyone reluctant.handling allow
```

## Presets

Presets are stored in the player's game client, not on the server.

- **Quick slots** save and load the current tune in one click.
- **Save** keeps a named tune. The list shows tunes for the current vehicle type.
- **Copy code** gives a tune code you can share. Paste one into the import box to load it.

A tune made for another vehicle type only applies its main handling; sub-handling stays as it is.

## Building the UI

The built UI is already included in `web/build`. You only need this if you change the code in `web/src`.

```
cd web
npm install
npm run build
```

`npm run dev` opens the UI in a browser with sample data.

## License

MIT

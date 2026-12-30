# Offline Coding app icon

Signal uses three silver bars. The source is `signal.svg`. macOS applies the user's Clear or Tinted appearance to the bundle icon. Keep the Dock free of runtime image overrides.

## Export the icons

Render the SVG at 1024 × 1024. Use the full canvas for macOS. For Windows and Linux, crop 80 pixels from each edge before resizing.

- For macOS, create an `icon.iconset` with 16, 32, 128, 256 and 512 point slots at 1x and 2x. From `apps/desktop`, run `iconutil -c icns icon.iconset -o build/icon.icns`.
- For Windows, bundle 16, 24, 32, 48, 64, 128 and 256 pixel PNGs into `build/icon.ico`.
- For Linux, save the 512 pixel PNG to both `build/icon.png` and `resources/icon.png`.

Electron Builder picks up the files in `build/`. On macOS, `pnpm dev` and `pnpm start` in the desktop package also refresh the local Electron bundle before launch.

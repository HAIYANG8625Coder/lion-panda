# App icon

`make.js` draws the 狮熊账本 icon (lion with a round mane + panda face) and writes every icon file the app uses. The chosen colourway is **ink** (option A in `preview.png`).

```bash
cd design/icon
npm i --no-save @resvg/resvg-js@2.6.2
node make.js ../../assets/images ink      # icon, Android adaptive + monochrome, splash, favicon
node make.js . preview                    # side-by-side preview of all colourways
```

After changing the icon, run `npx expo prebuild --platform ios` (and android) and rebuild.
The in-app logo is the `Mark` component in `src/components/ui.tsx`; keep it in step with `make.js`.

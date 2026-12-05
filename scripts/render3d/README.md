# Render 3D degli sprite

I bus, i passeggeri e la stazione sono modelli 3D (three.js) costruiti in `scene.js`
e renderizzati in PNG con luci e ombre. Le immagini finiscono in `assets/sprites/`.

Per rigenerarle:

```sh
cd scripts/render3d
ln -s ../../node_modules node_modules   # una volta sola
python3 -m http.server 8790 &
node run.js ../../assets/sprites "$(cat jobs.json)"
```

Se cambi `TILT` o `EXTRA` in `scene.js`, aggiorna `VEHICLE_SPRITE` in `src/sprites.js`.

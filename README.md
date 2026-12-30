# Shadow Sultan

A shadow theatre puzzle game for the browser. You hold the lamp, a small sultan walks on the shadows. 27 scenes, one HTML file, plain Canvas and TypeScript with no game engine.

**[Play it in the browser](https://ertugrul96.github.io/shadow-sultan/)**

![Shadow Sultan gameplay](docs/preview.gif)

The sultan only knows one way: to the door. There is nothing under his feet except the shadows of toys, puppets and hands, so you drag an oil lamp and the shadows grow, slide and climb.

Then the theatre gets ideas of its own. A dog of two hands swallows him and has to be told where to spit. Pieces of a whale hang at different depths and are only whole from one place. One of two doors lies. A shadow vanishes in light of its own colour. Somebody throws tomatoes.

> Every scene also hides a lucky blue eye, a little off the easy way.

![Ten of the scenes](docs/scenes.webp)

## Things worth a look

- **The shadows are the level.** Every toy is projected from the lamp to the wall, point by point, and the sultan walks on that outline. Near things throw big, fast shadows, far things small, slow ones, and several puzzles are built on just that. See [`world.ts`](src/world.ts).
- **Hands with bones.** The hands are posed with a small skeleton of palm, fingers and thumb. The shadow on the wall and the 3D hand in front of it come from the same bones, so they always agree. See [`puppets.ts`](src/puppets.ts).
- **The rules know nothing about pictures.** The world runs in fixed steps without a canvas. The scene reads it and never changes it.
- **Every scene is played by the tests.** A recorded solution has to win each scene without a fall. Then three clumsy robots that see only the tutorial have to get through as well, so the hints cannot lie. See [`world.test.ts`](tests/world.test.ts).
- **A tutorial that watches.** It is not a script. It compares what the sultan is doing with the plan, speaks up only when someone is stuck, and keeps quiet otherwise. See [`coach.ts`](src/coach.ts).
- **One rule for falling.** A shadow carries him as long as it is under his shoes. Pull it away too fast and it slips out like a tablecloth.
- **Art from Blender scripts.** Toys, hands, lamp and curtain are modelled and lit in Python and rendered with Cycles. See [`art`](art). All sounds are made in code.

## Run it

```bash
npm install
npm run dev      # local server
npm test         # plays all 27 scenes
npm run build    # one file: dist/index.html
```

| Link ending | What it does |
| --- | --- |
| `#level=5` | Starts at that scene |
| `#level=5&autoplay` | The game plays the scene itself |
| `#map` | All scenes |

Scenes are plain data in [`levels.ts`](src/levels.ts).

The font is Berkshire Swash, under the [Open Font License](src/FONT-LICENSE.txt). The code is under the [MIT License](LICENSE).

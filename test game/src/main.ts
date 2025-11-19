// main.ts
import "./style.css";
import { installAccessibility, ScreenReaderComponent } from "./Lib/Accessibility";

import { UI } from "@peasy-lib/peasy-ui";
import { Engine, DisplayMode } from "excalibur";
import { model, template } from "./UI/UI";
import { AccActor } from "./Actors/accActor";

await UI.create(document.body, model, template).attached;

const game = new Engine({
  width: 800, // the width of the canvas
  height: 600, // the height of the canvas
  canvasElementId: "cnv", // the DOM canvas element ID, if you are providing your own
  displayMode: DisplayMode.Fixed, // the display mode
  pixelArt: true,
});

installAccessibility(game);

let player = new AccActor();
game.add(player);
await game.start();

let scrnReader = player.get(ScreenReaderComponent);
console.log(player);

console.log(scrnReader);

setTimeout(() => {
  scrnReader.text = "I am a test message";
}, 5000);

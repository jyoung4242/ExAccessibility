import { Actor, Color, Engine, KeyEvent, Keys } from "excalibur";
import { ScreenReaderComponent } from "../Lib/Accessibility";

export class AccActor extends Actor {
  accessibility: ScreenReaderComponent;
  constructor() {
    super({
      x: 100,
      y: 100,
      width: 50,
      height: 50,
      color: Color.Red,
    });

    this.accessibility = new ScreenReaderComponent({ role: "status", text: "A treasure chest appeared.", live: "polite" });
    this.addComponent(this.accessibility);
    console.log("done");
  }

  onInitialize(engine: Engine): void {
    console.log("asdfjasldkfj");

    engine.input.keyboard.on("press", (ev: KeyEvent) => {
      console.log(ev.key);

      if (ev.key == Keys.ArrowLeft) this.accessibility.text = "You moved left.";
      if (ev.key == Keys.ArrowRight) this.accessibility.text = "You moved right.";
      if (ev.key == Keys.ArrowUp) this.accessibility.text = "You moved up.";
      if (ev.key == Keys.ArrowDown) this.accessibility.text = "You moved down.";
    });
  }
}

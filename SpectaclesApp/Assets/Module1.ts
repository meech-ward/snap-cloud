import { SIK } from "SpectaclesInteractionKit.lspkg/SIK";
import { Supabase } from "./Supabase";

@component
export class DrawingComponent extends BaseScriptComponent {
  @input
  prefab: ObjectPrefab;

  @input
  supabase: Supabase;
  private labels: SceneObject[] = [];

  // prettier-ignore
  private asciiChars = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L", "M", "N", "O", "P", "Q", "R", "S", "T", "U", "V", "W", "X", "Y", "Z", "a", "b", "c", "d", "e", "f", "g", "h", "i", "j", "k", "l", "m", "n", "o", "p", "q", "r", "s", "t", "u", "v", "w", "x", "y", "z", "0", "1", "2", "3", "4", "5", "6", "7", "8", "9", "!", "@", "#", "$", "%", "^", "&", "*", "(", ")", "-", "_", "=", "+", "[", "]", "{", "}", "|", "\\", ";", ":", "'", "\"", ",", ".", "<", ">", "/", "?", "~", "`", "█", "▓", "▒", "░", "●", "★"];
  private isDrawing = false;
  private lastRecordedPosition: vec3 | null = null;
  private minDistance: number = 1.0;

  onAwake() {
    this.createEvent("OnStartEvent").bind(() => {
      this.onStart();
    });
  }

  onStart() {
    // Retrieve HandInputData from SIK's definitions.
    let handInputData = SIK.HandInputData;

    // Fetch the TrackedHand for left and right hands.
    let leftHand = handInputData.getHand("left");
    let rightHand = handInputData.getHand("right");

    rightHand.onPinchDown.add(() => {
      this.isDrawing = true;
      this.lastRecordedPosition = null;
    });

    rightHand.onPinchUp.add(() => {
      this.isDrawing = false;
    });

    this.createEvent("UpdateEvent").bind(() => {
      if (!this.isDrawing || !rightHand.isTracked()) {
        return;
      }
      const currentPos = rightHand.indexTip.position;

      if (
        this.lastRecordedPosition === null ||
        this.getDistance(currentPos, this.lastRecordedPosition) >= this.minDistance
      ) {
        this.createCharacterAt(currentPos);
        this.lastRecordedPosition = currentPos;
      }
    });
  }

  private createCharacterAt(position: vec3) {
    const charObj = this.prefab.instantiate(this.sceneObject);
    charObj.getTransform().setWorldPosition(position);

    this.labels.push(charObj);

    const randomCharacter = this.asciiChars[Math.floor(Math.random() * this.asciiChars.length)];

    const text3d = charObj.getComponent("Component.Text3D");
    text3d.text = randomCharacter;

    this.supabase.broadcast(randomCharacter, position.x, position.y, position.z);
  }

  private getDistance(a: vec3, b: vec3): number {
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    const dz = a.z - b.z;
    return Math.sqrt(dx * dx + dy * dy + dz * dz);
  }

  newScene() {
    for (const label of this.labels) {
      label.destroy();
    }
    this.labels = [];
    this.supabase.broadcastNewScene();
  }
}

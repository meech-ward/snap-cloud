import { SIK } from "SpectaclesInteractionKit.lspkg/SIK";
import {
  createClient as _createClient,
  SupabaseClient,
  RealtimeChannel,
} from "SupabaseClient.lspkg/supabase-snapcloud";

function createClient(url: string, publicToken: string) {
  const options = {
    realtime: {
      // Temporary fix due to a known alpha limitation, set the heartbeatIntervalMs to 2500
      heartbeatIntervalMs: 2500,
    },
  };
  return _createClient(url, publicToken, options);
}
@component
export class DrawingComponent extends BaseScriptComponent {
  @input
  prefab: ObjectPrefab;

  @input
  supabaseProject: SupabaseProject;

  private client: SupabaseClient;
  private channel: RealtimeChannel;

  private isDrawing = false;
  private lastRecordedPosition: vec3 | null = null;
  private minDistance: number = 1.0;
  private rightHand: any;

  private randomMatrixLookingCharacter() {
    return this.matrixLookingCharacters[
      Math.floor(Math.random() * this.matrixLookingCharacters.length)
    ];
  }

  private getDistance(a: vec3, b: vec3): number {
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    const dz = a.z - b.z;
    return Math.sqrt(dx * dx + dy * dy + dz * dz);
  }

  _onStart() {
    let handInputData = SIK.HandInputData;

    let rightHand = handInputData.getHand("right");
    this.rightHand = rightHand;
    rightHand.onPinchDown.add(() => {
      this.isDrawing = true;
      this.lastRecordedPosition = null;
    });

    rightHand.onPinchUp.add(() => {
      this.isDrawing = false;
    });
  }

  onAwake() {
    this.createEvent("OnStartEvent").bind(() => {
      this._onStart();
      this.onStart();
    });
  }

  // prettier-ignore
  private matrixLookingCharacters = [
    "ｱ", "ｲ", "ｳ", "ｴ", "ｵ",
    "ｶ", "ｷ", "ｸ", "ｹ", "ｺ",
    "ｻ", "ｼ", "ｽ", "ｾ", "ｿ",
    "ﾀ", "ﾁ", "ﾂ", "ﾃ", "ﾄ",
    "ﾅ", "ﾆ", "ﾇ", "ﾈ", "ﾉ",
    "ﾊ", "ﾋ", "ﾌ", "ﾍ", "ﾎ",
    "ﾏ", "ﾐ", "ﾑ", "ﾒ", "ﾓ",
    "ﾔ",       "ﾕ",      "ﾖ",
    "ﾗ", "ﾘ", "ﾙ", "ﾚ", "ﾛ",
    "ﾜ",           "ｦ", "ﾝ",
    "Ａ", "Ｂ", "Ｃ", "Ｄ", "Ｅ", "Ｆ", "Ｇ",
    "Ｈ", "Ｉ", "Ｊ", "Ｋ", "Ｌ", "Ｍ", "Ｎ",
    "Ｏ", "Ｐ", "Ｑ", "Ｒ", "Ｓ", "Ｔ", "Ｕ",
    "Ｖ", "Ｗ", "Ｘ", "Ｙ", "Ｚ",
    "０", "１", "２", "３", "４", "５", "６", "７", "８", "９",
    "§", "¶", "Ç", "Ñ", "Ξ", "Ж", "Ш", "Φ", "Ω", "ψ", "Σ"
  ];

  onStart() {
    let handInputData = SIK.HandInputData;
    let rightHand = handInputData.getHand("right");

    this.createEvent("UpdateEvent").bind(() => {
      if (!rightHand.isPinching()) {
        return;
      }
      const position = this.rightHand.indexTip.position;

      const label = this.prefab.instantiate(this.sceneObject);
      label.getTransform().setWorldPosition(position);

      const randomCharacter = this.randomMatrixLookingCharacter();

      const text3d = label.getComponent("Component.Text3D");
      text3d.text = randomCharacter;
    });
  }
}

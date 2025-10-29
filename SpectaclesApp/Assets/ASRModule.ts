import { DrawingComponent } from "./Module1";
import { Supabase } from "./Supabase";

@component
export class AsrExample extends BaseScriptComponent {
  @input
  drawingComponent: DrawingComponent;

  @input
  supabase: Supabase;

  private asrModule = require("LensStudio:AsrModule");
  

  private onTranscriptionUpdate(eventArgs: AsrModule.TranscriptionUpdateEvent) {
    print(
      `onTranscriptionUpdateCallback text=${eventArgs.text}, isFinal=${eventArgs.isFinal}`
    );

    if (eventArgs.isFinal) {
      if (eventArgs.text.toLowerCase().includes("new")) {
        print("new scene");
        this.drawingComponent.newScene();
      }
      if (eventArgs.text.toLowerCase().includes("generate")) {
        this.supabase.createImage();
      }
    }
  }

  private onTranscriptionError(eventArgs: AsrModule.AsrStatusCode) {
    print(`onTranscriptionErrorCallback errorCode: ${eventArgs}`);
    switch (eventArgs) {
      case AsrModule.AsrStatusCode.InternalError:
        print("stopTranscribing: Internal Error");
        break;
      case AsrModule.AsrStatusCode.Unauthenticated:
        print("stopTranscribing: Unauthenticated");
        break;
      case AsrModule.AsrStatusCode.NoInternet:
        print("stopTranscribing: No Internet");
        break;
    }
  }

  onAwake(): void {
    const options = AsrModule.AsrTranscriptionOptions.create();
    options.silenceUntilTerminationMs = 1000;
    options.mode = AsrModule.AsrMode.Balanced;
    options.onTranscriptionUpdateEvent.add((eventArgs) =>
      this.onTranscriptionUpdate(eventArgs)
    );
    options.onTranscriptionErrorEvent.add((eventArgs) =>
      this.onTranscriptionError(eventArgs)
    );

    this.asrModule.startTranscribing(options);
  }

  private stopSession(): void {
    this.asrModule.stopTranscribing();
  }
}

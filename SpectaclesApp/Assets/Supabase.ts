import { createClient, SupabaseClient, RealtimeChannel } from "SupabaseClient.lspkg/supabase-snapcloud";
import type { Database, Tables } from "./DatabaseTypes";
@component
export class Supabase extends BaseScriptComponent {
  @input
  supabaseProject: SupabaseProject;

  private client: SupabaseClient<Database>;
  private channel: RealtimeChannel;
  private uid;

  private currentDrawing: Tables<"drawings"> | null = null;

  onAwake() {
    this.createEvent("OnStartEvent").bind(() => {
      this.onStart();
    });
  }

  onStart() {
    this.initSupabase();
  }

  async initSupabase() {
    const options = {
      realtime: {
        // Temporary fix due to a known alpha limitation, set the heartbeatIntervalMs to 2500
        heartbeatIntervalMs: 2500,
      },
    };
    this.client = createClient(this.supabaseProject.url, this.supabaseProject.publicToken, options);
    if (this.client) {
      await this.signInUser();
    }
    this.channel = this.client.channel("ascii-channel");
    this.channel.subscribe();
  }

  async signInUser() {
    const { data, error } = await this.client.auth.signInWithIdToken({
      provider: "snapchat",
      token: "",
    });
    if (error) {
      print("Sign in error: " + JSON.stringify(error));
    } else {
      const { user, session } = data;
      this.uid = JSON.stringify(user.id).replace(/^"(.*)"$/, "$1");
      print("Signed in user: " + JSON.stringify(user));
    }
  }

  private isCreatingDrawing = false;
  async broadcast(character: string, x: number, y: number, z: number) {
    this.channel
      .send({
        type: "broadcast",
        event: "new-character",
        payload: { character: character, x: x, y: y, z: z },
      })
      .then((resp) => console.log(resp));

    if (!this.currentDrawing && !this.isCreatingDrawing) {
      this.isCreatingDrawing = true;
      const { error, data } = await this.client.from("drawings").insert({}).select().single();
      if (error) {
        print("Error creating drawing: " + JSON.stringify(error));
        this.isCreatingDrawing = false;
        return;
      }
      this.currentDrawing = data;
      this.isCreatingDrawing = false;
    }

    await this.client.from("positions").insert({
      drawing_id: this.currentDrawing.id,
      character: character,
      x: x,
      y: y,
      z: z,
    });
  }

  broadcastNewScene() {
    this.channel
      .send({
        type: "broadcast",
        event: "new-scene",
      })
      .then((resp) => console.log(resp));

    this.currentDrawing = null;
  }

  async createImage() {
    if (!this.currentDrawing) {
      return;
    }

    await this.client.functions.invoke("clever-worker", {
      method: "POST",
      body: {
        drawing_id: this.currentDrawing.id,
      },
    });
  }

  onDestroy() {}
}

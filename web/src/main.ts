import "./style.css";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  "https://frakfxlvqjchastkqidl.snapcloud.dev",
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZyYWtmeGx2cWpjaGFzdGtxaWRsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjA0OTE2NTEsImV4cCI6MjA3NjA2NzY1MX0.aTFcl8CIDI_0ur4Vn2MJV1joKC2Vu66tjbrB6JW1h4k"
);

const channel = supabase.channel('ascii-channel');

const appDiv = document.querySelector<HTMLDivElement>("#app")!;
const containerDiv = document.querySelector<HTMLDivElement>("#container")!;
const OFFSET = 5000; 

channel.on("broadcast", { event: "new-character" }, (data) => {

  const { x, y, z, character } = data.payload;
  const div = document.createElement("div");
  div.className = "item";
  div.textContent = `${character}`;
  appDiv.appendChild(div);
























  

  const fontSize = (z + 100) / 2;
  const spacingRatio = 5 / 6;



  

  // Position using offset with proportional spacing
  div.style.left = x * fontSize * spacingRatio + OFFSET + "px";
  div.style.top = y * -fontSize * spacingRatio + OFFSET + "px";
  div.style.fontSize = fontSize + "px";

});

channel.on("broadcast", { event: "new-scene" }, (payload) => {
  console.log("new-scene", payload);
  const items = appDiv.querySelectorAll(".item");
  items.forEach((item) => item.remove());
});

channel.subscribe();

// Center viewport on (0,0) initially
containerDiv.scrollLeft = OFFSET - containerDiv.clientWidth / 2;
containerDiv.scrollTop = OFFSET - containerDiv.clientHeight / 2;


import { assertEquals, assertStringIncludes } from "@std/assert";
import { server } from "./main.js";

const PORT = 8000;
const BASE_URL = `http://localhost:${PORT}`;

Deno.test({
  name: "GET /config returns configuration json",
  async fn() {
    const res = await fetch(`${BASE_URL}/config`);
    assertEquals(res.status, 200);
    const data = await res.json();
    assertEquals(typeof data.maxAudioDuration, "number");
    assertEquals(typeof data.maxConcurrentAudio, "number");
  },
});

Deno.test({
  name: "GET /sounds-files returns list of audio files",
  async fn() {
    const res = await fetch(`${BASE_URL}/sounds-files`);
    assertEquals(res.status, 200);
    const data = await res.json();
    assertEquals(Array.isArray(data), true);
    assertEquals(data.includes("beep.mp3"), true);
  },
});

Deno.test({
  name: "GET /dynamic-styles.css returns CSS stylesheet",
  async fn() {
    const res = await fetch(`${BASE_URL}/dynamic-styles.css`);
    assertEquals(res.status, 200);
    assertStringIncludes(res.headers.get("content-type"), "text/css");
    const text = await res.text();
    assertStringIncludes(text, "--bg-color");
    assertStringIncludes(text, "--btn-bg-color");
  },
});

Deno.test({
  name: "POST /upload-audio rejects empty upload",
  async fn() {
    const formData = new FormData();
    const res = await fetch(`${BASE_URL}/upload-audio`, {
      method: "POST",
      body: formData,
    });
    assertEquals(res.status, 400);
    const data = await res.json();
    assertEquals(data.error, "No file uploaded.");
  },
});

Deno.test({
  name: "POST /upload-audio rejects invalid file extensions",
  async fn() {
    const formData = new FormData();
    const blob = new Blob(["not an audio file"], { type: "text/plain" });
    formData.append("audioFile", blob, "malicious.txt");

    const res = await fetch(`${BASE_URL}/upload-audio`, {
      method: "POST",
      body: formData,
    });
    assertEquals(res.status, 400);
    const data = await res.json();
    assertStringIncludes(data.error, "Only audio files");
  },
});

Deno.test({
  name: "POST /upload-audio successfully uploads and sanitizes audio file",
  async fn() {
    const formData = new FormData();
    const dummyAudioContent = new Uint8Array([0xFF, 0xFB, 0x90, 0x64]); // Dummy mp3 header bytes
    const blob = new Blob([dummyAudioContent], { type: "audio/mpeg" });
    formData.append("audioFile", blob, "../../test_sound-123.mp3");

    const res = await fetch(`${BASE_URL}/upload-audio`, {
      method: "POST",
      body: formData,
    });
    assertEquals(res.status, 200);
    const data = await res.json();
    assertEquals(data.filename, "test_sound-123.mp3");

    // Clean up created test file
    try {
      await Deno.remove(`./public/sounds/test_sound-123.mp3`);
    } catch (_e) {
      // ignore
    }
  },
});

// Close server after tests complete
Deno.test({
  name: "Cleanup server",
  fn() {
    server.close();
  },
  sanitizeResources: false,
  sanitizeOps: false,
});

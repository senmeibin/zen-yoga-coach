// Copies the MediaPipe wasm runtime out of node_modules so it is served from our own site.
import {cpSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const p=u=>fileURLToPath(new URL(u,import.meta.url));
cpSync(p('../node_modules/@mediapipe/tasks-vision/wasm'),p('../static/wasm'),{recursive:true});

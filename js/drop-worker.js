/* Runs the Last Drop bot off the main thread so the water stays smooth while it thinks. */
importScripts('games/drop.js', 'games/drop-ai.js');

self.onmessage = e => {
  const { id, state, level } = e.data;
  try {
    self.postMessage({ id, ok: true, move: self.DropAI.think(state, level) });
  } catch (err) {
    self.postMessage({ id, ok: false, error: String(err && err.message || err) });
  }
};

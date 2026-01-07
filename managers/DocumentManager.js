import * as Y from "yjs";

class DocumentManager {
  constructor() {
    this.doc = new Y.Doc();
    this.awareness = new Map(); // Store awareness states
  }

  getDoc() {
    return this.doc;
  }

  // Get the full document state as Uint8Array
  getStateVector() {
    return Y.encodeStateVector(this.doc);
  }

  // Get full document state
  getFullState() {
    return Y.encodeStateAsUpdate(this.doc);
  }

  // Apply an update from a client
  applyUpdate(update) {
    Y.applyUpdate(this.doc, new Uint8Array(update));
  }

  // Get diff between client state and server state
  getDiff(clientStateVector) {
    return Y.encodeStateAsUpdate(this.doc, new Uint8Array(clientStateVector));
  }

  // Update awareness
  updateAwareness(clientId, state) {
    if (state === null) {
      this.awareness.delete(clientId);
    } else {
      this.awareness.set(clientId, state);
    }
  }

  // Get all awareness states
  getAwarenessStates() {
    return Object.fromEntries(this.awareness);
  }

  // Remove awareness for a client
  removeAwareness(clientId) {
    this.awareness.delete(clientId);
  }
}

export default new DocumentManager();
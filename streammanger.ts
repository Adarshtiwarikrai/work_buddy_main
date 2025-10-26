// lib/StreamManager.js
class StreamManager {
    #streams = new Map(); // Private streams map
  
    add(stream.id, metadata = {}) {
      this.#streams.set(stream.id,  metadata );
      return stream.id;
    }
  
    get(id) {
      return this.#streams.get(id) || null;
    }
  
    getMetadata(id) {
      return this.#streams.get(id) || {};
    }
  
    // remove(id) {
    //   const entry = this.#streams.get(id);
    //   if (entry) {
    //     entry.stream.getTracks().forEach(track => track.stop());
    //     this.#streams.delete(id);
    //   }
    // }
  
    getAllIds() {
      return Array.from(this.#streams.keys());
    }
  }
  
  export const streamManager = new StreamManager();
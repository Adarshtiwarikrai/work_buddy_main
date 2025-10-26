"use strict";
var __classPrivateFieldGet = (this && this.__classPrivateFieldGet) || function (receiver, state, kind, f) {
    if (kind === "a" && !f) throw new TypeError("Private accessor was defined without a getter");
    if (typeof state === "function" ? receiver !== state || !f : !state.has(receiver)) throw new TypeError("Cannot read private member from an object whose class did not declare it");
    return kind === "m" ? f : kind === "a" ? f.call(receiver) : f ? f.value : state.get(receiver);
};
var _StreamManager_streams;
Object.defineProperty(exports, "__esModule", { value: true });
exports.streamManager = void 0;
// lib/StreamManager.js
class StreamManager {
    constructor() {
        _StreamManager_streams.set(this, new Map()); // Private streams map
    }
    add(stream, id, metadata = {}) {
        __classPrivateFieldGet(this, _StreamManager_streams, "f").set(stream.id, metadata);
        return stream.id;
    }
    get(id) {
        return __classPrivateFieldGet(this, _StreamManager_streams, "f").get(id) || null;
    }
    getMetadata(id) {
        return __classPrivateFieldGet(this, _StreamManager_streams, "f").get(id) || {};
    }
    // remove(id) {
    //   const entry = this.#streams.get(id);
    //   if (entry) {
    //     entry.stream.getTracks().forEach(track => track.stop());
    //     this.#streams.delete(id);
    //   }
    // }
    getAllIds() {
        return Array.from(__classPrivateFieldGet(this, _StreamManager_streams, "f").keys());
    }
}
_StreamManager_streams = new WeakMap();
exports.streamManager = new StreamManager();

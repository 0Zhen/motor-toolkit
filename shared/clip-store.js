/* Motor Toolkit — hand a recorded signal from one tool to another.

   Uses IndexedDB (same origin, so every tool page shares it). A 10 s
   recording at 48 kHz is 480 000 samples, too big for sessionStorage.

   MTClipStore.save({ sampleRate, samples: Float32Array, source }) → Promise
   MTClipStore.load() → Promise<clip | null>                                */
var MTClipStore = (function () {
  'use strict';
  var DB = 'motor-toolkit', STORE = 'clips', KEY = 'last';

  function open() {
    return new Promise(function (resolve, reject) {
      if (!window.indexedDB) { reject(new Error('IndexedDB not available')); return; }
      var req = indexedDB.open(DB, 1);
      req.onupgradeneeded = function () { req.result.createObjectStore(STORE); };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error); };
    });
  }

  function run(mode, fn) {
    return open().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(STORE, mode), req = fn(tx.objectStore(STORE));
        tx.oncomplete = function () { db.close(); resolve(req.result); };
        tx.onerror = tx.onabort = function () { db.close(); reject(tx.error); };
      });
    });
  }

  return {
    save: function (clip) {
      clip.savedAt = Date.now();
      return run('readwrite', function (s) { return s.put(clip, KEY); });
    },
    load: function () {
      return run('readonly', function (s) { return s.get(KEY); }).then(function (c) { return c || null; });
    },
  };
})();

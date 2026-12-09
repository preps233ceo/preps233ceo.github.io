/* google.script.* for the web demo: answered by the in-browser engine in the parent page. */
(function () {
  var bridge = window.__desktop || (window.parent && window.parent !== window && window.parent.__desktop); window.__desktop = bridge;
  function builder() {
    var s = { ok: null, fail: null, uo: undefined }, o;
    o = new Proxy({}, {
      get: function (_, k) {
        if (k === 'withSuccessHandler') return function (f) { s.ok = f; return o; };
        if (k === 'withFailureHandler') return function (f) { s.fail = f; return o; };
        if (k === 'withUserObject') return function (u) { s.uo = u; return o; };
        if (typeof k !== 'string' || k === 'then') return undefined;
        return function () {
          var args;
          try { args = JSON.parse(JSON.stringify([].slice.call(arguments))); }   // what Apps Script does to arguments (undefined fields dropped)
          catch (e) { throw new Error('Could not send the data to the server: ' + e.message); }
          var ok = s.ok, fail = s.fail, uo = s.uo;
          bridge.call(k, args).then(function (r) {
            if (r && r.ok) { if (ok) ok(r.value, uo); }
            else { var e = new Error(r && r.message || 'Something went wrong'); e.name = 'ScriptError'; if (fail) fail(e, uo); else console.error(e); }
          }, function (err) { var e = new Error(String(err && err.message || err)); if (fail) fail(e, uo); else console.error(e); });
        };
      }
    });
    return o;
  }
  var script = {
    url: { getLocation: function (cb) { setTimeout(function () { cb({ parameter: {}, parameters: {}, hash: '' }); }, 0); } },
    host: { close: function () {}, setHeight: function () {}, setWidth: function () {}, origin: location.origin, editor: { focus: function () {} } },
    history: { push: function () {}, replace: function () {}, setChangeHandler: function () {} }
  };
  Object.defineProperty(script, 'run', { get: builder });
  window.google = { script: script };
})();

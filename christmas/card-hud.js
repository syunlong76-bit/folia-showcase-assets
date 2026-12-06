// card-hud.js -- V11-A acceptance instrumentation (shared by the
// old-engine baseline harness and card-v11a.html). Active only
// with ?hud=1. It wraps the WebGL entry points the V11-A
// acceptance counts care about (texture uploads, buffer uploads,
// shader compiles) and tallies draw calls / frame times from a
// rAF loop. It changes no rendering behaviour; counts are read
// back through window.__hud.report().
(function(){
  "use strict";
  if (!new URLSearchParams(location.search).get('hud')) return;
  var counts = { texImage2D: 0, texSubImage2D: 0, bufferData: 0,
                 bufferSubData: 0, compileShader: 0, linkProgram: 0 };
  var frameDraws = 0, draws = [], frameMs = [], lastT = 0;
  function wrap(proto, name, fn){
    if (!proto || typeof proto[name] !== 'function') return;
    var orig = proto[name];
    proto[name] = function(){ fn(); return orig.apply(this, arguments); };
  }
  [window.WebGLRenderingContext, window.WebGL2RenderingContext].forEach(function(ctx){
    if (!ctx) return;
    Object.keys(counts).forEach(function(n){
      wrap(ctx.prototype, n, function(){ counts[n]++; });
    });
    ['drawElements', 'drawArrays', 'drawElementsInstanced',
     'drawArraysInstanced', 'drawElementsInstancedANGLE'].forEach(function(n){
      wrap(ctx.prototype, n, function(){ frameDraws++; });
    });
  });
  function loop(t){
    if (lastT){
      draws.push(frameDraws);
      frameMs.push(t - lastT);
      if (draws.length > 7200){ draws.shift(); frameMs.shift(); }
    }
    frameDraws = 0;
    lastT = t;
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
  function pct(arr, q){
    if (!arr.length) return 0;
    var a = arr.slice().sort(function(x, y){ return x - y; });
    return a[Math.min(a.length - 1, Math.floor(q * a.length))];
  }
  function avg(arr){
    if (!arr.length) return 0;
    var s = 0; for (var i = 0; i < arr.length; i++) s += arr[i];
    return s / arr.length;
  }
  window.__hud = {
    counts: counts,
    reset: function(){
      Object.keys(counts).forEach(function(k){ counts[k] = 0; });
      draws = []; frameMs = []; frameDraws = 0;
    },
    report: function(){
      return {
        texImage2D: counts.texImage2D,
        texSubImage2D: counts.texSubImage2D,
        bufferData: counts.bufferData,
        bufferSubData: counts.bufferSubData,
        compileShader: counts.compileShader,
        linkProgram: counts.linkProgram,
        frames: draws.length,
        drawAvg: Math.round(avg(draws) * 10) / 10,
        drawMax: draws.length ? Math.max.apply(null, draws) : 0,
        frameMsAvg: Math.round(avg(frameMs) * 100) / 100,
        frameMsP95: Math.round(pct(frameMs, 0.95) * 100) / 100
      };
    }
  };
  // visible overlay (the acceptance HUD; the A/B page shows it
  // live on the new-engine side)
  var el = document.createElement('div');
  el.style.cssText = 'position:fixed;left:8px;top:8px;z-index:99;pointer-events:none;' +
    'font:10px/1.5 Menlo,Consolas,monospace;color:#cfe8c8;background:rgba(8,14,8,.72);' +
    'padding:6px 8px;border-radius:6px;white-space:pre;';
  function paint(){
    var r = window.__hud.report();
    el.textContent = 'HUD tex ' + r.texImage2D + '/' + r.texSubImage2D +
      ' buf ' + r.bufferData + '/' + r.bufferSubData +
      '\ncompile ' + r.compileShader + ' link ' + r.linkProgram +
      ' draws/f ' + r.drawAvg + ' (max ' + r.drawMax + ')' +
      '\nframe ms avg ' + r.frameMsAvg + ' p95 ' + r.frameMsP95;
  }
  document.addEventListener('DOMContentLoaded', function(){
    document.body.appendChild(el);
    setInterval(paint, 500);
  });
})();

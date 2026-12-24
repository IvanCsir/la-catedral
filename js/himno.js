// El himno de Independiente Rivadavia de fondo en historia.html: sólo audio, bien bajito y en continuado. No se baja hasta que alguien toca el botón.
// El volumen pasa por Web Audio porque en iPhone no se puede cambiar el del <audio>.
export const ARCHIVO = 'historia/himno.mp3', VOLUMEN = .05;

export function crearHimno(alFallar, archivo = ARCHIVO) {
  const C = new (window.AudioContext || window.webkitAudioContext)(), son = new Audio(archivo), g = C.createGain(); let quiere = false, corte = 0;
  son.loop = true; g.gain.value = 0; C.createMediaElementSource(son).connect(g).connect(C.destination);
  return {
    prender(si) {
      quiere = si; clearTimeout(corte); g.gain.setTargetAtTime(si ? VOLUMEN : 0, C.currentTime, si ? .6 : .15);   // entra y sale de a poco
      if (!si) { corte = setTimeout(() => son.pause(), 700); return; }
      C.resume(); if (son.error) son.load(); son.play().catch(() => { if (quiere) alFallar(); });
    },
  };
}

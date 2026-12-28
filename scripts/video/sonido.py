"""El sonido del video, hecho desde cero (sin muestras ni música de nadie): bombo con platillo, redoblante, bajo y murmullo de tribuna, a 120 pulsos por minuto.
python3 scripts/video/sonido.py salida.wav. Los segundos de los golpes son los cortes de video.js: si se cambia uno, hay que cambiarlo acá."""
import sys, wave
import numpy as np
F, D = 44100, 89; N = F * D; rng = np.random.default_rng(13)
L = np.zeros(N); R = np.zeros(N)
def pon(x, t, v=1., pan=0.):
    i = int(t * F)
    if i < 0 or i >= N: return
    x = x[:N - i]; L[i:i + len(x)] += x * v * (1 - max(0, pan)); R[i:i + len(x)] += x * v * (1 + min(0, pan))
def seg(d): return np.arange(int(d * F)) / F
def banda(x, a, b):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / F); return np.fft.irfft(X * (1 / (1 + (a / np.maximum(f, 1)) ** 4)) * (1 / (1 + (f / b) ** 4)), len(x))
def ruido(d): return rng.standard_normal(int(d * F))
def bombo(v=1.):
    t = seg(.55); return v * (np.sin(2 * np.pi * (52 * t + 26 * (1 - np.exp(-t * 26)) / 6)) * np.exp(-t * 7.5) + banda(ruido(.55), 200, 1800) * np.exp(-t * 55) * .5)
def platillo(d=.16): t = seg(d); return banda(ruido(d), 5200, 15000) * np.exp(-t * (4.2 / d))
def redo(): t = seg(.14); return banda(ruido(.14), 900, 7500) * np.exp(-t * 30) + np.sin(2 * np.pi * 196 * t) * np.exp(-t * 36) * .4
def choque(d=2.6): t = seg(d); return banda(ruido(d), 2400, 14000) * np.exp(-t * 2.1)
def golpe(): t = seg(1.6); return np.sin(2 * np.pi * (38 * t + 5 * (1 - np.exp(-t * 14)))) * np.exp(-t * 2.6)
def barrida(d=.7): t = seg(d); k = t / d; return banda(ruido(d), 700, 6000) * np.sin(np.pi * k ** 1.6) ** 2
def subida(d): t = seg(d); k = t / d; return banda(ruido(d), 500, 7000) * k ** 3 * .8 + np.sin(2 * np.pi * (90 * t + 160 * t * t / d)) * k ** 2 * .25
def sierra(f, d, corte):
    t = seg(d); x = sum(np.sin(2 * np.pi * f * h * t * (1 + dt)) / h for h in range(1, 13) if f * h < corte * 2.5 for dt in (-.0025, .0025)); return banda(x, 30, corte)
def nota(m): return 440 * 2 ** ((m - 69) / 12)
SILENCIO = [(0, 4), (60, 65), (76, 77.5), (86.5, 89)]
calla = lambda t: any(a <= t < b for a, b in SILENCIO)
# percusión de tribuna: bombo en el pulso, platillo a contratiempo y el redoblante que repica
pasos = np.arange(0, D, .125); dibujo = [1, 0, 0, .55, 0, 0, .8, 0, 1, 0, .5, 0, .8, 0, 0, .35]; rep = [.9, .2, .35, .2, 1, .25, .4, .6, .9, .2, .35, .2, 1, .3, .7, .5]
for i, t in enumerate(pasos):
    if calla(t): continue
    if dibujo[i % 16]: pon(bombo(), t, .5 * dibujo[i % 16])
    if i % 4 == 2: pon(platillo(), t, .42, .25)
    if t >= 12 or t < 7.5: pon(redo(), t, .3 * rep[i % 16], -.2)
# la menor, fa, do y sol: dos segundos cada uno
ACORDES = [(45, (57, 60, 64)), (41, (57, 60, 65)), (36, (55, 60, 64)), (43, (55, 59, 62))]
for i, t in enumerate(np.arange(4, 88, 2)):
    b, ac = ACORDES[i % 4]; d = min(2.1, D - t); e = seg(d); env = np.minimum(1, e / .06) * np.minimum(1, (d - e) / .12)
    suave = calla(t); final = max(0, min(1, (88.4 - t) / 3))
    for j, m in enumerate(ac): pon(sierra(nota(m), d, 2200 if not suave else 800) * env, t, .062 * final, (-.4, 0, .4)[j]); 
    if not suave:
        for q in range(8): pon(sierra(nota(b), .24, 800) * np.exp(-seg(.24) * 7), t + q * .25, .11 * final * (1 if q % 2 == 0 else .7))
    else: pon(sierra(nota(b), d, 260) * env, t, .14 * final)
# una frase de vientos, arriba, donde hay que levantar
FRASE = [(0, 69, .5), (.5, 72, .25), (.75, 71, .25), (1, 72, .5), (1.5, 76, .5), (2, 77, .75), (2.75, 76, .25), (3, 72, 1), (4, 76, .5), (4.5, 79, .5), (5, 76, .5), (5.5, 72, .5), (6, 74, .75), (6.75, 72, .25), (7, 71, 1)]
for t0 in (4, 20, 36, 44, 52, 68, 76):
    for dt, m, d in FRASE:
        if not calla(t0 + dt): e = seg(d * .95); pon(sierra(nota(m), d * .95, 2600) * np.minimum(1, e / .02) * np.exp(-e * 1.6), t0 + dt, .13, .12)
# las torres que se prenden, los cortes y los golpes
for t in (1., 1.2, 1.42): pon(golpe(), t, .5); pon(platillo(.05), t, .3)
z = seg(2.4); pon(np.sign(np.sin(2 * np.pi * 100 * z)) * np.exp(-z * 1.4), 1.42, .012)
pon(subida(2.4), 1.6, .3)
for t in (4, 7.5, 12, 19, 23, 29, 32.5, 35.5, 40, 46.5, 56.5, 60, 65.5, 76, 77.5, 82.5): pon(golpe(), t, .5); pon(choque(), t, .11 if t not in (4, 35.5, 77.5, 82.5) else .22); pon(barrida(), t - .42, .2)
for t in (15.7, 24.95, 26.9): pon(barrida(.5), t, .13)
for t in (49, 50.5, 51.5, 53, 54, 55): pon(golpe(), t, .3); pon(choque(1.2), t, .06); pon(barrida(.3), t - .2, .12)
for i in range(6): pon(barrida(.4), 65.5 + i * 1.5 - .2, .13)
for i in range(9): pon(platillo(.05), 68.5 + .2 + i * .075, .25)
for i in range(10): pon(platillo(.07), 77.5 + i * .05, .22, (i % 5 - 2) / 3)
pon(subida(2), 63.5, .3); pon(subida(1.4), 76.1, .34)
# la tribuna: un murmullo que crece en los momentos fuertes
gente = banda(rng.standard_normal(N), 350, 1500); t = np.arange(N) / F
vol = .008 + sum(a * np.exp(-np.maximum(0, t - c) / s) * np.clip((t - c + .5) / .5, 0, 1) for c, a, s in ((4.2, .05, 1.8), (27, .035, 1.2), (35.8, .075, 2.4), (50.6, .05, 1), (52, .07, 1.6), (54.4, .09, 1.6), (64, .03, 1.5), (77.5, .05, 1.6), (83, .07, 2.6)))
gente *= vol * (1 + .25 * np.sin(2 * np.pi * .7 * t) * np.sin(2 * np.pi * .23 * t)); L += gente * 3; R += np.roll(gente, 900) * 3
x = np.stack([L, R], 1); x *= np.clip((89 - t) / 1.4, 0, 1)[:, None]; x = np.tanh(x / np.percentile(np.abs(x), 99.8) * 1.1); x *= .84 / np.abs(x).max()
with wave.open(sys.argv[1], 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(F); w.writeframes((x * 32767).astype('<i2').tobytes())

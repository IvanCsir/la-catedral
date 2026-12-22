import { sky, skyU } from './cielo.js';

// ---------- Nubes ----------
// Las de la foto de la portada. El recorrido común no las usa: solo la toma (scripts/toma-portada.js) y la entrada
// desde la portada, para que el cielo no cambie de golpe. skyU.dia: 1 de día, 0 de noche.
let nublado = false;
export function nubes() {
  if (nublado) return; nublado = true;
  const m = sky.material; skyU.dia = { value: 1 };
  m.fragmentShader = m.fragmentShader.replace('void main(){', `uniform float dia;
  float h2(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
  float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
  float fb(vec2 p){ float a=.5,s=0.; for(int i=0;i<7;i++){ s+=a*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p+7.3; a*=.5; } return s; }
  void main(){`).replace('if(d.y<0.) c = bottom;', `
    vec2 q = vec2(atan(d.z,d.x)*5.2, d.y*13.) + vec2(31.7,4.2);
    float grande = vn(q*1.1+5.7), n = fb(q*1.25);
    float cl = smoothstep(.545,.68, n*.72 + grande*.30);
    float sombra = smoothstep(-.05,.09, fb(q*1.25+vec2(0.,.35)) - n + .03);
    vec3 cc = mix(vec3(.62,.70,.82), vec3(.98,.985,1.), 1.-sombra*.75);
    cc = mix(vec3(.075,.10,.19), cc, dia);
    c = mix(c, cc, cl*mix(.42,.93,dia)*smoothstep(.0,.05,d.y));
    if(d.y<0.) c = bottom;`);
  m.needsUpdate = true;
}

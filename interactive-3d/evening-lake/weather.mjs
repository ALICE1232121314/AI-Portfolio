import * as T from 'three';
import { base } from './cel.mjs';
export function atmosphere(scene, U) {
  let seed = 12341;
  function rand() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  // Weather is occluded by the room: each drop is a billboard in exterior world space.
  const v = `attribute vec4 particle;varying vec2 q;varying float alpha,flavor;uniform float style;
 void main(){vec4 a=particle;float r=a.w;q=position.xy*2.;flavor=style;
 vec3 wp=a.xyz;vec2 size=vec2(.01);float tilt=0.;
 if(style<.5){float speed=4.9+r*5.5;wp.y=mod(a.y-tm*speed,7.5)-1.;wp.x+=.116*wp.y;tilt=-.116;size=vec2(.009,.233)*(.65+r);alpha=wet*(.22+.48*r);}
 else if(style<1.5){wp.y=mod(a.y-tm*(.37+r*.65),7.5)-1.;wp.x+=sin(tm*1.4+a.z*2.+r)*.277+wp.y*.19;wp.z+=.195*sin(2.*a.x+.87*tm);size=vec2(.014+.043*r);alpha=snow*(.489+.47*r);}
 else {wp+=vec3(.066*sin(tm*.384+r*8.),.088*sin(tm*.582+r*38.),.081*cos(tm*.51+r*16.));size=vec2(.0038+.011*r);alpha=(.64+.35*sin(tm*.88+54.*r))*(.22+day*(1.-cover)*.73+.3*bulbs);}
 vec4 screen=viewMatrix*vec4(wp,1.);screen.xy+=position.xy*size;screen.x-=position.y*size.y*tilt;alpha*=smoothstep(.036,.44,-screen.z);gl_Position=projectionMatrix*screen;}`;
  const f = `varying vec2 q;varying float alpha,flavor;void main(){float r=length(q);if(r>1.)discard;vec3 c=mix(vec3(.702,.833,1.),vec3(.991,.995,1.),step(.5,flavor));float k=1.-smoothstep(.38,1.,r);if(flavor>1.5){c=vec3(1.,.852,.469);k+=.3*exp(-min(abs(q.x),abs(q.y))*22.);}gl_FragColor=vec4(c,alpha*k);}`;
  const parts = [];
  for (const [style, n] of [
    [0, 3500],
    [1, 1840],
    [2, 237],
  ]) {
    const data = new Float32Array(4 * n);
    for (let i = 0; i < n; i++)
      data.set(
        style === 2
          ? [3.92 * rand() - 1.96, 0.3 + rand() * 3.52, rand() * 4.92, 0.15 + rand() * 0.85]
          : [17 * rand() - 8.5, rand() * 7.5, -0.213 - 9.22 * rand(), rand()],
        i * 4,
      );
    const g = new T.InstancedBufferGeometry(),
      plane = new T.PlaneGeometry(1, 1);
    g.index = plane.index;
    g.setAttribute('position', plane.attributes.position);
    g.setAttribute('particle', new T.InstancedBufferAttribute(data, 4));
    g.instanceCount = n;
    const m = new T.ShaderMaterial({
      vertexShader: base + v,
      fragmentShader: base + f,
      transparent: true,
      depthWrite: false,
      uniforms: { ...U, style: { value: style } },
      blending: style === 2 ? T.AdditiveBlending : T.NormalBlending,
    });
    const part = new T.Mesh(g, m);
    part.frustumCulled = false;
    part.renderOrder = 10 + style;
    scene.add(part);
    parts.push(part);
  }
  const pane = new T.Mesh(
    new T.PlaneGeometry(3.55, 3.386),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: U,
      vertexShader: `varying vec2 p;void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:
        base +
        `varying vec2 p;
 float drip(vec2 t,float rate){vec2 i=floor(t);t.y+=tm*rate*(.12+hash(vec2(i.x,2.)));i=floor(t);vec2 u=fract(t)-.5;float r=hash(i);u.x+=.21*sin(i.y+2.*i.x)+.02*sin(27.*u.y+tm);u.y+=.21*sin(i.y);u*=vec2(1.,.8);float d=length(u);float s=.038+.131*r;return step(.69,r)*((1.-smoothstep(.015,.042,abs(d-s)))*.34+1.-smoothstep(.008,.048,length(u-vec2(.023,-.029))));}
 void main(){float x=drip(p*vec2(66.,38.),.71)+drip(p*vec2(140.,85.),.135)*.86;float e=1.-smoothstep(.012,.122,min(p.y,.5-abs(p.x-.5))+.024*noise2(92.*p));gl_FragColor=vec4(.808,.937,1.,(.56+.44*day)*(wet*x*.42+snow*.27*e));}`,
    }),
  );
  pane.position.set(0, 2, -0.055);
  pane.renderOrder = 22;
  scene.add(pane);
  // Sunlit haze inside the window, built from translucent hand-cut strips.
  let rays = [];
  for (const [x, w, h] of [
    [1.24, 0.28, 3.03],
    [0.95, 0.055, 3.2],
    [0.576, 0.177, 3.1],
    [0.289, 0.035, 2.96],
    [-0.631, 0.153, 3.14],
    [-0.79, 0.024, 3.2],
  ]) {
    const g = new T.PlaneGeometry(1, 1);
    const m = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      forceSinglePass: true,
      blending: T.AdditiveBlending,
      uniforms: { ...U, cut: { value: new T.Vector3(x, w, h) } },
      vertexShader:
        base +
        `uniform vec3 cut;varying vec2 st;varying float opacity;void main(){st=uv;float t=1.-uv.y;vec3 p=vec3(cut.x+position.x*cut.y*(1.+t),cut.z,.215)-sun*t*3.51;opacity=smoothstep(.86,3.97,cameraPosition.z)*smoothstep(.0,.32,p.y);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader:
        base +
        `varying vec2 st;varying float opacity;void main(){float k=smoothstep(.0,.12,min(st.x,1.-st.x))*smoothstep(0.,.32,st.y)*smoothstep(.0,.05,1.-st.y);gl_FragColor=vec4(1.,.735,.388,.113*k*day*opacity*(1.-cover)*(.62+.38*gold));}`,
    });
    let ray = new T.Mesh(g, m);
    ray.frustumCulled = false;
    ray.renderOrder = 4;
    scene.add(ray);
    rays.push(ray);
  }
  // Soft, camera-facing glow sprites remain attached to physical light positions.
  const glows = [];
  for (const xyz of [
    [-1.995, 1.76, 3.481],
    [1.411, 1.57, 5.367],
    [0.24, 3.065, 3.59],
  ]) {
    let m = new T.ShaderMaterial({
      uniforms: U,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      vertexShader: `varying vec2 p;void main(){p=position.xy;vec4 a=modelViewMatrix*vec4(0.,0.,0.,1.);a.xy+=p*1.77;a.z+=.173;gl_Position=projectionMatrix*a;}`,
      fragmentShader:
        base + `varying vec2 p;void main(){gl_FragColor=vec4(1.,.603,.238,.41*exp(-dot(p,p)*22.)*bulbs);}`,
    });
    const obj = new T.Mesh(new T.PlaneGeometry(1, 1), m);
    obj.position.set(...xyz);
    obj.renderOrder = 20;
    scene.add(obj);
    glows.push(obj);
  }
  return () => {
    parts[0].visible = U.wet.value > 0.001;
    parts[1].visible = U.snow.value > 0.001;
    pane.visible = parts[0].visible || parts[1].visible;
    for (const g of glows) g.visible = U.bulbs.value > 0.01;
    for (const r of rays) r.visible = U.day.value > 0.02 && U.cover.value < 0.95;
  };
}

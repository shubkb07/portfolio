import {
  WebGLRenderer,
  PerspectiveCamera,
  Scene,
  Mesh,
  ShaderMaterial,
} from "three";
import { sculptureGeometry } from "./sculpture.mjs";
export function start(canvas) {
  const renderer = new WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  const scene = new Scene(),
    camera = new PerspectiveCamera(37, 1, 0.1, 30);
  camera.position.z = 6.8;
  const material = new ShaderMaterial({
    uniforms: { phase: { value: 0 } },
    vertexShader: `varying vec3 n; varying vec3 pos;
    void main(){n=normalMatrix*normal;vec4 p=modelViewMatrix*vec4(position,1.);pos=p.xyz;gl_Position=projectionMatrix*p;}`,
    fragmentShader: `varying vec3 n;varying vec3 pos; uniform float phase;
    void main(){vec3 N=normalize(n), V=normalize(-pos), R=reflect(-V,N);
    float band=sin(R.y*5.+R.x*2.+phase)*.5+.5;
    vec3 col=mix(vec3(.18,.11,.49),vec3(.78,.62,.99),band);
    col=mix(col,vec3(.97,.45,.20),smoothstep(.1,.95,R.x));
    col=mix(col,vec3(.20,.65,.98),smoothstep(.05,.95,-R.x));
    col*=.46+.54*max(0.,dot(N,normalize(vec3(-.35,.75,.9))));
    col+=vec3(.75,.84,1.)*smoothstep(.72,.96,sin(R.y*7.+R.x*1.5))*.55;
    col+=vec3(.83,.76,.65)*pow(1.-max(dot(V,N),0.),2.)*.65;
    gl_FragColor=vec4(col,1.);}`,
  });
  const geometries = new Map();
  const get = (i) => {
    if (!geometries.has(i)) geometries.set(i, sculptureGeometry(i));
    return geometries.get(i);
  };
  const mesh = new Mesh(get(0), material);
  scene.add(mesh);
  let w = 0,
    h = 0,
    angle = 0,
    form = 0,
    swap = 1;
  return ({ width, height, t, progress, x, y, index, gentle }) => {
    if (width !== w || height !== h) {
      w = width;
      h = height;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    if (index !== form) {
      form = index;
      mesh.geometry = get(index);
      swap = gentle ? 1 : 0.78;
    }
    swap += (1 - swap) * 0.085;
    angle = t * 0.17 + progress * 1.85 + x * 0.38;
    mesh.rotation.set(
      0.32 + Math.sin(t * 0.22) * 0.13 + progress * 0.46 + y * 0.28,
      angle,
      -0.55 + progress * 0.28 + x * 0.1,
    );
    mesh.scale.setScalar(swap * Math.min(1, w / h));
    material.uniforms.phase.value = progress * 0.9;
    renderer.render(scene, camera);
  };
}

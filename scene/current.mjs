import {
  WebGLRenderer,
  Scene,
  OrthographicCamera,
  BufferGeometry,
  Float32BufferAttribute,
  ShaderMaterial,
  LineSegments,
  AdditiveBlending,
} from "three";
export function createField(canvas) {
  const renderer = new WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  const scene = new Scene(),
    camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
  camera.position.z = 2;
  const points = [];
  for (let k = 0; k <= 160; k++)
    for (let j = 0; j < 200; j++)
      points.push(j / 200, k / 160, 0, (j + 1) / 200, k / 160, 0);
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(points, 3));
  const uniforms = {
    clock: { value: 0 },
    mx: { value: 0 },
    my: { value: 0 },
    progress: { value: 0 },
  };
  const material = new ShaderMaterial({
    uniforms,
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
    vertexShader: `uniform float clock,mx,my,progress;
 varying vec3 tint;
 void main(){
 float t=position.x,v=position.y;
 float x=t*2.24-1.12;
 float y=.11+.44*sin(5.8*t+v*2.55-.85+.58*sin(clock*.82)+mx*.42)+.23*sin(t*10.-v*2.2+clock*.56)+.13*sin(v*4.+t*4.)+.16*(v-.5);
 y+=.36*my*exp(-4.*(x-mx)*(x-mx))-.28*progress;
 tint=vec3(.29+.52*pow(abs(sin(v*5.+t*3.)),2.),.32+.62*pow(abs(sin(t*3.2+.25)),4.),1.);
 gl_Position=vec4(x,y,0.,1.);
 }`,
    fragmentShader: `varying vec3 tint;void main(){gl_FragColor=vec4(tint,.33);}`,
  });
  const lines = new LineSegments(geometry, material);
  lines.frustumCulled = false;
  scene.add(lines);
  let width, height;
  return (w, h, time, x, y, scroll) => {
    if (w !== width || h !== height) {
      renderer.setSize(w, h, false);
      width = w;
      height = h;
    }
    uniforms.clock.value = time;
    uniforms.mx.value = x;
    uniforms.my.value = y;
    uniforms.progress.value = scroll;
    renderer.render(scene, camera);
  };
}

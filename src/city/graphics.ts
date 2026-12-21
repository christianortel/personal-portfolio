import * as T from "three";
export { setGraphicsQuality } from "./activityGraphics";

// Ultra's contact and color pass. No second draw of the city or G-buffer.
// Pair opposite samples to reject gradients across flat, oblique surfaces.
export function contactPass() {
  const target = new T.WebGLRenderTarget(1, 1, {
    depthTexture: new T.DepthTexture(1, 1),
    samples: 2,
  });
  const size = new T.Vector2();
  const shader = new T.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: {
      colorMap: { value: target.texture },
      depthMap: { value: target.depthTexture },
      screen: { value: size },
      nearFar: { value: new T.Vector2() },
      focal: { value: 1 },
    },
    vertexShader: `varying vec2 at;
 void main(){at=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `uniform sampler2D colorMap,depthMap;
 uniform vec2 screen,nearFar;
 uniform float focal;
 varying vec2 at;
 float distanceAt(vec2 p){
   float z=texture2D(depthMap,p).r;
   return nearFar.x*nearFar.y/(nearFar.y-z*(nearFar.y-nearFar.x));
 }
 float contact(float delta){return smoothstep(.018,.18,delta)*(1.-smoothstep(.25,1.12,delta));}
 void main(){
   vec3 c=texture2D(colorMap,at).rgb;
   float depth=distanceAt(at);
   float radius=clamp(.46*focal/depth,1.5,32.);
   float occlusion=0.;
   if(depth<55.){
     vec2 dir=vec2(1.,0.);
     for(int i=0;i<8;i++){
       vec2 offset=dir*radius*(float(i)+1.)/(screen*8.);
       float a=depth-distanceAt(at+offset),b=depth-distanceAt(at-offset);
       occlusion+=(contact(a)+contact(b))*smoothstep(.02,.12,abs(a+b));
       dir=mat2(-.7374,.6755,-.6755,-.7374)*dir;
     }
   }
   float contactShade=min(.34,.052*occlusion)*(1.-smoothstep(29.,55.,depth));
   c*=1.-vec3(1.,.91,.76)*contactShade;

   // Split-tone the midrange in linear light. Preserve black, white and
   // primary sign colors; the grade rolls away towards the horizon.
   float luma=dot(c,vec3(.2126,.7152,.0722));
   float amount=1.-smoothstep(32.,88.,depth);
   vec3 grade=mix(vec3(-.06,.012,.12),vec3(.105,.035,-.065),smoothstep(.06,.55,luma));
   c+=amount*c*(1.-c)*(grade+.095*(luma-.37));
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
 }`,
  });
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), shader);
  quad.frustumCulled = false;
  const ortho = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  return {
    render(renderer: T.WebGLRenderer, scene: T.Scene, camera: T.PerspectiveCamera) {
      const previous = renderer.getRenderTarget();
      renderer.getDrawingBufferSize(size);
      target.setSize(size.x, size.y);
      shader.uniforms.nearFar.value.set(camera.near, camera.far);
      shader.uniforms.focal.value = camera.projectionMatrix.elements[5] * size.y * 0.5;
      renderer.setRenderTarget(target);
      try {
        renderer.render(scene, camera);
      } finally {
        renderer.setRenderTarget(previous);
      }
      renderer.render(quad, ortho);
    },
    dispose() {
      target.dispose();
      shader.dispose();
      quad.geometry.dispose();
    },
  };
}

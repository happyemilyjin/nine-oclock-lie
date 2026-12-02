// 2D finish: ink lines from normals + depth (sets only), bloom, grade, paper grain, vignette, speed lines.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
export class Post {
  constructor(r, scene, cam) {
    this.r = r; this.scene = scene; this.cam = cam;
    const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
    this.comp = new EffectComposer(r, rt); this.comp.addPass(new RenderPass(scene, cam));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.42, 0.5, 1.05); this.comp.addPass(this.bloom);
    this.nrt = new THREE.WebGLRenderTarget(4, 4, { depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) });
    this.nmat = new THREE.MeshNormalMaterial();
    this.mask = new THREE.MeshBasicMaterial({ color: '#8080ff', blending: THREE.NoBlending, opacity: 0, transparent: true, depthWrite: true });
    this.ink = new ShaderPass({
      uniforms: { tDiffuse: { value: null }, tN: { value: null }, tD: { value: null }, px: { value: new THREE.Vector2() }, near: { value: 0.1 }, far: { value: 100 }, time: { value: 0 }, tint: { value: new THREE.Color('#fff') }, sat: { value: 1.1 }, vig: { value: 0.5 }, flash: { value: 0 }, lines: { value: 0 }, sepia: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: /* glsl */`
        varying vec2 vUv; uniform sampler2D tDiffuse,tN,tD; uniform vec2 px; uniform float near,far,time,sat,vig,flash,lines,sepia; uniform vec3 tint;
        float dep(vec2 u){ float z=texture2D(tD,u).x*2.-1.; return 2.*near*far/(far+near-z*(far-near)); }
        float hash(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
        void main(){
          vec3 c = texture2D(tDiffuse,vUv).rgb;
          vec4 n0=texture2D(tN,vUv); float d0=dep(vUv); float e=0., ed=0.;
          vec2 o[4]; o[0]=vec2(px.x,0.);o[1]=vec2(-px.x,0.);o[2]=vec2(0.,px.y);o[3]=vec2(0.,-px.y);
          float env = step(0.5,n0.a);
          for(int i=0;i<4;i++){ vec4 n=texture2D(tN,vUv+o[i]); float d=dep(vUv+o[i]); e+=length(n.rgb-n0.rgb)*step(0.5,n.a)*env; ed+=max(0.,(d-d0)/d0); }
          float fade = 1.-smoothstep(10.,26.,d0);
          float k = max(smoothstep(0.45,0.95,e)*0.75, smoothstep(0.05,0.12,ed)*env)*fade;
          c = mix(c, c*0.26+vec3(.006,.004,.01), k*0.8);
          float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,sat)*tint;
          c = mix(c, vec3(l)*vec3(1.08,.95,.78), sepia);
          c = c/(1.+max(vec3(0.),c-0.75)*0.9);
          vec2 q=vUv-.5; c*=1.-vig*smoothstep(.22,.95,length(q*vec2(1.,.85))*1.25);
          if(lines>0.001){ float a=atan(q.y,q.x); float n=hash(vec2(floor(a*70.),floor(time*14.))); float r=length(q*vec2(1.5,1.)); c=mix(c,vec3(1.),lines*step(.62,n)*smoothstep(.34+.2*n,.75,r)); }
          c += (hash(vUv*vec2(931.,577.)+fract(time))-.5)*.012;
          c = mix(c, vec3(1.), flash);
          gl_FragColor = vec4(max(c,0.),1.);
          #include <colorspace_fragment>
        }` });
    this.comp.addPass(this.ink); this.u = this.ink.uniforms;
  }
  size(w, h, pr) { this.comp.setPixelRatio(pr); this.comp.setSize(w, h); const W = w * pr | 0, H = h * pr | 0; this.nrt.setSize(W, H); this.u.px.value.set(1.1 / W * Math.max(1, pr * .8), 1.1 / H * Math.max(1, pr * .8)); }
  render(t, chars, hide) {
    const { r, scene, cam } = this, bg = scene.background; scene.background = null;
    const vis = chars.filter(c => c.group.visible); vis.forEach(c => c.group.visible = false);
    const hv = hide.map(o => o.visible); hide.forEach(o => o.visible = false);
    const auto = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false;
    r.setRenderTarget(this.nrt); r.setClearColor(0x8080ff, 1); r.clear(); scene.overrideMaterial = this.nmat; r.render(scene, cam);
    // characters write depth with alpha 0, so no set line is drawn across them
    vis.forEach(c => c.group.visible = true);
    const rest = scene.children.filter(o => o.visible && !o.isLight && !vis.some(c => c.group === o)); rest.forEach(o => o.visible = false);
    scene.overrideMaterial = this.mask; r.autoClear = false; r.render(scene, cam); r.autoClear = true; rest.forEach(o => o.visible = true);
    scene.overrideMaterial = null; r.setRenderTarget(null); r.shadowMap.autoUpdate = auto; hide.forEach((o, i) => o.visible = hv[i]); scene.background = bg;
    const u = this.u; u.tN.value = this.nrt.texture; u.tD.value = this.nrt.depthTexture; u.near.value = cam.near; u.far.value = cam.far; u.time.value = t % 100;
    this.comp.render();
  }
}

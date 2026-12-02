// Cel-shaded character material, ink outline hull, and the shared per-room light rig.
import * as THREE from 'three';

// One light rig, shared by every character. Rooms write into it.
export const RIG = {
  uDir: { value: new THREE.Vector3(0.5, 0.9, 0.8).normalize() },
  uLit: { value: new THREE.Color(1, 1, 1) },
  uShade: { value: new THREE.Color('#8f86b8') },
  uRim: { value: new THREE.Color('#bfe2ff') },
  uRimDir: { value: new THREE.Vector3(-0.8, 0.4, -0.6).normalize() },
  uTime: { value: 0 },
};

const vert = /* glsl */`
  #include <common>
  #include <skinning_pars_vertex>
  attribute vec3 aCol; attribute float aKind; attribute vec3 aTan;
  varying vec3 vN, vP, vCol, vT, vObj; varying float vKind; varying vec2 vUv2;
  void main(){
    vUv2 = uv; vCol = aCol; vKind = aKind; vObj = position;
    vec3 objectNormal = normal; vec3 transformed = position; vec3 objectTangent = aTan;
    #include <skinbase_vertex>
    #ifdef USE_SKINNING
      mat4 skinMatrix = mat4(0.0);
      skinMatrix += skinWeight.x * boneMatX; skinMatrix += skinWeight.y * boneMatY;
      skinMatrix += skinWeight.z * boneMatZ; skinMatrix += skinWeight.w * boneMatW;
      skinMatrix = bindMatrixInverse * skinMatrix * bindMatrix;
      objectNormal = (skinMatrix * vec4(objectNormal,0.)).xyz;
      objectTangent = (skinMatrix * vec4(objectTangent,0.)).xyz;
    #endif
    #include <skinning_vertex>
    vN = normalize(mat3(modelMatrix) * objectNormal);
    vT = mat3(modelMatrix) * objectTangent;
    vec4 w = modelMatrix * vec4(transformed,1.); vP = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;

const frag = /* glsl */`
  precision highp float;
  uniform vec3 uDir, uLit, uShade, uRim, uRimDir; uniform float uTime, uFace, uHasMap;
  uniform sampler2D uMap; uniform vec4 uMapXf; uniform float uTexMix;
  uniform vec4 uEyeL, uEyeR; uniform vec2 uEyeS; uniform vec4 uMouth; uniform vec3 uSkin; uniform float uBlink, uOpen; uniform vec3 uSkinShade; uniform float uFlash;
  varying vec3 vN, vP, vCol, vT, vObj; varying float vKind; varying vec2 vUv2;
  void main(){
    vec3 N = normalize(vN); if(!gl_FrontFacing) N = -N;
    vec3 V = normalize(cameraPosition - vP);
    vec3 L = normalize(uDir);
    vec3 base = vCol; float lumaKeep = 0.0; float ov = 0.0; vec3 ovc = vec3(0.);
    if(uHasMap > 0.5){
      vec4 t = texture2D(uMap, vUv2 * uMapXf.xy + uMapXf.zw);
      if(uFace > 0.5){ float front = smoothstep(0.0,0.02,vObj.z); ov = t.a*front; ovc = t.rgb; }
      else base = t.rgb;
    }
    #ifdef FACEFX
    { vec3 o = vObj; float lashK = 0.0;
      for(int i=0;i<2;i++){ vec4 e = i==0 ? uEyeL : uEyeR; vec2 d = (o.xy - e.xy)/uEyeS;
        float r = pow(abs(d.x),2.4) + pow(abs(d.y),2.4);
        if(r < 1.3 && o.z > e.z - 0.006 && o.z < e.w + 0.003 && uBlink > 0.03){
          float lid = mix(1.1, -1.2, uBlink);                                // upper lid sweeps over the whole eye
          if(d.y > lid) base = uSkin;
          float lashY = max(lid, -0.32 + 0.28*d.x*d.x);                     // closed eye: a low, gently curved lash line
          if(abs(d.y - lashY) < 0.10 + 0.06*uBlink && r < 1.0) lashK = 1.0;
        } }
      if(lashK > 0.5) base = vec3(0.10,0.06,0.07);
      if(uOpen > 0.04){ vec2 c0 = uMouth.xy - vec2(0.0, uMouth.w*uOpen*0.45);
        vec2 d = (o.xy - c0)/vec2(uMouth.w*(0.75+0.25*uOpen), max(uMouth.w*0.62*uOpen, 0.0005));
        if(dot(d,d) < 1.0 && o.z > uMouth.z - 0.035 && o.z < uMouth.z + 0.016){
          base = vec3(0.32,0.07,0.09);
          if(d.y < -0.25) base = mix(base, vec3(0.86,0.42,0.43), smoothstep(-0.25,-0.6,d.y));
          if(d.y > 0.62 && uOpen > 0.35) base = vec3(0.97,0.95,0.93);
          if(dot(d,d) > 0.78) base = vec3(0.22,0.05,0.07); } }
    }
    #endif
    bool skin = vKind > 0.5 && vKind < 1.5; bool hair = vKind > 1.5 && vKind < 2.5;
    bool metal = vKind > 2.5 && vKind < 3.5; bool leather = vKind > 3.5 && vKind < 4.5;
    vec3 Ln = N;
    if(uFace > 0.5){ Ln = normalize(vec3(N.x, N.y*0.35, N.z)); }      // flatter vertical response = clean anime face
    if(vKind < 0.5 && uHasMap < 0.5){
      float f1 = sin(vObj.y*38.0 + vObj.x*26.0 + sin(vObj.x*31.0 + vObj.z*19.0)*1.9);
      float f2 = sin(vObj.x*52.0 - vObj.y*17.0 + sin(vObj.y*23.0)*2.2);
      Ln = normalize(Ln - L*(smoothstep(0.72,0.98,f1)*0.5 + smoothstep(0.82,1.0,f2)*0.4)*0.62);
    }
    float ndl = dot(Ln, L);
    float w = fwidth(ndl)*1.2 + 0.012;
    float th = skin ? (uFace>0.5 ? -0.12 : 0.0) : 0.06;
    float lit = smoothstep(th - w, th + w, ndl);
    float lit2 = smoothstep(th-0.42 - w, th-0.42 + w, ndl);            // second, deeper core shade
    vec3 shadeTint = uShade; if(skin) shadeTint = mix(uShade, uSkinShade, 0.62);
    vec3 dark = base * shadeTint;
    vec3 darker = dark * mix(vec3(0.80,0.78,0.9), vec3(1.), skin ? 0.55 : 0.0);
    vec3 c = mix(darker, dark, lit2);
    vec3 litC = base * uLit;
    // thin saturated terminator, like painted cels
    float term = smoothstep(th-w-0.07, th, ndl) * (1.0-smoothstep(th, th+w+0.07, ndl));
    c = mix(c, litC, lit);
    if(skin) c = mix(c, c*vec3(1.04,0.86,0.84), term*0.5); else c = mix(c, c*1.06, term*0.2);
    vec3 H = normalize(L + V);
    if(hair){
      vec3 T = normalize(vT + 1e-4);
      float th1 = dot(T, normalize(H + N*0.15)); float s = sqrt(max(0.,1.-th1*th1));
      float sp = pow(s, 46.0) * smoothstep(-0.15,0.5,dot(N,normalize(L+V*0.8)));
      float zig = sin(vUv2.x*40.0 + vObj.x*90.0)*0.03;
      float band = smoothstep(0.50,0.56, sp + zig);
      c = mix(c, min(c*1.55 + vec3(0.07,0.075,0.09), vec3(1.15)), band*0.55);
      // gentle vertical gradient inside every lock, so strands read
      c *= mix(0.90, 1.05, smoothstep(0.0,0.45,abs(fract(vUv2.x)-0.5)));
    }
    if(metal){ float sp = pow(max(dot(N,H),0.),30.); float r = smoothstep(0.35,0.4,abs(reflect(-V,N).y)); c = mix(c*0.72, c*1.25, r); c += step(0.45,sp)*0.7; }
    if(leather){ float sp = pow(max(dot(N,H),0.),24.); c += smoothstep(0.5,0.56,sp)*0.20; }
    float fr = 1.0 - max(dot(N,V),0.);
    float rim = smoothstep(0.60,0.68, fr) * smoothstep(-0.05,0.35, dot(N,normalize(uRimDir)));
    c += uRim * rim * (skin ? 0.30 : 0.42) * (0.35 + base);
    float fill = smoothstep(0.75,0.95,fr)*0.05; c += uRim*fill;
    if(uFace > 0.5){ vec3 oc = ovc * mix(uShade*0.35+0.62, uLit, 0.35+0.65*lit); c = mix(c, oc, ov); }
    #ifdef TEXMIX
    c = mix(base * mix(vec3(1.0), uLit, 0.5) * mix(0.82, 1.04, lit), c, uTexMix);
    #endif
    c = mix(c, vec3(1.0,0.95,0.85), uFlash);
    gl_FragColor = vec4(c, 1.0);
    #include <colorspace_fragment>
  }`;

const white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); white.needsUpdate = true;

export function toonMaterial({ map = null, face = false, skinShade = '#e08a86', xf = [1, 1, 0, 0] } = {}) {
  return new THREE.ShaderMaterial({
    vertexShader: vert, fragmentShader: frag, side: THREE.DoubleSide,
    uniforms: { ...RIG, uMap: { value: map || white }, uHasMap: { value: map ? 1 : 0 }, uFace: { value: face ? 1 : 0 },
      uMapXf: { value: new THREE.Vector4(...xf) }, uSkinShade: { value: new THREE.Color(skinShade) }, uFlash: { value: 0 } },
  });
}

// Inverted hull. Width is held roughly constant on screen, thinner far away, coloured from the base.
export function outlineMaterial(width = 1.5, tint = 0.22) {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: { uW: { value: width }, uTint: { value: tint } },
    vertexShader: /* glsl */`
      #include <common>
      #include <skinning_pars_vertex>
      attribute vec3 aCol; attribute float aKind; varying vec3 vC; uniform float uW;
      void main(){
        vec3 objectNormal = normal; vec3 transformed = position; vC = aCol;
        #include <skinbase_vertex>
        #ifdef USE_SKINNING
          mat4 skinMatrix = mat4(0.0);
          skinMatrix += skinWeight.x * boneMatX; skinMatrix += skinWeight.y * boneMatY;
          skinMatrix += skinWeight.z * boneMatZ; skinMatrix += skinWeight.w * boneMatW;
          skinMatrix = bindMatrixInverse * skinMatrix * bindMatrix;
          objectNormal = (skinMatrix * vec4(objectNormal,0.)).xyz;
        #endif
        #include <skinning_vertex>
        vec4 mv = modelViewMatrix * vec4(transformed,1.);
        vec3 n = normalize(normalMatrix * objectNormal);
        float d = clamp(-mv.z, 0.4, 9.0);
        mv.xyz += n * uW * 0.00092 * pow(d, 0.72);
        mv.z -= 0.0008;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */`
      varying vec3 vC; uniform float uTint;
      void main(){ vec3 c = vC*vC*uTint + vec3(0.012,0.008,0.016); gl_FragColor = vec4(c,1.);
        #include <colorspace_fragment>
      }`,
  });
}

// Three-step ramp used by the sets.
export function ramp(steps = [92, 168, 235, 255]) {
  const t = new THREE.DataTexture(new Uint8Array(steps), steps.length, 1, THREE.RedFormat);
  t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t;
}
export const RAMP = ramp();
export const toonEnv = (o) => new THREE.MeshToonMaterial({ gradientMap: RAMP, ...o });

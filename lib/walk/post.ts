import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";

export type PostPipeline = {
  composer: EffectComposer;
  bloom: UnrealBloomPass;
  gradePass: ShaderPass;
  setSize: (w: number, h: number) => void;
  render: (timeSec: number, hour: number) => void;
  dispose: () => void;
};

const ArchitecturalGradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uDusk: { value: 1.0 },
    uVignette: { value: 0.24 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uTime, uDusk, uVignette;
    varying vec2 vUv;

    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
    }

    void main() {
      vec4 tex = texture2D(tDiffuse, vUv);
      vec3 c = tex.rgb;

      // Architectural AgX-inspired split-toning in linear space:
      // Cool slate shadows, rich honey-amber interior oak & globe highlights
      float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
      vec3 shadowTint = mix(vec3(0.96, 0.99, 1.03), vec3(0.90, 0.95, 1.06), uDusk);
      vec3 highTint = mix(vec3(1.02, 1.0, 0.98), vec3(1.08, 0.99, 0.90), uDusk);
      c *= mix(shadowTint, highTint, smoothstep(0.05, 0.75, lum));

      // Gentle contrast lift & saturation clarity
      c = mix(vec3(lum), c, 1.08);
      c = max(vec3(0.0), c);

      // Subtle optical lens vignette & micro luma dither against sky banding
      vec2 d = vUv - 0.5;
      float vig = 1.0 - dot(d, d) * uVignette;
      c *= clamp(vig, 0.65, 1.0);
      c += (hash(vUv * 913.0 + fract(uTime)) - 0.5) * 0.0025;

      gl_FragColor = vec4(c, tex.a);
    }
  `,
};

/**
 * Builds an HDR HalfFloat EffectComposer featuring:
 * - MSAA multisampled HDR target (crisp zinc ribs & curtain wall mullions)
 * - UnrealBloomPass (thresholded to emissive fixtures & fire embers only)
 * - Architectural Color Grading ShaderPass (Nordic dusk shadow / warm oak highlight split)
 * - OutputPass (ACESFilmicToneMapping + Linear-to-sRGB)
 */
export function createPostPipeline(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  width: number,
  height: number
): PostPipeline {
  const rt = new THREE.WebGLRenderTarget(Math.max(1, width), Math.max(1, height), {
    type: THREE.HalfFloatType,
    samples: 4,
  });

  const composer = new EffectComposer(renderer, rt);
  const renderPass = new RenderPass(scene, camera);
  const bloom = new UnrealBloomPass(new THREE.Vector2(width, height), 0.22, 0.4, 1.15);
  const gradePass = new ShaderPass(ArchitecturalGradeShader);
  const outputPass = new OutputPass();

  composer.addPass(renderPass);
  composer.addPass(bloom);
  composer.addPass(gradePass);
  composer.addPass(outputPass);

  return {
    composer,
    bloom,
    gradePass,
    setSize: (w: number, h: number) => {
      composer.setSize(Math.max(1, w), Math.max(1, h));
      bloom.resolution.set(Math.max(1, w), Math.max(1, h));
    },
    render: (timeSec: number, hour: number) => {
      gradePass.uniforms.uTime.value = timeSec;
      gradePass.uniforms.uDusk.value = hour > 1.6 ? 1.0 : 0.35;
      bloom.strength = hour > 2.4 ? 0.34 : hour > 1.5 ? 0.22 : 0.14;
      composer.render();
    },
    dispose: () => {
      rt.dispose();
      bloom.dispose();
      composer.dispose();
    },
  };
}

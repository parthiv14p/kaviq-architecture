import * as THREE from "three";
import { LAKE_Y } from "./environment";

export type WaterAndFxResult = {
  root: THREE.Group;
  update: (timeSec: number, hour: number, weather: "clear" | "mist" | "rain") => void;
  dispose: () => void;
};

/**
 * Custom GLSL Water Shader (Lake + Infinity Pool + Courtyard Plunge Pool + Indoor Pool)
 * featuring multi-octave wave normals, Schlick Fresnel reflections, analytical golden
 * architectural window-bay reflections on water, and rain ripple rings, paired with a
 * multi-layer GPU Particle System (Hall dust motes, hearth sparks, lake twilight mist, rain).
 */
export function buildWaterAndFx(): WaterAndFxResult {
  const root = new THREE.Group();
  root.name = "KaviQWaterAndFx";

  const waterUniforms = {
    uTime: { value: 0 },
    uRain: { value: 0 },
    uGlowIntensity: { value: 1.0 },
    uSkyTop: { value: new THREE.Color("#637282") },
    uSkyHorizon: { value: new THREE.Color("#b4aba1") },
    uDeepColor: { value: new THREE.Color("#0b1315") },
  };

  const makeWaterMat = (deepHex: string, poolScale: number, opacity = 0.94, showHouseRefl = 1.0) =>
    new THREE.ShaderMaterial({
      transparent: opacity < 0.99,
      uniforms: {
        uTime: waterUniforms.uTime,
        uRain: waterUniforms.uRain,
        uGlowIntensity: waterUniforms.uGlowIntensity,
        uSkyTop: waterUniforms.uSkyTop,
        uSkyHorizon: waterUniforms.uSkyHorizon,
        uDeepColor: { value: new THREE.Color(deepHex) },
        uWaveScale: { value: poolScale },
        uOpacity: { value: opacity },
        uShowHouseRefl: { value: showHouseRefl },
      },
      vertexShader: `
        uniform float uTime, uWaveScale;
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          float w = (sin(wp.x * 0.55 * uWaveScale + uTime * 1.1) + cos(wp.z * 0.72 * uWaveScale - uTime * 0.9)) * 0.012 / max(0.5, uWaveScale);
          wp.y += w;
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform float uTime, uRain, uGlowIntensity, uWaveScale, uOpacity, uShowHouseRefl;
        uniform vec3 uSkyTop, uSkyHorizon, uDeepColor;
        varying vec3 vWorldPos;

        float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float noise(vec2 p) {
          vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
          return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y);
        }
        float fbm(vec2 p) { return 0.5*noise(p) + 0.25*noise(p*2.03+1.7) + 0.125*noise(p*4.11+5.4) + 0.0625*noise(p*8.3); }

        vec3 waterNormal(vec2 xz) {
          vec2 sc = xz * vec2(0.52, 1.35) * uWaveScale;
          float h0 = fbm(sc + vec2(uTime * 0.18, -uTime * 0.34));
          float hx = fbm(sc + vec2(0.06, 0.0) + vec2(uTime * 0.18, -uTime * 0.34));
          float hz = fbm(sc + vec2(0.0, 0.06) + vec2(uTime * 0.18, -uTime * 0.34));
          float ripStrength = (uShowHouseRefl > 0.5) ? 0.16 : 0.08;
          vec3 n = normalize(vec3((h0 - hx) * ripStrength * 14.0, 1.0, (h0 - hz) * ripStrength * 14.0));

          if (uRain > 0.01) {
            vec2 rp = xz * 1.1;
            for (int k = 0; k < 2; k++) {
              vec2 cell = floor(rp + float(k) * 5.73);
              vec2 f = fract(rp + float(k) * 5.73) - 0.5;
              float ph = fract(uTime * 0.85 + hash(cell));
              float d = length(f);
              float ring = smoothstep(0.06, 0.0, abs(d - ph * 0.42)) * (1.0 - ph);
              n.xz += normalize(f + 1e-4) * ring * uRain * 0.22;
            }
          }
          return normalize(n);
        }

        void main() {
          vec3 V = normalize(cameraPosition - vWorldPos);
          vec3 N = waterNormal(vWorldPos.xz);
          float fresnel = pow(1.0 - max(0.0, dot(V, N)), 4.0);
          vec3 R = reflect(-V, N);
          vec3 darkTreeline = vec3(0.06, 0.08, 0.07);
          vec3 skyRefl = mix(darkTreeline, mix(uSkyHorizon * 0.55, uSkyTop * 0.62, pow(clamp(R.y, 0.0, 1.0), 0.7)), smoothstep(0.0, 0.32, abs(R.y)));
          vec3 col = mix(uDeepColor, skyRefl, clamp(0.06 + fresnel * 0.34, 0.0, 0.42));

          // Analytical warm architectural window-bay reflections across lakeside surface
          if (uShowHouseRefl > 0.5 && vWorldPos.z > 13.0) {
            float sx = vWorldPos.x + N.x * 1.4;
            float sz = vWorldPos.z + N.z * 2.2;
            float distFade = exp(-max(0.0, sz - 15.0) * 0.042);
            float hallBay = smoothstep(4.2, 3.5, abs(sx));
            float wingBay = smoothstep(-6.0, -7.0, sx) * smoothstep(-21.5, -20.5, sx);
            float eastBay = smoothstep(12.6, 13.4, sx) * smoothstep(20.0, 19.2, sx);
            float mullion = 0.35 + 0.65 * pow(max(0.0, sin(sx * 3.1 + N.x * 6.5)), 2.0);
            float waveBreak = 0.42 + 0.58 * pow(max(0.0, sin(sz * 4.8 + N.z * 12.0 + uTime * 1.4)), 2.0);
            float reflMask = max(hallBay * 1.25, max(wingBay * 0.62, eastBay * 0.72)) * mullion * waveBreak * distFade;
            vec3 warmWindow = vec3(1.12, 0.72, 0.36) * uGlowIntensity;
            col += warmWindow * reflMask * (0.28 + 0.42 * abs(N.z)) * (0.55 + fresnel * 0.5);

            float spec = pow(max(0.0, dot(R, normalize(vec3(-0.4, 0.35, -0.8)))), 72.0);
            col += vec3(0.95, 0.88, 0.78) * spec * 0.2;
          }

          gl_FragColor = vec4(col, uOpacity);
        }
      `,
    });

  // Main Lake Water Surface (Y = -1.45)
  const lakeMat = makeWaterMat("#0c1518", 1.0, 0.98, 1.0);
  const lakeGeo = new THREE.PlaneGeometry(1200, 900, 64, 48);
  lakeGeo.rotateX(-Math.PI / 2);
  lakeGeo.translate(0, LAKE_Y, 455); // Covers from z = +5 to +905 cleanly below terrace pad
  const lakeMesh = new THREE.Mesh(lakeGeo, lakeMat);
  root.add(lakeMesh);

  // 3 Clean Architectural Pools (Infinity Lakefront Pool, Courtyard Plunge Pool, Indoor Pool)
  const poolMat = makeWaterMat("#1e474b", 2.2, 0.88, 0.0);
  const infPool = new THREE.Mesh(new THREE.PlaneGeometry(12.98, 3.98, 24, 10), poolMat);
  infPool.rotation.x = -Math.PI / 2;
  infPool.position.set(-13.5, -0.1, 9.2);
  root.add(infPool);

  const courtPool = new THREE.Mesh(new THREE.PlaneGeometry(3.98, 3.98, 16, 16), poolMat);
  courtPool.rotation.x = -Math.PI / 2;
  courtPool.position.set(-13.4, -0.11, -7.2);
  root.add(courtPool);

  const indoorPool = new THREE.Mesh(new THREE.PlaneGeometry(4.68, 2.18, 16, 8), poolMat);
  indoorPool.rotation.x = -Math.PI / 2;
  indoorPool.position.set(11.7, -0.09, -1.65);
  root.add(indoorPool);

  // -------------------------------------------------------------------------
  // GPU PARTICLE SYSTEM: 1. Dust Motes & Fireflies  2. Hearth Embers  3. Rain
  // -------------------------------------------------------------------------
  const speckCount = 420;
  const sPos = new Float32Array(speckCount * 3);
  const sSeed = new Float32Array(speckCount);
  const sType = new Float32Array(speckCount); // 0 = dust mote, 1 = fire spark, 2 = lake twilight mist/firefly
  let r = 1337;
  const rand = () => {
    r = (r * 16807) % 2147483647;
    return r / 2147483647;
  };

  for (let i = 0; i < speckCount; i++) {
    sSeed[i] = rand() * 100.0;
    if (i < 160) {
      // Interior golden dust motes in Great Hall & Dining room
      sType[i] = 0;
      sPos[i * 3] = -18 + rand() * 22;
      sPos[i * 3 + 1] = 0.5 + rand() * 7.2;
      sPos[i * 3 + 2] = -6 + rand() * 12;
    } else if (i < 220) {
      // Fireplace rising ember sparks inside hearth (-5.2..-4.4, 0.5..1.35, -0.1..1.3)
      sType[i] = 1;
      sPos[i * 3] = -5.15 + rand() * 0.65;
      sPos[i * 3 + 1] = 0.5 + rand() * 0.85;
      sPos[i * 3 + 2] = -0.1 + rand() * 1.4;
    } else {
      // Lake twilight fireflies & drifting shoreline specks
      sType[i] = 2;
      sPos[i * 3] = -36 + rand() * 68;
      sPos[i * 3 + 1] = LAKE_Y + 0.3 + rand() * 4.2;
      sPos[i * 3 + 2] = 6 + rand() * 28;
    }
  }
  const speckGeo = new THREE.BufferGeometry();
  speckGeo.setAttribute("position", new THREE.BufferAttribute(sPos, 3));
  speckGeo.setAttribute("aSeed", new THREE.BufferAttribute(sSeed, 1));
  speckGeo.setAttribute("aType", new THREE.BufferAttribute(sType, 1));

  const speckMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uTime: waterUniforms.uTime, uDusk: { value: 1.0 } },
    vertexShader: `
      attribute float aSeed, aType;
      uniform float uTime, uDusk;
      varying float vAlpha;
      varying vec3 vTint;
      void main() {
        vec3 p = position;
        if (aType < 0.5) {
          p.x += sin(uTime * 0.32 + aSeed) * 0.35;
          p.y += sin(uTime * 0.25 + aSeed * 1.7) * 0.25;
          vTint = vec3(1.0, 0.86, 0.64);
          vAlpha = 0.42 + 0.35 * sin(uTime * 0.8 + aSeed);
        } else if (aType < 1.5) {
          float cycle = fract(uTime * 0.55 + aSeed * 0.13);
          p.y = 0.52 + cycle * 0.95;
          p.x += sin(uTime * 3.1 + aSeed) * 0.08 * cycle;
          vTint = vec3(1.4, 0.58, 0.15);
          vAlpha = (1.0 - cycle) * 0.95;
        } else {
          p.x += sin(uTime * 0.24 + aSeed) * 1.1;
          p.y += sin(uTime * 0.45 + aSeed * 2.1) * 0.35;
          vTint = vec3(0.95, 0.88, 0.68);
          vAlpha = (0.35 + 0.65 * sin(uTime * 1.1 + aSeed * 3.0)) * (0.28 + uDusk * 0.38);
        }
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = clamp((aType > 0.5 && aType < 1.5 ? 24.0 : 18.0) / max(1.0, -mv.z), 1.5, 9.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      varying float vAlpha;
      varying vec3 vTint;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        float soft = smoothstep(1.0, 0.05, d);
        gl_FragColor = vec4(vTint, soft * max(0.0, vAlpha));
      }
    `,
  });
  const particles = new THREE.Points(speckGeo, speckMat);
  root.add(particles);

  // Rain Streak System (Points enabled cleanly during rain weather)
  const rainCount = 900;
  const rPos = new Float32Array(rainCount * 3);
  const rSeed = new Float32Array(rainCount);
  for (let i = 0; i < rainCount; i++) {
    rPos[i * 3] = (rand() - 0.5) * 65;
    rPos[i * 3 + 1] = rand() * 20;
    rPos[i * 3 + 2] = -20 + rand() * 58;
    rSeed[i] = rand();
  }
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute("position", new THREE.BufferAttribute(rPos, 3));
  rainGeo.setAttribute("aSeed", new THREE.BufferAttribute(rSeed, 1));
  const rainMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uTime: waterUniforms.uTime, uRain: waterUniforms.uRain },
    vertexShader: `
      attribute float aSeed;
      uniform float uTime, uRain;
      varying float vRain;
      void main() {
        vRain = uRain;
        vec3 p = position;
        p.y = mod(p.y - uTime * 16.0 + aSeed * 20.0, 20.0) - 1.5;
        p.x += sin(uTime * 0.6) * 0.4;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = clamp(28.0 / max(1.0, -mv.z), 1.0, 5.5);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      varying float vRain;
      void main() {
        vec2 c = gl_PointCoord - 0.5;
        float streak = smoothstep(0.18, 0.0, abs(c.x)) * (1.0 - abs(c.y) * 1.9);
        gl_FragColor = vec4(0.82, 0.87, 0.92, clamp(streak, 0.0, 1.0) * vRain * 0.42);
      }
    `,
  });
  const rainPoints = new THREE.Points(rainGeo, rainMat);
  rainPoints.visible = false;
  root.add(rainPoints);

  return {
    root,
    update: (timeSec, hour, weather) => {
      waterUniforms.uTime.value = timeSec;
      const isRain = weather === "rain" ? 1 : 0;
      waterUniforms.uRain.value = isRain;
      rainPoints.visible = isRain > 0.01;
      const duskFactor = hour > 1.65 ? 1.0 : 0.35;
      speckMat.uniforms.uDusk.value = duskFactor;
      waterUniforms.uGlowIntensity.value = hour > 1.7 ? 1.25 : hour < 0.7 ? 0.95 : 0.45;
      if (hour < 0.7) {
        waterUniforms.uSkyTop.value.set("#778390");
        waterUniforms.uSkyHorizon.value.set("#d4bea8");
      } else if (hour < 1.65) {
        waterUniforms.uSkyTop.value.set("#8f9ca8");
        waterUniforms.uSkyHorizon.value.set("#cfd6dc");
      } else if (hour < 2.55) {
        waterUniforms.uSkyTop.value.set("#5c6874");
        waterUniforms.uSkyHorizon.value.set("#b5aba1");
      } else {
        waterUniforms.uSkyTop.value.set("#0e1724");
        waterUniforms.uSkyHorizon.value.set("#28374a");
      }
    },
    dispose: () => {
      lakeGeo.dispose();
      lakeMat.dispose();
      infPool.geometry.dispose();
      courtPool.geometry.dispose();
      indoorPool.geometry.dispose();
      poolMat.dispose();
      speckGeo.dispose();
      speckMat.dispose();
      rainGeo.dispose();
      rainMat.dispose();
    },
  };
}

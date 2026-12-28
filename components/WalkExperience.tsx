"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { asset } from "@/lib/asset";
import { createMaterialPalette } from "@/lib/walk/pbr";
import { buildHouseModel } from "@/lib/walk/houseGeo";
import { buildEnvironment, groundY, LAKE_Y } from "@/lib/walk/environment";
import { buildWaterAndFx } from "@/lib/walk/waterAndFx";
import { createPostPipeline } from "@/lib/walk/post";
import { CAMERA_PRESETS, hFovToVFov, identifySpace, type CameraPreset } from "@/lib/walk/presets";
import { ensureSoundAwake, isSoundOn, subscribeSound, toggleSound, updateSpatialAudio } from "@/lib/sound";
import { A } from "./Shell";

const DAY_STOPS = [
  { id: 0.35, label: "Dawn", clock: "06:15" },
  { id: 1.25, label: "Midday", clock: "13:00" },
  { id: 2.05, label: "Dusk", clock: "19:10" },
  { id: 2.9, label: "Night", clock: "22:45" },
] as const;

type WeatherMode = "clear" | "mist" | "rain";

/** Computes natural floor/stair/step/jetty surface height under (x, z) for smooth FPP walking. */
function surfaceElevationAt(x: number, z: number, preferredFloor: "ground" | "upper" | "lake"): number {
  // Stairway ramp in Great Hall (x: 2.6..4.2, z: -3.2..2.2 climbs 0m at z=2.0 -> 3.5m at z=-2.89)
  if (x >= 2.6 && x <= 4.25 && z >= -3.3 && z <= 2.35 && preferredFloor !== "lake") {
    const stairT = THREE.MathUtils.clamp((2.0 - z) / 4.89, 0, 1);
    return stairT * 3.5;
  }
  // Upper level slabs (Gallery & Cedar Bedroom wing)
  if (preferredFloor === "upper") {
    if ((x >= -4.2 && x <= 4.2 && z >= -15.0 && z <= -2.9) || (x >= 4.1 && x <= 20.4 && z >= -9.8 && z <= 2.05)) {
      return 3.5;
    }
  }
  // Wooden Jetty Pier out over lake
  if (z > 15.65 && z <= 23.3 && Math.abs(x) <= 2.45) return -1.05;
  // Five concrete lakeside steps descending (z: 13.2..15.7)
  if (z > 13.2 && z <= 15.7 && Math.abs(x) <= 6.1) {
    const stepT = (z - 13.2) / 2.5;
    return -0.05 - stepT * 1.0;
  }
  // Interior slabs, Courtyard, Terrace & Arrival aprons
  if (
    (x >= -25.4 && x <= 16.4 && z >= 3.4 && z <= 13.2) ||
    (x >= -23.4 && x <= 15.0 && z >= -15.5 && z <= 8.2) ||
    (x >= 15.0 && x <= 24.0 && z >= -9.5 && z <= 2.8)
  ) {
    return 0.0;
  }
  // Floating camera out over lake
  if (preferredFloor === "lake" && z > 13.5) {
    return LAKE_Y + 0.72;
  }
  return Math.max(LAKE_Y + 0.4, groundY(x, z));
}

export function WalkExperience({
  initialCam = "lake",
  initialHour = 2.05,
  initialWeather = "clear",
  initialHud = true,
}: {
  initialCam?: string;
  initialHour?: number;
  initialWeather?: WeatherMode;
  initialHud?: boolean;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [ready, setReady] = useState(false);
  const [presetId, setPresetId] = useState(() => CAMERA_PRESETS.find((c) => c.id === initialCam)?.id ?? "lake");
  const [hour, setHour] = useState(initialHour);
  const [weather, setWeather] = useState<WeatherMode>(initialWeather);
  const [pointerLocked, setPointerLocked] = useState(false);
  const [spaceName, setSpaceName] = useState("South Elevation across Lake");
  const [floorLevel, setFloorLevel] = useState<"ground" | "upper" | "lake">("lake");
  const [sound, setSound] = useState(false);
  const [showHud, setShowHud] = useState(initialHud);
  const [compareOpen, setCompareOpen] = useState(false);
  const [compareSplit, setCompareSplit] = useState(50);
  const [capturing, setCapturing] = useState(false);
  const [stats, setStats] = useState({ fps: 60, floorY: "0.0m" });

  // Live mutable refs accessed inside rAF loop without forcing React re-renders
  const stateRef = useRef({
    hour: initialHour,
    weather: initialWeather as WeatherMode,
    floor: (CAMERA_PRESETS.find((c) => c.id === initialCam)?.floor ?? "lake") as "ground" | "upper" | "lake",
    yaw: 0,
    pitch: 0,
    targetHfov: 65,
    hfov: 65,
    pos: new THREE.Vector3(-15.2, 0.9, 34.4),
    vel: new THREE.Vector3(),
    flyTo: null as null | { pos: THREE.Vector3; yaw: number; pitch: number; hfov: number; floor: "ground" | "upper" | "lake" },
    touchMove: { x: 0, y: 0 },
    keys: new Set<string>(),
    dragging: false,
    lastMouse: { x: 0, y: 0 },
    isMoving: false,
  });

  const capture4KRef = useRef<(() => void) | null>(null);
  const applyPresetRef = useRef<(p: CameraPreset, instant?: boolean) => void>(() => {});

  useEffect(() => {
    stateRef.current.hour = hour;
  }, [hour]);
  useEffect(() => {
    stateRef.current.weather = weather;
  }, [weather]);
  useEffect(() => {
    setSound(isSoundOn());
    return subscribeSound(setSound);
  }, []);

  const currentPreset = CAMERA_PRESETS.find((c) => c.id === presetId);

  const selectPreset = useCallback((p: CameraPreset) => {
    setPresetId(p.id);
    setFloorLevel(p.floor);
    setCompareOpen(false);
    applyPresetRef.current(p, false);
  }, []);

  const toggleFloor = useCallback(() => {
    const next = stateRef.current.floor === "upper" ? "ground" : "upper";
    stateRef.current.floor = next;
    setFloorLevel(next);
    if (next === "upper" && stateRef.current.pos.y < 3.5) {
      stateRef.current.flyTo = {
        pos: new THREE.Vector3(14.0, 5.1, -1.5),
        yaw: stateRef.current.yaw,
        pitch: -0.05,
        hfov: 76,
        floor: "upper",
      };
    } else if (next === "ground" && stateRef.current.pos.y > 3.5) {
      stateRef.current.flyTo = {
        pos: new THREE.Vector3(stateRef.current.pos.x, 1.6, stateRef.current.pos.z),
        yaw: stateRef.current.yaw,
        pitch: -0.02,
        hfov: 80,
        floor: "ground",
      };
    }
  }, []);

  const enterFpp = useCallback(() => {
    ensureSoundAwake();
    const cv = canvasRef.current;
    if (!cv) return;
    if (document.pointerLockElement !== cv) {
      cv.requestPointerLock?.();
    }
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = hostRef.current;
    if (!canvas || !host) return;

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      powerPreference: "high-performance",
      preserveDrawingBuffer: true,
    });
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = host.clientWidth || window.innerWidth;
    const H = host.clientHeight || window.innerHeight;
    renderer.setPixelRatio(dpr);
    renderer.setSize(W, H, false);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, W / H, 0.12, 950);

    // Build all 8 requested rendering systems cleanly
    const mats = createMaterialPalette(renderer.capabilities.getMaxAnisotropy(), 512);
    const house = buildHouseModel(mats);
    const env = buildEnvironment(mats, renderer);
    const waterFx = buildWaterAndFx();
    scene.add(env.root, house.root, waterFx.root);

    const post = createPostPipeline(renderer, scene, camera, Math.round(W * dpr), Math.round(H * dpr));

    const computeYawPitch = (from: [number, number, number], to: [number, number, number]) => {
      const dx = to[0] - from[0];
      const dy = to[1] - from[1];
      const dz = to[2] - from[2];
      const horiz = Math.hypot(dx, dz);
      const yaw = Math.atan2(-dx, -dz);
      const pitch = Math.atan2(dy, Math.max(0.001, horiz));
      return { yaw, pitch };
    };

    const applyPreset = (p: CameraPreset, instant = false) => {
      const { yaw, pitch } = computeYawPitch(p.pos, p.look);
      if (instant) {
        stateRef.current.pos.set(p.pos[0], p.pos[1], p.pos[2]);
        stateRef.current.yaw = yaw;
        stateRef.current.pitch = pitch;
        stateRef.current.hfov = p.hfov;
        stateRef.current.targetHfov = p.hfov;
        stateRef.current.floor = p.floor;
        stateRef.current.flyTo = null;
      } else {
        stateRef.current.flyTo = {
          pos: new THREE.Vector3(p.pos[0], p.pos[1], p.pos[2]),
          yaw,
          pitch,
          hfov: p.hfov,
          floor: p.floor,
        };
      }
    };
    applyPresetRef.current = applyPreset;

    const startPreset = CAMERA_PRESETS.find((c) => c.id === initialCam) ?? CAMERA_PRESETS[0];
    applyPreset(startPreset, true);
    setFloorLevel(startPreset.floor);
    camera.position.copy(stateRef.current.pos);
    camera.fov = hFovToVFov(stateRef.current.hfov, W / H);
    camera.updateProjectionMatrix();
    camera.quaternion.setFromEuler(new THREE.Euler(stateRef.current.pitch, stateRef.current.yaw, 0, "YXZ"));
    (window as unknown as Record<string, unknown>).__walkDebug = () => ({
      pos: stateRef.current.pos.toArray(),
      yaw: stateRef.current.yaw,
      pitch: stateRef.current.pitch,
      floor: stateRef.current.floor,
      flyTo: !!stateRef.current.flyTo,
    });

    capture4KRef.current = () => {
      setCapturing(true);
      requestAnimationFrame(() => {
        try {
          const w4k = 3840;
          const h4k = 2160;
          renderer.setPixelRatio(1);
          renderer.setSize(w4k, h4k, false);
          camera.aspect = w4k / h4k;
          camera.fov = hFovToVFov(stateRef.current.hfov, camera.aspect);
          camera.updateProjectionMatrix();
          post.setSize(w4k, h4k);
          post.render(performance.now() * 0.001, stateRef.current.hour);
          const url = canvas.toDataURL("image/png");
          const a = document.createElement("a");
          a.href = url;
          a.download = `KaviQ-House-${presetId}-4K.png`;
          a.click();
        } finally {
          const rw = host.clientWidth || window.innerWidth;
          const rh = host.clientHeight || window.innerHeight;
          const rdpr = Math.min(window.devicePixelRatio || 1, 2);
          renderer.setPixelRatio(rdpr);
          renderer.setSize(rw, rh, false);
          camera.aspect = rw / rh;
          camera.fov = hFovToVFov(stateRef.current.hfov, camera.aspect);
          camera.updateProjectionMatrix();
          post.setSize(Math.round(rw * rdpr), Math.round(rh * rdpr));
          setCapturing(false);
        }
      });
    };

    const onResize = () => {
      const rw = host.clientWidth || window.innerWidth;
      const rh = host.clientHeight || window.innerHeight;
      const rdpr = Math.min(window.devicePixelRatio || 1, 2);
      renderer.setPixelRatio(rdpr);
      renderer.setSize(rw, rh, false);
      camera.aspect = rw / rh;
      camera.fov = hFovToVFov(stateRef.current.hfov, camera.aspect);
      camera.updateProjectionMatrix();
      post.setSize(Math.round(rw * rdpr), Math.round(rh * rdpr));
    };
    window.addEventListener("resize", onResize);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      stateRef.current.keys.add(e.code);
      if (e.code === "KeyH") setShowHud((v) => !v);
    };
    const onKeyUp = (e: KeyboardEvent) => stateRef.current.keys.delete(e.code);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);

    const onLockChange = () => setPointerLocked(document.pointerLockElement === canvas);
    document.addEventListener("pointerlockchange", onLockChange);

    const onPointerDown = (e: PointerEvent) => {
      if (e.target !== canvas) return;
      ensureSoundAwake();
      stateRef.current.dragging = true;
      stateRef.current.lastMouse = { x: e.clientX, y: e.clientY };
    };
    const onPointerMove = (e: PointerEvent) => {
      if (document.pointerLockElement === canvas) {
        stateRef.current.flyTo = null;
        stateRef.current.yaw -= e.movementX * 0.0022;
        stateRef.current.pitch = THREE.MathUtils.clamp(stateRef.current.pitch - e.movementY * 0.0022, -1.25, 1.25);
      } else if (stateRef.current.dragging) {
        stateRef.current.flyTo = null;
        const dx = e.clientX - stateRef.current.lastMouse.x;
        const dy = e.clientY - stateRef.current.lastMouse.y;
        stateRef.current.lastMouse = { x: e.clientX, y: e.clientY };
        stateRef.current.yaw += dx * 0.0032;
        stateRef.current.pitch = THREE.MathUtils.clamp(stateRef.current.pitch + dy * 0.0032, -1.25, 1.25);
      }
    };
    const onPointerUp = () => {
      stateRef.current.dragging = false;
    };
    const onWheel = (e: WheelEvent) => {
      if (e.target !== canvas) return;
      stateRef.current.targetHfov = THREE.MathUtils.clamp(stateRef.current.targetHfov + e.deltaY * 0.025, 42, 98);
    };

    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    canvas.addEventListener("wheel", onWheel, { passive: true });

    let rafId = 0;
    let prev = performance.now();
    let fpsFrames = 0;
    let fpsClock = prev;
    let hudSpace = "";
    const forward = new THREE.Vector3();
    const right = new THREE.Vector3();
    const euler = new THREE.Euler(0, 0, 0, "YXZ");

    const loop = (now: number) => {
      rafId = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - prev) * 0.001);
      prev = now;
      const tSec = now * 0.001;
      const st = stateRef.current;

      // Update dynamic day lighting & interior practical warmth
      env.updateLighting(st.hour, st.weather, scene, renderer);
      env.updateWind(tSec);
      waterFx.update(tSec, st.hour, st.weather);

      const interiorFactor = st.hour > 1.5 ? 1.0 : st.hour < 0.7 ? 0.72 : 0.32;
      mats.lampGlow.emissiveIntensity = 1.4 + interiorFactor * 1.4;
      const baseIntensities = [18, 7.5, 8.5, 11, 11, 9, 12, 9, 8.5, 4.5];
      house.practicalLights.forEach((p, idx) => {
        const base = baseIntensities[idx] ?? 10;
        p.intensity = base * interiorFactor;
      });
      // Hearth organic ember flicker & flame tongue wobble
      const flicker = 0.86 + 0.14 * Math.sin(tSec * 9.3) + 0.08 * Math.cos(tSec * 15.7);
      house.hearthLight.intensity = 16 * flicker;
      house.flameGroup.children.forEach((child, idx) => {
        if (idx > 0) {
          child.scale.y = 0.82 + 0.34 * Math.sin(tSec * (8.5 + idx * 1.4) + idx);
        }
      });

      // Smooth Fly-to animation OR FPP WASD movement
      if (st.flyTo) {
        const k = 1 - Math.exp(-dt * 4.5);
        st.pos.lerp(st.flyTo.pos, k);
        // Shortest-angle yaw lerp
        let dYaw = ((st.flyTo.yaw - st.yaw + Math.PI) % (Math.PI * 2)) - Math.PI;
        if (dYaw < -Math.PI) dYaw += Math.PI * 2;
        st.yaw += dYaw * k;
        st.pitch += (st.flyTo.pitch - st.pitch) * k;
        st.targetHfov += (st.flyTo.hfov - st.targetHfov) * k;
        if (st.pos.distanceTo(st.flyTo.pos) < 0.03 && Math.abs(dYaw) < 0.004) {
          st.flyTo = null;
        }
      } else {
        const moveX = (st.keys.has("KeyD") || st.keys.has("ArrowRight") ? 1 : 0) - (st.keys.has("KeyA") || st.keys.has("ArrowLeft") ? 1 : 0) + st.touchMove.x;
        const moveZ = (st.keys.has("KeyW") || st.keys.has("ArrowUp") ? 1 : 0) - (st.keys.has("KeyS") || st.keys.has("ArrowDown") ? 1 : 0) + st.touchMove.y;
        const speed = (st.keys.has("ShiftLeft") || st.keys.has("ShiftRight") ? 7.8 : 4.2);

        forward.set(-Math.sin(st.yaw), 0, -Math.cos(st.yaw)).normalize();
        right.set(Math.cos(st.yaw), 0, -Math.sin(st.yaw)).normalize();

        const targetVelX = (forward.x * moveZ + right.x * moveX) * speed;
        const targetVelZ = (forward.z * moveZ + right.z * moveX) * speed;
        const smooth = 1 - Math.exp(-dt * 10.5);
        st.vel.x += (targetVelX - st.vel.x) * smooth;
        st.vel.z += (targetVelZ - st.vel.z) * smooth;

        st.pos.x = THREE.MathUtils.clamp(st.pos.x + st.vel.x * dt, -36, 36);
        st.pos.z = THREE.MathUtils.clamp(st.pos.z + st.vel.z * dt, -28, 46);

        const isWalking = Math.abs(moveX) > 0.01 || Math.abs(moveZ) > 0.01 || Math.hypot(st.vel.x, st.vel.z) > 0.08;
        if (isWalking) {
          // Auto-switch floor state when climbing the Great Hall stairs
          if (st.pos.x >= 2.6 && st.pos.x <= 4.25 && st.pos.z <= 2.1) {
            if (st.pos.z < -2.35 && st.floor !== "upper") {
              st.floor = "upper";
              setFloorLevel("upper");
            } else if (st.pos.z > 1.3 && st.floor === "upper") {
              st.floor = "ground";
              setFloorLevel("ground");
            }
          }
          if (st.pos.z > 15.8 && Math.abs(st.pos.x) > 2.6) {
            st.floor = "lake";
          } else if (st.pos.z <= 13.4 && st.floor === "lake") {
            st.floor = "ground";
            setFloorLevel("ground");
          }

          const surfY = surfaceElevationAt(st.pos.x, st.pos.z, st.floor);
          const eyeOffset = st.floor === "lake" && st.pos.z > 16 && Math.abs(st.pos.x) > 2.6 ? 1.55 : 1.62;
          const walkBob = Math.hypot(st.vel.x, st.vel.z) > 0.4 ? Math.sin(tSec * 9.0) * 0.024 : 0;
          const targetEyeY = surfY + eyeOffset + walkBob;
          st.pos.y += (targetEyeY - st.pos.y) * (1 - Math.exp(-dt * 9.0));
        }
      }

      st.hfov += (st.targetHfov - st.hfov) * (1 - Math.exp(-dt * 8.0));
      camera.fov = hFovToVFov(st.hfov, camera.aspect);
      camera.updateProjectionMatrix();

      camera.position.copy(st.pos);
      euler.set(st.pitch, st.yaw, 0, "YXZ");
      camera.quaternion.setFromEuler(euler);

      post.render(tSec, st.hour);

      // Update spatial Web Audio cleanly based on real room proximity
      if (isSoundOn()) {
        const dHearth = Math.hypot(st.pos.x + 4.3, st.pos.z - 0.6);
        const fireLvl = THREE.MathUtils.clamp(1.2 - dHearth / 14, 0, 1);
        const waterLvl = st.pos.z > 8 || (st.pos.x < -9 && st.pos.z < -3) ? 0.85 : 0.28;
        const storyProxyT = st.pos.y > 3.5 ? 5.9 : st.pos.x < -6 ? 5.42 : st.pos.z < -3 && st.pos.x < -4.5 ? 5.7 : 5.15;
        updateSpatialAudio({
          t: storyProxyT,
          pointerSpeed: Math.hypot(st.vel.x, st.vel.z) * 0.25,
          fire: fireLvl,
          water: waterLvl,
          mist: st.weather === "mist" ? 0.9 : 0.45,
          rain: st.weather === "rain" ? 1.0 : 0.0,
        });
      }

      fpsFrames++;
      if (now - fpsClock >= 500) {
        const fps = Math.round((fpsFrames * 1000) / (now - fpsClock));
        fpsFrames = 0;
        fpsClock = now;
        setStats({ fps, floorY: `${st.pos.y.toFixed(1)}m` });
        const nextSpace = identifySpace(st.pos.x, st.pos.y, st.pos.z);
        if (nextSpace !== hudSpace) {
          hudSpace = nextSpace;
          setSpaceName(nextSpace);
        }
      }
    };

    onResize();
    setReady(true);
    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      document.removeEventListener("pointerlockchange", onLockChange);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("wheel", onWheel);
      post.dispose();
      waterFx.dispose();
      env.dispose();
      house.dispose();
      mats.dispose();
      renderer.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialCam]);

  return (
    <div ref={hostRef} data-tone="clear-dark" className="relative h-[100dvh] w-full overflow-hidden bg-char select-none text-ivory">
      <canvas ref={canvasRef} className="block h-full w-full cursor-grab active:cursor-grabbing" />

      {/* Split-Screen 4K Studio Photo Comparison Layer */}
      {compareOpen && currentPreset?.refPhoto && (
        <div className="pointer-events-none fixed inset-0 z-20">
          <div className="absolute inset-0 overflow-hidden" style={{ clipPath: `inset(0 ${100 - compareSplit}% 0 0)` }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={asset(currentPreset.refPhoto)} alt="" className="h-full w-full object-cover" />
            <span className="absolute left-6 top-20 bg-char/85 px-2.5 py-1 font-mono text-[0.7rem] uppercase tracking-[0.08em] text-ivory backdrop-blur-md">
              4K Studio Plate
            </span>
          </div>
          <div
            className="pointer-events-auto absolute inset-y-0 z-30 w-10 -translate-x-1/2 cursor-ew-resize"
            style={{ left: `${compareSplit}%` }}
            onPointerDown={(e) => {
              e.stopPropagation();
              const move = (ev: PointerEvent) => setCompareSplit(THREE.MathUtils.clamp((ev.clientX / window.innerWidth) * 100, 4, 96));
              const up = () => {
                window.removeEventListener("pointermove", move);
                window.removeEventListener("pointerup", up);
              };
              window.addEventListener("pointermove", move);
              window.addEventListener("pointerup", up);
            }}
          >
            <div className="mx-auto h-full w-[1.5px] bg-ivory/90 shadow-[0_0_10px_rgba(0,0,0,0.6)]" />
            <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-ivory bg-char/90 px-2 py-1 font-mono text-[0.65rem] tracking-[0.08em] text-ivory">
              ↔
            </div>
          </div>
          <span className="pointer-events-none absolute right-6 top-20 bg-char/85 px-2.5 py-1 font-mono text-[0.7rem] uppercase tracking-[0.08em] text-ivory backdrop-blur-md">
            Live WebGL PBR
          </span>
        </div>
      )}

      {/* Minimal Architectural Center Reticle when FPP PointerLock is active */}
      {pointerLocked && (
        <div aria-hidden className="pointer-events-none fixed left-1/2 top-1/2 z-20 -translate-x-1/2 -translate-y-1/2">
          <span className="block h-1.5 w-1.5 rounded-full bg-ivory/80 ring-1 ring-char/40" />
        </div>
      )}

      {/* Architectural HUD Overlay */}
      {showHud && (
        <div className="pointer-events-none fixed inset-x-0 bottom-0 top-14 z-30 flex flex-col justify-between p-[clamp(14px,2.4vw,32px)]">
          {/* Top Bar: Telemetry, Current Space & Mode Actions */}
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="pointer-events-auto border border-ivory/15 bg-char/75 px-4 py-2.5 backdrop-blur-md">
              <div className="flex items-center gap-2.5 font-mono text-[0.7rem] uppercase tracking-[0.09em] text-sand">
                <span className={`h-2 w-2 rounded-full ${ready ? "bg-clay" : "bg-stone"}`} />
                <span>KaviQ House · Live 3D Model</span>
                <span className="text-stone">·</span>
                <span>{stats.fps} FPS · EL {stats.floorY}</span>
              </div>
              <p className="mt-1 text-[1.02rem] font-medium tracking-[-0.02em] text-ivory">{spaceName}</p>
            </div>

            <div className="pointer-events-auto flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={enterFpp}
                className="border border-ivory/35 bg-ivory px-3.5 py-2 font-mono text-[0.74rem] font-semibold uppercase tracking-[0.08em] text-char transition-colors hover:bg-sand"
              >
                {pointerLocked ? "FPP Active (ESC)" : "Walk in FPP"}
              </button>
              <button
                type="button"
                onClick={toggleFloor}
                className="border border-ivory/25 bg-char/80 px-3 py-2 font-mono text-[0.72rem] uppercase tracking-[0.08em] text-ivory backdrop-blur-md hover:border-ivory"
              >
                {floorLevel === "upper" ? "Level: First Floor" : "Level: Ground"}
              </button>
              {currentPreset?.refPhoto && (
                <button
                  type="button"
                  aria-pressed={compareOpen}
                  onClick={() => {
                    const next = !compareOpen;
                    setCompareOpen(next);
                    if (next) applyPresetRef.current(currentPreset, true);
                  }}
                  className={`border px-3 py-2 font-mono text-[0.72rem] uppercase tracking-[0.08em] backdrop-blur-md ${
                    compareOpen ? "border-clay bg-clay text-ivory" : "border-ivory/25 bg-char/80 text-ivory hover:border-ivory"
                  }`}
                >
                  {compareOpen ? "Close Compare" : "Compare 4K Photo"}
                </button>
              )}
              <button
                type="button"
                onClick={() => capture4KRef.current?.()}
                disabled={capturing}
                className="border border-ivory/25 bg-char/80 px-3 py-2 font-mono text-[0.72rem] uppercase tracking-[0.08em] text-ivory backdrop-blur-md hover:border-ivory disabled:opacity-50"
              >
                {capturing ? "Saving 4K..." : "Save 4K PNG"}
              </button>
              <button
                type="button"
                onClick={() => void toggleSound()}
                className="border border-ivory/25 bg-char/80 px-3 py-2 font-mono text-[0.72rem] uppercase tracking-[0.08em] text-ivory backdrop-blur-md hover:border-ivory"
              >
                {sound ? "Audio On" : "Audio Off"}
              </button>
              <A
                href="/"
                className="border border-ivory/25 bg-char/80 px-3 py-2 font-mono text-[0.72rem] uppercase tracking-[0.08em] text-ivory backdrop-blur-md hover:border-ivory"
              >
                Film Story
              </A>
            </div>
          </div>

          {/* Bottom Controls: Room Camera Stops, Time-of-Day, Weather & Touch Walk Pad */}
          <div className="flex flex-col gap-3">
            {/* Touch FPP D-Pad shown on coarse pointers / mobile viewports */}
            <div className="pointer-events-auto flex items-end justify-between md:hidden">
              <div className="grid grid-cols-3 gap-1 border border-ivory/20 bg-char/75 p-1.5 backdrop-blur-md">
                <span />
                <button
                  type="button"
                  onPointerDown={() => { stateRef.current.touchMove.y = 1; }}
                  onPointerUp={() => { stateRef.current.touchMove.y = 0; }}
                  onPointerCancel={() => { stateRef.current.touchMove.y = 0; }}
                  className="h-9 w-9 border border-ivory/20 font-mono text-xs"
                >
                  ↑
                </button>
                <span />
                <button
                  type="button"
                  onPointerDown={() => { stateRef.current.touchMove.x = -1; }}
                  onPointerUp={() => { stateRef.current.touchMove.x = 0; }}
                  onPointerCancel={() => { stateRef.current.touchMove.x = 0; }}
                  className="h-9 w-9 border border-ivory/20 font-mono text-xs"
                >
                  ←
                </button>
                <button
                  type="button"
                  onPointerDown={() => { stateRef.current.touchMove.y = -1; }}
                  onPointerUp={() => { stateRef.current.touchMove.y = 0; }}
                  onPointerCancel={() => { stateRef.current.touchMove.y = 0; }}
                  className="h-9 w-9 border border-ivory/20 font-mono text-xs"
                >
                  ↓
                </button>
                <button
                  type="button"
                  onPointerDown={() => { stateRef.current.touchMove.x = 1; }}
                  onPointerUp={() => { stateRef.current.touchMove.x = 0; }}
                  onPointerCancel={() => { stateRef.current.touchMove.x = 0; }}
                  className="h-9 w-9 border border-ivory/20 font-mono text-xs"
                >
                  →
                </button>
              </div>
              <p className="bg-char/75 px-2.5 py-1.5 font-mono text-[0.66rem] text-sand backdrop-blur-md">Drag view to look</p>
            </div>

            <div className="pointer-events-auto flex flex-col gap-2 border border-ivory/15 bg-char/78 p-2 backdrop-blur-md md:flex-row md:flex-wrap md:items-center md:justify-between md:gap-3 md:p-2.5">
              {/* Camera Stop Presets — single compact scrollable row on phones */}
              <div className="flex gap-1.5 overflow-x-auto pb-0.5 md:flex-wrap md:overflow-visible md:pb-0">
                {CAMERA_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => selectPreset(p)}
                    className={`shrink-0 whitespace-nowrap px-2.5 py-1.5 font-mono text-[0.68rem] uppercase tracking-[0.06em] transition-colors md:text-[0.7rem] ${
                      presetId === p.id ? "bg-ivory text-char font-semibold" : "bg-ivory/10 text-sand hover:bg-ivory/20 hover:text-ivory"
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              {/* Daylight & Weather Toggles */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1 border border-ivory/15 p-0.5">
                  {DAY_STOPS.map((d) => (
                    <button
                      key={d.label}
                      type="button"
                      onClick={() => setHour(d.id)}
                      className={`px-2 py-1 font-mono text-[0.68rem] uppercase tracking-[0.06em] ${
                        Math.abs(hour - d.id) < 0.3 ? "bg-clay text-ivory" : "text-sand hover:text-ivory"
                      }`}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-1 border border-ivory/15 p-0.5">
                  {(["clear", "mist", "rain"] as const).map((w) => (
                    <button
                      key={w}
                      type="button"
                      onClick={() => setWeather(w)}
                      className={`px-2 py-1 font-mono text-[0.68rem] uppercase tracking-[0.06em] ${
                        weather === w ? "bg-ivory text-char font-semibold" : "text-sand hover:text-ivory"
                      }`}
                    >
                      {w}
                    </button>
                  ))}
                </div>
                <span className="hidden font-mono text-[0.68rem] text-stone xl:inline">WASD Move · Drag/Click Look · H Hide HUD</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {!showHud && (
        <button
          type="button"
          onClick={() => setShowHud(true)}
          className="fixed bottom-4 right-4 z-30 border border-ivory/25 bg-char/75 px-3 py-1.5 font-mono text-[0.7rem] uppercase tracking-[0.08em] text-ivory backdrop-blur-md"
        >
          Show HUD (H)
        </button>
      )}
    </div>
  );
}

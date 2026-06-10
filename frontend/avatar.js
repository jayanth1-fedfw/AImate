import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const VISEME_MAP = {
  A: "viseme_PP",
  B: "viseme_kk",
  C: "viseme_I",
  D: "viseme_AA",
  E: "viseme_O",
  F: "viseme_U",
  G: "viseme_FF",
  H: "viseme_TH",
  X: "viseme_sil"
};

let renderer;
let camera;
let scene;
let avatarMesh;
let fallbackMouth;
let avatarParts = {};
let lipsyncData = [];
let audioStartTime = 0;
let activeAudio;
let avatarMood = "calm";

export function initAvatar(canvas) {
  scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x101316, 6, 14);

  camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  camera.position.set(0, 1.45, 5.4);

  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(0x101316, 0);

  const keyLight = new THREE.DirectionalLight(0xfff1cd, 2.8);
  keyLight.position.set(2.5, 4, 3);
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0x65c6bc, 1.6);
  fillLight.position.set(-3, 2, 2);
  scene.add(fillLight);

  const ambient = new THREE.AmbientLight(0xf2ead8, 0.45);
  scene.add(ambient);

  addEnvironment();
  createFallbackAvatar();
  loadAvatar();
  resize();
  window.addEventListener("resize", resize);
  renderer.setAnimationLoop(animate);
}

export function playLipsync(lipsyncJson, audio) {
  if (activeAudio) {
    activeAudio.pause();
  }

  lipsyncData = Array.isArray(lipsyncJson.mouthCues) ? lipsyncJson.mouthCues : [];
  activeAudio = audio;
  audioStartTime = performance.now();
  audio.play();
}

export function setAvatarMood(mood) {
  avatarMood = mood || "calm";
  updateMoodMaterials();
}

function loadAvatar() {
  const loader = new GLTFLoader();
  loader.load(
    "./avatar.glb",
    (gltf) => {
      scene.remove(scene.getObjectByName("fallback-avatar"));
      gltf.scene.position.set(0, -1.25, 0);
      gltf.scene.scale.setScalar(1.9);
      scene.add(gltf.scene);

      gltf.scene.traverse((node) => {
        if (node.morphTargetDictionary && node.morphTargetInfluences) {
          avatarMesh = node;
        }
      });
    },
    undefined,
    () => {}
  );
}

function createFallbackAvatar() {
  const group = new THREE.Group();
  group.name = "fallback-avatar";
  group.position.set(0, -0.55, 0);

  const skin = new THREE.MeshStandardMaterial({ color: 0xc98f73, roughness: 0.65 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x202326, roughness: 0.55 });
  const teal = new THREE.MeshStandardMaterial({ color: 0x65c6bc, roughness: 0.35, metalness: 0.08 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xd5b96a, roughness: 0.4, metalness: 0.15 });

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.72, 1.25, 8, 24), dark);
  torso.position.y = -0.78;
  group.add(torso);
  avatarParts.torso = torso;

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.04, 12, 48), teal);
  collar.position.y = -0.08;
  collar.rotation.x = Math.PI / 2;
  group.add(collar);
  avatarParts.collar = collar;

  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.17, 1), teal);
  core.position.set(0, -0.68, 0.58);
  group.add(core);
  avatarParts.core = core;

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.62, 48, 32), skin);
  head.scale.set(0.92, 1.08, 0.86);
  head.position.y = 0.62;
  group.add(head);
  avatarParts.head = head;

  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.64, 32, 18, 0, Math.PI * 2, 0, Math.PI * 0.48), dark);
  hair.position.y = 0.88;
  hair.scale.set(0.98, 0.72, 0.9);
  group.add(hair);

  const eyeGeometry = new THREE.SphereGeometry(0.055, 16, 12);
  const leftEye = new THREE.Mesh(eyeGeometry, gold);
  leftEye.position.set(-0.21, 0.7, 0.49);
  group.add(leftEye);

  const rightEye = leftEye.clone();
  rightEye.position.x = 0.21;
  group.add(rightEye);
  avatarParts.leftEye = leftEye;
  avatarParts.rightEye = rightEye;

  fallbackMouth = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.035, 0.025), dark);
  fallbackMouth.position.set(0, 0.43, 0.53);
  group.add(fallbackMouth);

  const armGeometry = new THREE.CapsuleGeometry(0.085, 0.82, 8, 16);
  const handGeometry = new THREE.SphereGeometry(0.115, 18, 14);
  const leftArm = new THREE.Mesh(armGeometry, dark);
  leftArm.position.set(-0.82, -0.52, 0.08);
  leftArm.rotation.z = -0.44;
  group.add(leftArm);

  const rightArm = leftArm.clone();
  rightArm.position.x = 0.82;
  rightArm.rotation.z = 0.44;
  group.add(rightArm);

  const leftHand = new THREE.Mesh(handGeometry, skin);
  leftHand.position.set(-1.03, -0.92, 0.18);
  group.add(leftHand);

  const rightHand = leftHand.clone();
  rightHand.position.x = 1.03;
  group.add(rightHand);

  avatarParts.leftArm = leftArm;
  avatarParts.rightArm = rightArm;
  avatarParts.leftHand = leftHand;
  avatarParts.rightHand = rightHand;

  scene.add(group);
  updateMoodMaterials();
}

function addEnvironment() {
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(2.7, 72),
    new THREE.MeshStandardMaterial({ color: 0x1b2022, roughness: 0.8 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -1.85;
  scene.add(floor);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(1.62, 0.008, 8, 96),
    new THREE.MeshBasicMaterial({ color: 0x8fcfc7 })
  );
  ring.position.y = -1.82;
  ring.rotation.x = Math.PI / 2;
  scene.add(ring);
}

function animate() {
  const elapsed = performance.now() * 0.001;
  updateLipsync();

  const fallback = scene.getObjectByName("fallback-avatar");
  if (fallback) {
    fallback.rotation.y = Math.sin(elapsed * 0.7) * 0.12;
    fallback.position.y = -0.55 + Math.sin(elapsed * 1.4) * 0.025;
    animateFallbackAvatar(elapsed);
  }

  renderer.render(scene, camera);
}

function animateFallbackAvatar(elapsed) {
  const speaking = Boolean(currentCue());
  const energy = speaking ? 1 : 0.45;
  const pulse = Math.sin(elapsed * 5.4) * energy;
  const slowPulse = Math.sin(elapsed * 2.2);

  if (avatarParts.head) {
    avatarParts.head.rotation.x = 0.04 * slowPulse;
    avatarParts.head.rotation.z = 0.025 * Math.sin(elapsed * 1.7);
  }

  if (avatarParts.core) {
    avatarParts.core.rotation.y += 0.025 + energy * 0.02;
    avatarParts.core.scale.setScalar(1 + Math.max(0, pulse) * 0.12);
  }

  const gesture = gestureForMood();
  if (avatarParts.leftArm && avatarParts.rightArm) {
    avatarParts.leftArm.rotation.z = -0.42 + gesture.left * pulse;
    avatarParts.rightArm.rotation.z = 0.42 + gesture.right * pulse;
    avatarParts.leftArm.rotation.x = gesture.forward + 0.1 * slowPulse;
    avatarParts.rightArm.rotation.x = gesture.forward - 0.1 * slowPulse;
  }

  if (avatarParts.leftHand && avatarParts.rightHand) {
    avatarParts.leftHand.position.y = -0.92 + pulse * 0.045;
    avatarParts.rightHand.position.y = -0.92 - pulse * 0.045;
    avatarParts.leftHand.position.z = 0.18 + gesture.handDepth;
    avatarParts.rightHand.position.z = 0.18 + gesture.handDepth;
  }
}

function updateLipsync() {
  const cue = currentCue();

  if (avatarMesh) {
    Object.values(VISEME_MAP).forEach((name) => {
      const index = avatarMesh.morphTargetDictionary[name];
      if (index !== undefined) {
        avatarMesh.morphTargetInfluences[index] = 0;
      }
    });

    const shapeName = cue ? VISEME_MAP[cue.value] : VISEME_MAP.X;
    const activeIndex = avatarMesh.morphTargetDictionary[shapeName];
    if (activeIndex !== undefined) {
      avatarMesh.morphTargetInfluences[activeIndex] = 1;
    }
  }

  if (fallbackMouth) {
    const openness = cue && cue.value !== "X" ? mouthOpenness(cue.value) : 0.08;
    fallbackMouth.scale.y = openness;
    fallbackMouth.scale.x = cue && ["E", "F"].includes(cue.value) ? 1.32 : 1;
  }
}

function currentCue() {
  if (!lipsyncData.length || !activeAudio) {
    return null;
  }

  const elapsed = (performance.now() - audioStartTime) / 1000;
  return lipsyncData.find((cue) => elapsed >= cue.start && elapsed < cue.end) ?? null;
}

function mouthOpenness(value) {
  return {
    A: 0.5,
    B: 0.22,
    C: 0.3,
    D: 0.75,
    E: 0.54,
    F: 0.42,
    G: 0.26,
    H: 0.36
  }[value] ?? 0.12;
}

function gestureForMood() {
  return {
    calm: { left: 0.08, right: -0.08, forward: 0.05, handDepth: 0 },
    creative: { left: 0.2, right: -0.18, forward: -0.16, handDepth: 0.08 },
    explain: { left: 0.14, right: 0.14, forward: -0.1, handDepth: 0.12 },
    focus: { left: -0.12, right: 0.12, forward: 0.2, handDepth: -0.04 }
  }[avatarMood] ?? { left: 0.1, right: -0.1, forward: 0.02, handDepth: 0 };
}

function updateMoodMaterials() {
  const moodColors = {
    calm: 0x65c6bc,
    creative: 0xd5b96a,
    explain: 0x9cc7ff,
    focus: 0xe99b6e
  };
  const color = moodColors[avatarMood] ?? moodColors.calm;

  [avatarParts.collar, avatarParts.core, avatarParts.leftEye, avatarParts.rightEye].forEach((part) => {
    if (part?.material?.color) {
      part.material.color.setHex(color);
      part.material.emissive = new THREE.Color(color);
      part.material.emissiveIntensity = part === avatarParts.core ? 0.38 : 0.12;
    }
  });
}

function resize() {
  const { clientWidth, clientHeight } = renderer.domElement.parentElement;
  renderer.setSize(clientWidth, clientHeight, false);
  camera.aspect = clientWidth / clientHeight;
  camera.updateProjectionMatrix();
}

import * as THREE from 'three';
import type { CharacterId } from './types';

export interface CharacterRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  headGroup: THREE.Group;
  specialGroup: THREE.Group;
  companionGroup: THREE.Group | null;
  spinBall: THREE.Group;
  boostAura: THREE.Mesh;
}

function makeMat(
  color: number,
  roughness = 0.45,
  metalness = 0.05,
  emissive = 0x000000,
  emissiveIntensity = 0
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    emissive,
    emissiveIntensity,
  });
}

export function buildCharacterRig(id: CharacterId): CharacterRig {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const palettes: Record<
    CharacterId,
    {
      fur: number;
      skin: number;
      shoe: number;
      shoeStripe: number;
      eye: number;
      outfit: number | null;
      aura: number;
      metalBody: boolean;
      superGlow?: boolean;
    }
  > = {
    sonic: {
      fur: 0x1d63ff,
      skin: 0xf4c598,
      shoe: 0xef4444,
      shoeStripe: 0xf8fafc,
      eye: 0x10b981,
      outfit: null,
      aura: 0x38bdf8,
      metalBody: false,
    },
    'super-sonic': {
      fur: 0xfacc15,
      skin: 0xfde68a,
      shoe: 0xef4444,
      shoeStripe: 0xfef08a,
      eye: 0xef4444,
      outfit: null,
      aura: 0xfde047,
      metalBody: false,
      superGlow: true,
    },
    shadow: {
      fur: 0x111827,
      skin: 0xf3cba1,
      shoe: 0x111827,
      shoeStripe: 0xef4444,
      eye: 0xef4444,
      outfit: null,
      aura: 0xef4444,
      metalBody: false,
    },
    sonica: {
      fur: 0x38bdf8,
      skin: 0xf9d5bd,
      shoe: 0xf472b6,
      shoeStripe: 0xf8fafc,
      eye: 0xec4899,
      outfit: 0xf472b6,
      aura: 0xf472b6,
      metalBody: false,
    },
    amy: {
      fur: 0xf45b9a,
      skin: 0xf6cbb2,
      shoe: 0xef4444,
      shoeStripe: 0xf8fafc,
      eye: 0x10b981,
      outfit: 0xe11d48,
      aura: 0xf472b6,
      metalBody: false,
    },
    tails: {
      fur: 0xf59e0b,
      skin: 0xfef3c7,
      shoe: 0xdc2626,
      shoeStripe: 0xf8fafc,
      eye: 0x38bdf8,
      outfit: null,
      aura: 0xfbbf24,
      metalBody: false,
    },
    knuckles: {
      fur: 0xdc2626,
      skin: 0xf4c598,
      shoe: 0xef4444,
      shoeStripe: 0xfacc15,
      eye: 0x8b5cf6,
      outfit: null,
      aura: 0xf87171,
      metalBody: false,
    },
    'metal-cinos': {
      fur: 0x18181b,
      skin: 0x3f3f46,
      shoe: 0x991b1b,
      shoeStripe: 0xc084fc,
      eye: 0xf43f5e,
      outfit: null,
      aura: 0xc084fc,
      metalBody: true,
    },
  };

  const p = palettes[id];
  const furMat = p.superGlow
    ? makeMat(p.fur, 0.25, 0.45, 0xf59e0b, 0.48)
    : p.metalBody
    ? makeMat(p.fur, 0.22, 0.88)
    : makeMat(p.fur, 0.55, 0.05);
  const skinMat = p.metalBody
    ? makeMat(p.skin, 0.3, 0.75)
    : makeMat(p.skin, 0.72, 0.02);
  const gloveMat = p.metalBody
    ? makeMat(0x27272a, 0.25, 0.85)
    : makeMat(0xf8fafc, 0.65, 0.05);
  const shoeMat = makeMat(p.shoe, 0.25, p.metalBody ? 0.8 : 0.25);
  const stripeMat = makeMat(p.shoeStripe, 0.3, 0.2);
  const goldMat = makeMat(0xfacc15, 0.18, 0.92, 0xf59e0b, 0.25);
  const crimsonMat = makeMat(0xef4444, 0.28, 0.2, 0xdc2626, 0.35);
  const pinkBowMat = makeMat(0xf43f5e, 0.3, 0.1, 0xf472b6, 0.2);
  const eyeWhiteMat = makeMat(p.metalBody ? 0x09090b : 0xffffff, 0.15, 0.05);
  const eyeIrisMat = makeMat(
    p.eye,
    0.12,
    0.1,
    p.eye,
    p.metalBody || id === 'shadow' || p.superGlow ? 0.9 : 0.25
  );
  const pupilMat = makeMat(0x090d16, 0.1, 0.1);
  const noseMat = makeMat(0x111827, 0.2, 0.2);

  // 1. Torso
  const torso = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.24, 0.34, 8, 16),
    p.outfit ? makeMat(p.outfit, 0.45, 0.1) : furMat
  );
  torso.position.y = 0.86;
  torso.castShadow = true;
  bodyPivot.add(torso);

  if (id === 'sonic' || id === 'super-sonic' || id === 'tails' || id === 'knuckles') {
    const bellyMat = id === 'knuckles' ? makeMat(0xf8fafc, 0.5, 0.05) : skinMat;
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 12), bellyMat);
    belly.scale.set(0.95, 1.15, 0.65);
    belly.position.set(0, 0.84, 0.12);
    bodyPivot.add(belly);
  } else if (id === 'shadow') {
    const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 12), makeMat(0xf8fafc, 0.65, 0.02));
    tuft.scale.set(1.05, 1.0, 0.65);
    tuft.position.set(0, 0.94, 0.14);
    bodyPivot.add(tuft);
  } else if (id === 'metal-cinos') {
    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.13, 0),
      makeMat(0xf43f5e, 0.15, 0.5, 0xc084fc, 0.9)
    );
    core.position.set(0, 0.88, 0.22);
    bodyPivot.add(core);
    for (const side of [-1, 1] as const) {
      const pauldron = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.26, 6), crimsonMat);
      pauldron.position.set(side * 0.29, 1.08, 0);
      pauldron.rotation.z = -side * 0.75;
      bodyPivot.add(pauldron);
    }
  } else if (id === 'amy' || id === 'sonica') {
    const skirt = new THREE.Mesh(
      new THREE.ConeGeometry(0.35, 0.34, 18),
      makeMat(p.outfit ?? 0xf472b6, 0.45, 0.08)
    );
    skirt.position.set(0, 0.68, 0);
    skirt.castShadow = true;
    bodyPivot.add(skirt);
  }

  // 2. Legs + Sneakers
  const buildLeg = (side: -1 | 1): THREE.Group => {
    const leg = new THREE.Group();
    leg.position.set(side * 0.13, 0.56, 0);

    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.055, 0.36, 10), furMat);
    shin.position.y = -0.18;
    shin.castShadow = true;
    leg.add(shin);

    const cuffMat = id === 'shadow' || id === 'metal-cinos' ? goldMat : gloveMat;
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.032, 8, 14), cuffMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = -0.35;
    leg.add(cuff);

    const shoeGroup = new THREE.Group();
    shoeGroup.position.set(0, -0.46, 0.06);

    const shoeBase = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.18, 6, 12), shoeMat);
    shoeBase.rotation.x = Math.PI / 2;
    shoeBase.scale.set(1.05, 1.0, 0.85);
    shoeBase.castShadow = true;
    shoeGroup.add(shoeBase);

    const sole = new THREE.Mesh(
      new THREE.BoxGeometry(0.19, 0.045, 0.34),
      id === 'shadow' ? crimsonMat : gloveMat
    );
    sole.position.set(0, -0.075, 0);
    shoeGroup.add(sole);

    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.205, 0.055, 0.08), stripeMat);
    strap.position.set(0, 0.015, 0.01);
    shoeGroup.add(strap);

    const buckle = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, 0.05, 0.05),
      id === 'sonica' ? pinkBowMat : goldMat
    );
    buckle.position.set(side * 0.1, 0.015, 0.01);
    shoeGroup.add(buckle);

    leg.add(shoeGroup);
    return leg;
  };

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);
  bodyPivot.add(leftLeg, rightLeg);

  // 3. Arms + Gloves
  const buildArm = (side: -1 | 1): THREE.Group => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.25, 1.02, 0);

    const limbMat =
      id === 'sonic' || id === 'super-sonic' || id === 'amy' || id === 'sonica' ? skinMat : furMat;
    const armMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.045, 0.34, 10), limbMat);
    armMesh.position.set(side * 0.05, -0.14, 0);
    armMesh.rotation.z = side * 0.24;
    armMesh.castShadow = true;
    arm.add(armMesh);

    const cuffMat = id === 'shadow' || id === 'metal-cinos' ? goldMat : gloveMat;
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.028, 8, 14), cuffMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.set(side * 0.09, -0.28, 0);
    arm.add(cuff);

    const hand = new THREE.Mesh(
      new THREE.SphereGeometry(id === 'knuckles' ? 0.115 : 0.09, 12, 12),
      id === 'metal-cinos' ? crimsonMat : gloveMat
    );
    hand.position.set(side * 0.11, -0.36, 0.03);
    hand.castShadow = true;
    arm.add(hand);

    if (id === 'knuckles' || id === 'metal-cinos') {
      for (const zOff of [-0.04, 0.04]) {
        const spike = new THREE.Mesh(
          new THREE.ConeGeometry(0.032, 0.1, 8),
          id === 'metal-cinos' ? goldMat : gloveMat
        );
        spike.rotation.x = Math.PI / 2;
        spike.position.set(side * 0.13, -0.36, 0.12 + zOff * 0.5);
        arm.add(spike);
      }
    }

    return arm;
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);
  bodyPivot.add(leftArm, rightArm);

  // 4. Head + Eyes + Muzzle + Quills
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.38, 0);
  bodyPivot.add(headGroup);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.32, 20, 18), furMat);
  cranium.castShadow = true;
  headGroup.add(cranium);

  const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 14), skinMat);
  muzzle.scale.set(1.25, 0.72, 0.88);
  muzzle.position.set(0, -0.07, 0.24);
  headGroup.add(muzzle);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 10), noseMat);
  nose.scale.set(1, 0.85, 1.3);
  nose.position.set(0, -0.02, 0.4);
  headGroup.add(nose);

  if (id === 'sonica') {
    const blushMat = makeMat(0xf472b6, 0.6, 0.0, 0xf472b6, 0.25);
    for (const side of [-1, 1] as const) {
      const blush = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), blushMat);
      blush.scale.set(1.2, 0.65, 0.45);
      blush.position.set(side * 0.18, -0.06, 0.27);
      headGroup.add(blush);
    }
  }

  for (const side of [-1, 1] as const) {
    const eyeSclera = new THREE.Mesh(new THREE.SphereGeometry(0.105, 12, 12), eyeWhiteMat);
    eyeSclera.scale.set(0.85, 1.3, 0.45);
    eyeSclera.position.set(side * 0.11, 0.06, 0.27);
    eyeSclera.rotation.y = side * 0.2;
    headGroup.add(eyeSclera);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.064, 10, 10), eyeIrisMat);
    iris.scale.set(0.8, 1.25, 0.45);
    iris.position.set(side * 0.11, 0.06, 0.305);
    iris.rotation.y = side * 0.2;
    headGroup.add(iris);

    if (!p.metalBody) {
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), pupilMat);
      pupil.scale.set(0.75, 1.2, 0.5);
      pupil.position.set(side * 0.11, 0.06, 0.32);
      headGroup.add(pupil);
    }
  }

  if (id === 'knuckles') {
    for (let i = 0; i < 6; i++) {
      const angle = (i - 2.5) * 0.45;
      const dread = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.58, 10), furMat);
      dread.position.set(Math.sin(angle) * 0.28, -0.04, Math.cos(angle) * -0.18 - 0.05);
      dread.rotation.z = -Math.sin(angle) * 0.42;
      dread.rotation.x = Math.PI * 0.82;
      dread.castShadow = true;
      headGroup.add(dread);
    }
  } else {
    const earScale = id === 'tails' ? 1.15 : 1.0;
    for (const side of [-1, 1] as const) {
      const ear = new THREE.Mesh(
        new THREE.ConeGeometry(0.095 * earScale, 0.22 * earScale, 8),
        furMat
      );
      ear.position.set(side * 0.21, 0.26, -0.02);
      ear.rotation.z = -side * 0.42;
      ear.rotation.x = 0.15;
      headGroup.add(ear);

      const innerEar = new THREE.Mesh(
        new THREE.ConeGeometry(0.055 * earScale, 0.14 * earScale, 8),
        id === 'metal-cinos' ? crimsonMat : skinMat
      );
      innerEar.position.set(side * 0.21, 0.25, 0.015);
      innerEar.rotation.z = -side * 0.42;
      innerEar.rotation.x = 0.15;
      headGroup.add(innerEar);
    }
  }

  if (id === 'sonic' || id === 'sonica') {
    const quillAngles = [
      { y: 0.14, rx: -1.15, ry: 0, len: 0.54 },
      { y: -0.04, rx: -1.45, ry: 0.22, len: 0.48 },
      { y: -0.04, rx: -1.45, ry: -0.22, len: 0.48 },
      { y: -0.2, rx: -1.65, ry: 0, len: 0.4 },
    ];
    quillAngles.forEach((q) => {
      const quill = new THREE.Mesh(new THREE.ConeGeometry(0.14, q.len, 10), furMat);
      quill.position.set(q.ry * 0.4, q.y, -0.24);
      quill.rotation.x = q.rx;
      quill.rotation.z = -q.ry * 0.8;
      quill.castShadow = true;
      headGroup.add(quill);
    });

    if (id === 'sonica') {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.315, 0.032, 8, 20), pinkBowMat);
      band.rotation.x = Math.PI / 2 - 0.28;
      band.position.set(0, 0.14, -0.02);
      headGroup.add(band);

      for (const side of [-1, 1] as const) {
        const bowWing = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.18, 6), pinkBowMat);
        bowWing.position.set(side * 0.11 + 0.08, 0.34, 0.02);
        bowWing.rotation.z = side * 1.1;
        headGroup.add(bowWing);
      }
    }
  } else if (id === 'super-sonic' || id === 'shadow' || id === 'metal-cinos') {
    const quills = [
      { x: 0, y: 0.22, z: -0.22, rx: -0.78, rz: 0, len: 0.66 },
      { x: -0.22, y: 0.14, z: -0.18, rx: -0.85, rz: 0.44, len: 0.6 },
      { x: 0.22, y: 0.14, z: -0.18, rx: -0.85, rz: -0.44, len: 0.6 },
      { x: -0.18, y: -0.08, z: -0.22, rx: -1.25, rz: 0.28, len: 0.52 },
      { x: 0.18, y: -0.08, z: -0.22, rx: -1.25, rz: -0.28, len: 0.52 },
    ];
    quills.forEach((q, idx) => {
      const mat =
        id === 'super-sonic' ? goldMat : idx < 3 ? crimsonMat : furMat;
      const quill = new THREE.Mesh(new THREE.ConeGeometry(0.135, q.len, 8), mat);
      quill.position.set(q.x, q.y, q.z);
      quill.rotation.x = q.rx;
      quill.rotation.z = q.rz;
      quill.castShadow = true;
      headGroup.add(quill);
    });
  } else if (id === 'amy') {
    const band = new THREE.Mesh(
      new THREE.TorusGeometry(0.315, 0.036, 8, 20),
      makeMat(0xef4444, 0.3, 0.15)
    );
    band.rotation.x = Math.PI / 2 - 0.28;
    band.position.set(0, 0.14, -0.02);
    headGroup.add(band);

    for (const side of [-1, 0, 1]) {
      const quill = new THREE.Mesh(new THREE.ConeGeometry(0.125, 0.42, 10), furMat);
      quill.position.set(side * 0.18, -0.05, -0.22);
      quill.rotation.x = -1.9;
      quill.rotation.z = -side * 0.3;
      headGroup.add(quill);
    }
  } else if (id === 'tails') {
    for (let i = -1; i <= 1; i++) {
      const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.18, 8), furMat);
      tuft.position.set(i * 0.05, 0.28, 0.22);
      tuft.rotation.x = 0.6;
      tuft.rotation.z = -i * 0.25;
      headGroup.add(tuft);
    }
  }

  // 5. Special Group
  const specialGroup = new THREE.Group();
  bodyPivot.add(specialGroup);

  if (id === 'tails') {
    specialGroup.position.set(0, 0.72, -0.24);
    for (const side of [-1, 1] as const) {
      const tail = new THREE.Group();
      const tailBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.36, 6, 12), furMat);
      tailBody.position.set(side * 0.14, 0, -0.18);
      tailBody.rotation.x = Math.PI / 2.2;
      tailBody.rotation.z = -side * 0.35;
      tailBody.castShadow = true;
      tail.add(tailBody);

      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.22, 10), gloveMat);
      tip.position.set(side * 0.24, -0.04, -0.38);
      tip.rotation.x = -Math.PI / 2.2;
      tip.rotation.z = side * 0.35;
      tail.add(tip);

      specialGroup.add(tail);
    }
  } else if (id === 'amy') {
    specialGroup.position.set(0.32, 0.84, 0.16);
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.68, 8), goldMat);
    handle.rotation.x = Math.PI / 3;
    specialGroup.add(handle);

    const hammerHead = new THREE.Mesh(
      new THREE.CylinderGeometry(0.15, 0.15, 0.34, 12),
      makeMat(0xef4444, 0.35, 0.2)
    );
    hammerHead.rotation.z = Math.PI / 2;
    hammerHead.position.set(0, 0.2, 0.3);
    specialGroup.add(hammerHead);
  } else if (id === 'metal-cinos') {
    specialGroup.position.set(0, 0.92, -0.24);
    const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.18, 0.32, 10), goldMat);
    jet.rotation.x = Math.PI / 3;
    specialGroup.add(jet);
  } else if (id === 'super-sonic') {
    // Orbiting Chaos Halo ring around Super Sonic!
    const superHalo = new THREE.Mesh(
      new THREE.TorusGeometry(0.75, 0.045, 8, 28),
      new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.75 })
    );
    superHalo.rotation.x = Math.PI / 2.4;
    superHalo.position.y = 0.88;
    specialGroup.add(superHalo);
  }

  // 6. Spin-Jump Sphere Shell
  const spinBall = new THREE.Group();
  spinBall.position.y = 0.72;
  spinBall.visible = false;

  const coreBall = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.54, 1),
    new THREE.MeshStandardMaterial({
      color: p.fur,
      roughness: 0.25,
      metalness: p.metalBody || p.superGlow ? 0.7 : 0.3,
      emissive: p.aura,
      emissiveIntensity: p.superGlow ? 0.85 : 0.5,
    })
  );
  spinBall.add(coreBall);

  const spinRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.62, 0.06, 8, 24),
    new THREE.MeshBasicMaterial({
      color: p.aura,
      transparent: true,
      opacity: 0.85,
    })
  );
  spinBall.add(spinRing);
  root.add(spinBall);

  // 7. Speed Boost Aura Cone
  const boostAura = new THREE.Mesh(
    new THREE.ConeGeometry(0.84, 2.25, 18, 1, true),
    new THREE.MeshBasicMaterial({
      color: p.aura,
      transparent: true,
      opacity: 0.38,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  boostAura.rotation.x = Math.PI / 2;
  boostAura.position.set(0, 0.85, 0.3);
  boostAura.visible = false;
  root.add(boostAura);

  return {
    root,
    bodyPivot,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    headGroup,
    specialGroup,
    companionGroup: null,
    spinBall,
    boostAura,
  };
}

export function buildEggmanRig(): THREE.Group {
  const group = new THREE.Group();

  const hullMat = makeMat(0x475569, 0.3, 0.8);
  const yellowMat = makeMat(0xfacc15, 0.35, 0.35);
  const redCoatMat = makeMat(0xdc2626, 0.45, 0.15);
  const skinMat = makeMat(0xf4c598, 0.7, 0.02);
  const mustacheMat = makeMat(0x78350f, 0.85, 0.05);
  const goggleMat = makeMat(0x38bdf8, 0.1, 0.4, 0x0284c7, 0.6);

  const pod = new THREE.Mesh(
    new THREE.SphereGeometry(1.45, 18, 14, 0, Math.PI * 2, Math.PI * 0.42, Math.PI * 0.58),
    hullMat
  );
  pod.position.y = 1.4;
  pod.castShadow = true;
  group.add(pod);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.14, 10, 24), yellowMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 1.45;
  group.add(rim);

  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.72, 14, 14), redCoatMat);
  torso.position.set(0, 1.78, 0);
  group.add(torso);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.44, 16, 14), skinMat);
  head.position.set(0, 2.55, 0.05);
  group.add(head);

  for (const s of [-1, 1]) {
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 12), goggleMat);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(s * 0.14, 2.66, 0.44);
    group.add(lens);
  }

  const nose = new THREE.Mesh(
    new THREE.SphereGeometry(0.12, 10, 10),
    makeMat(0xfb7185, 0.5, 0.05)
  );
  nose.position.set(0, 2.52, 0.48);
  group.add(nose);

  for (const s of [-1, 1]) {
    const stache = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.62, 8), mustacheMat);
    stache.rotation.z = s * 1.35;
    stache.position.set(s * 0.34, 2.42, 0.42);
    group.add(stache);
  }

  for (const s of [-1, 1]) {
    const thruster = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 0.6, 10), hullMat);
    thruster.rotation.x = Math.PI / 2;
    thruster.position.set(s * 1.45, 1.35, -0.35);
    group.add(thruster);
  }

  return group;
}

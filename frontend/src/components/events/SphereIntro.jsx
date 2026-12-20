import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import gsap from 'gsap';
import { motion } from 'motion/react';

export default function SphereIntro({ items, onComplete, onSkip }) {
  const mountRef = useRef(null);
  const [phaseLabel, setPhaseLabel] = useState('Loading events');

  useEffect(() => {
    const container = mountRef.current;
    if (!container || !items.length) return undefined;

    const reducedMotion = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
    if (reducedMotion) {
      const id = window.requestAnimationFrame(() => onComplete());
      return () => window.cancelAnimationFrame(id);
    }

    let width = container.clientWidth || window.innerWidth;
    let height = container.clientHeight || window.innerHeight;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch {
      onComplete();
      return undefined;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.setClearColor(0xf8fafc, 1);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(58, width / Math.max(1, height), 0.1, 100);
    camera.position.z = 15.5;

    const group = new THREE.Group();
    scene.add(group);

    // Subtle Royal Cobalt orbital halo ring behind the sphere
    const haloGeo = new THREE.RingGeometry(3.45, 3.49, 96);
    const haloMat = new THREE.MeshBasicMaterial({
      color: 0x22409a,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
    });
    const haloMesh = new THREE.Mesh(haloGeo, haloMat);
    haloMesh.position.z = -1.5;
    scene.add(haloMesh);
    const disposables = [haloGeo, haloMat];

    const targetCount = 18;
    const sphereCards = Array.from({ length: targetCount }, (_, i) => items[i % items.length]);
    const meshes = [];
    const sphereTargets = [];
    const circleTargets = [];

    const pxToWorld = () => (2 * 12 * Math.tan((58 * Math.PI) / 360)) / Math.max(1, height);
    let planeW = 1;
    let planeH = 0.5625;

    const computeTargets = () => {
      const unit = pxToWorld();
      const isPhone = width <= 640;
      const isMedium = width > 640 && width <= 1440;
      const radius = isPhone
        ? Math.max(115, width * 0.5 - 50) * unit
        : (isMedium ? 205 : 245) * unit;
      const circleR = (isPhone ? 160 : 225) * unit;
      planeW = (isPhone ? 90 : isMedium ? 124 : 146) * unit;
      planeH = planeW * (9 / 16);

      const N = meshes.length;
      for (let i = 0; i < N; i++) {
        const y = i * (2 / N) - 1 + 1 / N;
        const r = Math.sqrt(Math.max(0, 1 - y * y));
        const angle = Math.PI * (3 - Math.sqrt(5)) * i;
        sphereTargets[i] = new THREE.Vector3(Math.cos(angle) * r * radius, y * radius, Math.sin(angle) * r * radius);

        const cAngle = -Math.PI / 2 + (i % 10) * ((Math.PI * 2) / 10);
        circleTargets[i] = new THREE.Vector3(Math.cos(cAngle) * circleR, Math.sin(cAngle) * circleR, 0);
      }
    };

    const textureLoader = new THREE.TextureLoader();
    textureLoader.setCrossOrigin('anonymous');

    sphereCards.forEach((eventItem) => {
      const geo = new THREE.PlaneGeometry(1, 1);
      const mat = new THREE.MeshBasicMaterial({
        color: 0xe2e8f0,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(geo, mat);
      group.add(mesh);
      meshes.push(mesh);
      disposables.push(geo, mat);

      if (eventItem.image) {
        textureLoader.load(
          eventItem.image,
          (tex) => {
            tex.colorSpace = THREE.SRGBColorSpace;
            tex.minFilter = THREE.LinearFilter;
            mat.map = tex;
            mat.color.setHex(0xffffff);
            mat.needsUpdate = true;
            disposables.push(tex);
          },
          undefined,
          () => {}
        );
      }
    });

    computeTargets();

    meshes.forEach((m, i) => {
      if (i < 10) {
        m.position.copy(circleTargets[i]);
        m.scale.set(0.01, 0.01, 1);
      } else {
        m.position.set(0, 0, -i * 0.015);
        m.scale.set(0.01, 0.01, 1);
      }
    });

    const anim = {
      phase: 'circle',
      ringSpin: 0.011,
      explodeT: 0,
    };

    const tl = gsap.timeline();

    // 1. Camera glides in + orbital halo fades in + ring cards pop in
    tl.to(camera.position, { z: 12.2, duration: 0.6, ease: 'power3.out' }, 0);
    tl.to(haloMat, { opacity: 0.22, duration: 0.45, ease: 'power2.out' }, 0.05);
    tl.fromTo(haloMesh.scale, { x: 0.65, y: 0.65 }, { x: 1.05, y: 1.05, duration: 0.65, ease: 'expo.out' }, 0.05);

    meshes.slice(0, 10).forEach((m, i) => {
      tl.to(m.material, { opacity: 1, duration: 0.28, ease: 'power3.out' }, 0.04 + i * 0.025);
      tl.to(m.scale, { x: planeW * 0.76, y: planeH * 0.76, duration: 0.34, ease: 'back.out(1.7)' }, 0.04 + i * 0.025);
    });

    // 2. Spin ramp up
    tl.to(anim, { ringSpin: 0.11, duration: 0.35, ease: 'power2.in' }, 0.45);

    // 3. Collapse into center stack while camera pulls closer
    tl.add(() => {
      anim.phase = 'collapse';
      setPhaseLabel('Kitwosd Events');
    }, 0.75);
    tl.to(camera.position, { z: 10.8, duration: 0.4, ease: 'power2.inOut' }, 0.75);
    tl.to(haloMesh.scale, { x: 0.45, y: 0.45, duration: 0.4, ease: 'power2.inOut' }, 0.75);
    meshes.slice(0, 10).forEach((m, i) => {
      tl.to(m.position, { x: 0, y: 0, z: i * 0.018, duration: 0.38, ease: 'power2.inOut' }, 0.75 + i * 0.012);
      tl.to(m.scale, { x: planeW * 1.18, y: planeH * 1.18, duration: 0.38, ease: 'power2.inOut' }, 0.75 + i * 0.012);
    });

    // 4. Explode into Fibonacci Sphere with overshoot + halo bloom
    tl.add(() => {
      anim.phase = 'explode';
      meshes.forEach((m) => {
        m.material.opacity = 1;
      });
    }, 1.2);

    tl.to(camera.position, { z: 12.4, duration: 0.5, ease: 'expo.out' }, 1.2);
    tl.to(haloMesh.scale, { x: 1.55, y: 1.55, duration: 0.55, ease: 'expo.out' }, 1.2);
    tl.to(haloMat, { opacity: 0.14, duration: 0.4, ease: 'power2.out' }, 1.2);

    tl.to(
      anim,
      {
        explodeT: 1,
        duration: 0.5,
        ease: 'power3.out',
        onUpdate: () => {
          const t = anim.explodeT;
          const overshoot = 1 + 0.13 * Math.sin(Math.PI * t);
          meshes.forEach((m, i) => {
            const target = sphereTargets[i];
            m.position.set(target.x * t * overshoot, target.y * t * overshoot, target.z * t * overshoot);
            const s = 0.55 + 0.45 * t;
            m.scale.set(planeW * s, planeH * s, 1);
          });
        },
        onComplete: () => {
          anim.phase = 'sphere';
        },
      },
      1.2
    );

    // 5. Smoothly glide forward and dissolve gently into the Index view
    tl.to(camera.position, { z: 10.2, duration: 0.65, ease: 'power2.inOut' }, 1.85);
    tl.to(haloMat, { opacity: 0, duration: 0.55, ease: 'sine.inOut' }, 1.85);
    tl.to(
      meshes.map((m) => m.material),
      {
        opacity: 0,
        duration: 0.6,
        stagger: { amount: 0.14, from: 'edges' },
        ease: 'sine.inOut',
        onComplete: () => onComplete(),
      },
      1.9
    );

    const axisZ = new THREE.Vector3(0, 0, 1);
    const idleAxis = new THREE.Vector3(Math.sin(0.38), Math.cos(0.38), 0).normalize();
    const qRot = new THREE.Quaternion();
    const invQ = new THREE.Quaternion();

    const onResize = () => {
      width = container.clientWidth || window.innerWidth;
      height = container.clientHeight || window.innerHeight;
      camera.aspect = width / Math.max(1, height);
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
      computeTargets();
    };
    window.addEventListener('resize', onResize);

    let rafId = 0;
    const tick = () => {
      rafId = window.requestAnimationFrame(tick);

      if (anim.phase === 'circle' || anim.phase === 'collapse') {
        qRot.setFromAxisAngle(axisZ, anim.ringSpin);
        group.quaternion.premultiply(qRot);
      } else {
        qRot.setFromAxisAngle(idleAxis, 0.012);
        group.quaternion.premultiply(qRot);
      }

      invQ.copy(group.quaternion).invert();
      for (const mesh of meshes) {
        mesh.quaternion.copy(invQ);
      }

      renderer.render(scene, camera);
    };
    tick();

    return () => {
      window.cancelAnimationFrame(rafId);
      tl.kill();
      window.removeEventListener('resize', onResize);
      disposables.forEach((d) => d.dispose?.());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
    };
  }, [items, onComplete]);

  return (
    <motion.section
      initial={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      className="relative h-[calc(100vh-var(--header-h))] min-h-[540px] w-full overflow-hidden bg-[#F8FAFC]"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(34,64,154,0.12)_0%,rgba(59,130,246,0.04)_45%,transparent_72%)] blur-2xl"
      />
      <div ref={mountRef} className="absolute inset-0" />

      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display text-2xl font-extrabold tracking-tight text-[#22409A] sm:text-3xl">
          Kitwosd
        </span>
        <span className="mt-1 text-[11px] font-bold uppercase tracking-[0.22em] text-slate-500">
          {phaseLabel}
        </span>
      </div>

      <button
        type="button"
        onClick={onSkip}
        className="absolute bottom-6 right-6 z-20 rounded-full border border-slate-200 bg-white/90 px-4 py-1.5 text-xs font-bold text-slate-600 shadow-sm backdrop-blur-md transition hover:border-[#22409A]/40 hover:text-[#22409A]"
      >
        Skip intro →
      </button>
    </motion.section>
  );
}

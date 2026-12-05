'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';

/**
 * Lightweight, interactive Three.js 3D AI Core visual.
 * Responds smoothly to pointer position and disposes WebGL resources cleanly on unmount.
 */
export function Hero3DScene({ className = '' }) {
  const containerRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    const width = container.clientWidth || 480;
    const height = container.clientHeight || 420;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 0, 6.2);

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      return undefined;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const root = new THREE.Group();
    scene.add(root);

    // 1. Inner Faceted Core
    const coreGeo = new THREE.IcosahedronGeometry(1.32, 1);
    const coreMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#0f172a'),
      emissive: new THREE.Color('#1d4ed8'),
      emissiveIntensity: 0.35,
      roughness: 0.22,
      metalness: 0.65,
      transparent: true,
      opacity: 0.92,
      flatShading: true,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    root.add(coreMesh);

    // 2. Crisp Wireframe Lattice
    const wireGeo = new THREE.IcosahedronGeometry(1.36, 1);
    const wireMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#60a5fa'),
      wireframe: true,
      transparent: true,
      opacity: 0.28,
    });
    const wireMesh = new THREE.Mesh(wireGeo, wireMat);
    root.add(wireMesh);

    // 3. Outer Precision Telemetry Rings
    const ringGeo1 = new THREE.TorusGeometry(2.05, 0.015, 16, 120);
    const ringMat1 = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#3b82f6'),
      transparent: true,
      opacity: 0.45,
    });
    const ring1 = new THREE.Mesh(ringGeo1, ringMat1);
    ring1.rotation.x = Math.PI / 2.6;
    ring1.rotation.y = Math.PI / 7;
    root.add(ring1);

    const ringGeo2 = new THREE.TorusGeometry(2.42, 0.012, 16, 120);
    const ringMat2 = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#22d3ee'),
      transparent: true,
      opacity: 0.28,
    });
    const ring2 = new THREE.Mesh(ringGeo2, ringMat2);
    ring2.rotation.x = -Math.PI / 3.2;
    ring2.rotation.y = -Math.PI / 5;
    root.add(ring2);

    // 4. Subtle Orbiting Data Nodes
    const nodes = new THREE.Group();
    const nodeGeo = new THREE.SphereGeometry(0.055, 16, 16);
    const nodeMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#93c5fd') });
    for (let i = 0; i < 6; i += 1) {
      const angle = (i / 6) * Math.PI * 2;
      const dot = new THREE.Mesh(nodeGeo, nodeMat);
      dot.position.set(Math.cos(angle) * 2.05, Math.sin(angle) * 0.45, Math.sin(angle) * 2.05);
      nodes.add(dot);
    }
    root.add(nodes);

    // Lighting
    const ambient = new THREE.AmbientLight(0x93c5fd, 1.1);
    scene.add(ambient);

    const keyLight = new THREE.PointLight(0x3b82f6, 18, 20);
    keyLight.position.set(3.5, 3.2, 4.5);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(0x22d3ee, 10, 20);
    rimLight.position.set(-4, -2.5, 2.5);
    scene.add(rimLight);

    // Pointer interaction
    const pointer = { x: 0, y: 0 };
    const handlePointerMove = (e) => {
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointer.x = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      pointer.y = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    };
    container.addEventListener('pointermove', handlePointerMove, { passive: true });

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = entry.contentRect.width;
        const h = entry.contentRect.height;
        if (w > 0 && h > 0) {
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h);
        }
      }
    });
    resizeObserver.observe(container);

    let frameId;
    const clock = new THREE.Clock();

    const animate = () => {
      const t = clock.getElapsedTime();
      coreMesh.rotation.y = t * 0.22;
      coreMesh.rotation.x = Math.sin(t * 0.35) * 0.14;
      wireMesh.rotation.y = -t * 0.15;
      ring1.rotation.z = t * 0.18;
      ring2.rotation.z = -t * 0.14;
      nodes.rotation.y = t * 0.25;

      // Subtle floating + pointer follow
      root.position.y = Math.sin(t * 1.1) * 0.1;
      root.rotation.y += (pointer.x * 0.35 - root.rotation.y) * 0.05;
      root.rotation.x += (pointer.y * 0.25 - root.rotation.x) * 0.05;

      renderer.render(scene, camera);
      frameId = requestAnimationFrame(animate);
    };
    animate();

    return () => {
      cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
      container.removeEventListener('pointermove', handlePointerMove);
      coreGeo.dispose();
      coreMat.dispose();
      wireGeo.dispose();
      wireMat.dispose();
      ringGeo1.dispose();
      ringMat1.dispose();
      ringGeo2.dispose();
      ringMat2.dispose();
      nodeGeo.dispose();
      nodeMat.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className={`relative w-full h-full min-h-[320px] select-none ${className}`}
      aria-label="Interactive 3D AI Intelligence Core"
    />
  );
}

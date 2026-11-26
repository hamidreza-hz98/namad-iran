"use client";
import { siteText } from "@/lib/content/site-copy";
import { usePublicCopy } from "@/components/public-copy-provider";

import { useEffect, useRef, useSyncExternalStore, type ReactNode } from "react";
import Link from "next/link";

const staticSceneQuery =
  "(max-width: 800px), (prefers-reduced-motion: reduce), (pointer: coarse)";
const subscribeToScenePreference = (callback: () => void) => {
  const preference = window.matchMedia(staticSceneQuery);
  preference.addEventListener("change", callback);
  return () => preference.removeEventListener("change", callback);
};
const getStaticScenePreference = () =>
  window.matchMedia(staticSceneQuery).matches;
const getServerScenePreference = () => true;

/** A real hinged box and printed paper tube, driven by the page's scroll position. */
export function PersianUnboxing({ children }: { children: ReactNode }) {
  const editableCopy = usePublicCopy();
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const staticScene = useSyncExternalStore(
    subscribeToScenePreference,
    getStaticScenePreference,
    getServerScenePreference,
  );
  useEffect(() => {
    const host = root.current,
      element = canvas.current;
    if (!host || !element || staticScene) return;
    let disposed = false;
    let cleanup = () => {};
    import("three")
      .then((THREE) => {
        if (disposed) return;
        let renderer: import("three").WebGLRenderer;
        try {
          renderer = new THREE.WebGLRenderer({
            canvas: element,
            alpha: true,
            antialias: true,
          });
        } catch {
          return;
        }
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.6));
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1;
        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(41, 1, 0.1, 100);
        camera.position.set(6, 4.8, 8);
        camera.lookAt(0, 0.25, 0);
        scene.add(new THREE.HemisphereLight(0xfff1d9, 0x193b40, 1.5));
        const key = new THREE.DirectionalLight(0xfff0d5, 2.4);
        key.position.set(3, 7, 6);
        scene.add(key);
        const rim = new THREE.DirectionalLight(0x61c9c0, 2.4);
        rim.position.set(-5, 3, -5);
        scene.add(rim);
        const shadowCanvas = document.createElement("canvas");
        shadowCanvas.width = shadowCanvas.height = 256;
        const shadowContext = shadowCanvas.getContext("2d");
        if (shadowContext) {
          const gradient = shadowContext.createRadialGradient(
            128,
            128,
            10,
            128,
            128,
            128,
          );
          gradient.addColorStop(0, "rgba(0,0,0,.52)");
          gradient.addColorStop(1, "rgba(0,0,0,0)");
          shadowContext.fillStyle = gradient;
          shadowContext.fillRect(0, 0, 256, 256);
        }
        const shadowTexture = new THREE.CanvasTexture(shadowCanvas);
        const shadowMaterial = new THREE.MeshBasicMaterial({
          map: shadowTexture,
          transparent: true,
          depthWrite: false,
          opacity: 0.7,
        });
        const shadow = new THREE.Mesh(
          new THREE.PlaneGeometry(5.6, 4.2),
          shadowMaterial,
        );
        shadow.rotation.x = -Math.PI / 2;
        shadow.position.y = -1.53;
        scene.add(shadow);
        let scheduleRender = () => {};
        const loadPattern = (url: string) => {
          const result = new THREE.TextureLoader().load(url, () => {
            if (!disposed) {
              if (url === "/images/namad-rosette-texture.png")
                host.classList.add("journey-ready");
              scheduleRender();
            }
          });
          result.colorSpace = THREE.SRGBColorSpace;
          result.anisotropy = renderer.capabilities.getMaxAnisotropy();
          return result;
        };
        const rosetteTexture = loadPattern("/images/namad-rosette-texture.png");
        const rosetteMaterial = new THREE.MeshBasicMaterial({
          map: rosetteTexture,
          transparent: true,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -1,
        });
        const termehTexture = loadPattern("/images/persian-termeh.webp");
        const manuscriptTexture = loadPattern(
          "/images/persian-manuscript.webp",
        );
        // Fine, deterministic fibers make the lining read as handmade paper.
        const paperCanvas = document.createElement("canvas");
        paperCanvas.width = paperCanvas.height = 512;
        const paperContext = paperCanvas.getContext("2d");
        if (paperContext) {
          paperContext.fillStyle = "#d9c9a6";
          paperContext.fillRect(0, 0, 512, 512);
          let seed = 1935;
          const random = () => {
            seed = (seed * 16807) % 2147483647;
            return seed / 2147483647;
          };
          for (let i = 0; i < 2400; i++) {
            paperContext.strokeStyle =
              i % 3 ? "rgba(105,78,47,.09)" : "rgba(255,250,227,.18)";
            paperContext.lineWidth = random() * 0.7 + 0.2;
            const x = random() * 512,
              y = random() * 512;
            paperContext.beginPath();
            paperContext.moveTo(x, y);
            paperContext.lineTo(x + random() * 7 - 3.5, y + random() * 3 - 1.5);
            paperContext.stroke();
          }
        }
        const paperTexture = new THREE.CanvasTexture(paperCanvas);
        paperTexture.colorSpace = THREE.SRGBColorSpace;
        const printed = new THREE.MeshStandardMaterial({
          color: 0x234c3d,
          roughness: 0.72,
          metalness: 0.12,
        });
        const inner = new THREE.MeshStandardMaterial({
          map: paperTexture,
          roughness: 0.96,
        });
        const edge = new THREE.MeshStandardMaterial({
          color: 0x35564c,
          roughness: 0.78,
        });
        const tubePrint = new THREE.MeshStandardMaterial({
          map: termehTexture,
          roughness: 0.8,
          metalness: 0.06,
        });
        const manuscriptPrint = new THREE.MeshStandardMaterial({
          map: manuscriptTexture,
          roughness: 0.82,
          metalness: 0.03,
        });
        const burgundy = new THREE.MeshStandardMaterial({
          color: 0x501f2b,
          roughness: 0.8,
        });
        const gold = new THREE.MeshStandardMaterial({
          color: 0xc9a05c,
          metalness: 0.65,
          roughness: 0.35,
        });
        const addBox = (
          parent: import("three").Object3D,
          size: [number, number, number],
          pos: [number, number, number],
          mat: import("three").Material | import("three").Material[] = printed,
        ) => {
          const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), mat);
          mesh.position.set(...pos);
          parent.add(mesh);
          return mesh;
        };
        const box = new THREE.Group();
        scene.add(box);
        // Four thick walls and a bottom create an actual open cavity.
        addBox(box, [3.3, 0.18, 2.5], [0, -0.72, 0]);
        addBox(
          box,
          [3.3, 1.1, 0.13],
          [0, -0.1, 1.19],
          [edge, edge, edge, edge, printed, inner],
        );
        addBox(
          box,
          [3.3, 1.1, 0.13],
          [0, -0.1, -1.19],
          [edge, edge, edge, edge, inner, printed],
        );
        addBox(
          box,
          [0.13, 1.1, 2.3],
          [-1.59, -0.1, 0],
          [inner, printed, edge, edge, edge, edge],
        );
        addBox(
          box,
          [0.13, 1.1, 2.3],
          [1.59, -0.1, 0],
          [printed, inner, edge, edge, edge, edge],
        );
        addBox(box, [3.02, 0.025, 2.18], [0, -0.61, 0], inner);
        addBox(box, [3.35, 0.035, 0.05], [0, 0.46, 1.22], gold);
        addBox(box, [3.35, 0.035, 0.05], [0, 0.46, -1.22], gold);
        for (const x of [-1.62, 1.62])
          addBox(box, [0.05, 0.035, 2.42], [x, 0.46, 0], gold);
        // Raised bronze rules and small rosettes echo the main foil seal.
        for (const y of [-0.48, 0.25])
          addBox(box, [3.12, 0.025, 0.025], [0, y, 1.265], gold);
        for (const x of [-1.05, 0, 1.05]) {
          const ornament = new THREE.Mesh(
            new THREE.PlaneGeometry(0.34, 0.34),
            rosetteMaterial,
          );
          ornament.position.set(x, -0.11, 1.262);
          box.add(ornament);
        }
        const hinge = new THREE.Group();
        hinge.position.set(0, 0.48, -1.24);
        box.add(hinge);
        addBox(
          hinge,
          [3.45, 0.18, 2.58],
          [0, 0.12, 1.24],
          [edge, edge, printed, inner, edge, edge],
        );
        // The same brand rosette used in the interface appears as a foil seal on the lid.
        const sealBacking = new THREE.Mesh(
          new THREE.CircleGeometry(0.51, 48),
          edge,
        );
        sealBacking.rotation.x = -Math.PI / 2;
        sealBacking.position.set(0, 0.213, 1.24);
        hinge.add(sealBacking);
        const sealRim = new THREE.Mesh(
          new THREE.RingGeometry(0.49, 0.51, 48),
          gold,
        );
        sealRim.rotation.x = -Math.PI / 2;
        sealRim.position.set(0, 0.215, 1.24);
        hinge.add(sealRim);
        const rosette = new THREE.Mesh(
          new THREE.PlaneGeometry(0.92, 0.92),
          rosetteMaterial,
        );
        rosette.rotation.x = -Math.PI / 2;
        rosette.position.set(0, 0.216, 1.24);
        hinge.add(rosette);
        addBox(hinge, [3.22, 0.025, 2.35], [0, 0.015, 1.24], inner);
        addBox(hinge, [3.48, 0.045, 0.06], [0, 0.04, 2.5], gold);
        for (const x of [-1.65, 1.65])
          addBox(hinge, [0.035, 0.025, 2.4], [x, 0.22, 1.24], gold);
        for (const z of [0.08, 2.4])
          addBox(hinge, [3.3, 0.025, 0.035], [0, 0.22, z], gold);
        const tube = new THREE.Group();
        scene.add(tube);
        const body = new THREE.Mesh(
          new THREE.CylinderGeometry(1.02, 1.02, 2.8, 96),
          [tubePrint, burgundy, burgundy],
        );
        tube.add(body);
        const tubeLid = new THREE.Group();
        tube.add(tubeLid);
        const top = new THREE.Mesh(
          new THREE.CylinderGeometry(1.08, 1.08, 0.22, 96),
          [tubePrint, burgundy, burgundy],
        );
        top.position.y = 1.46;
        tubeLid.add(top);
        const topFace = new THREE.Mesh(
          new THREE.CircleGeometry(1.06, 96),
          tubePrint,
        );
        topFace.rotation.x = -Math.PI / 2;
        topFace.position.y = 1.58;
        tubeLid.add(topFace);
        const tubeRim = new THREE.Mesh(
          new THREE.TorusGeometry(1.035, 0.018, 8, 96),
          gold,
        );
        tubeRim.rotation.x = Math.PI / 2;
        tubeRim.position.y = 1.36;
        tube.add(tubeRim);
        for (const y of [-1.35, 1.28, 1.55]) {
          const band = new THREE.Mesh(
            new THREE.CylinderGeometry(1.035, 1.035, 0.035, 96),
            gold,
          );
          band.position.y = y;
          (y > 1.4 ? tubeLid : tube).add(band);
        }
        // A third format: a rigid, printed presentation envelope with a folded flap.
        const envelope = new THREE.Group();
        scene.add(envelope);
        addBox(envelope, [3.45, 2.45, 0.16], [0, 0, 0], manuscriptPrint);
        addBox(envelope, [3.18, 2.18, 0.025], [0, 0, 0.09], inner);
        addBox(envelope, [3.02, 2.02, 0.03], [0, 0, 0.12], manuscriptPrint);
        const flapShape = new THREE.Shape();
        flapShape.moveTo(-1.62, 1.14);
        flapShape.lineTo(0, -0.12);
        flapShape.lineTo(1.62, 1.14);
        flapShape.closePath();
        const flapGeometry = new THREE.ShapeGeometry(flapShape);
        const flapPositions = flapGeometry.getAttribute("position");
        const flapUvs = flapGeometry.getAttribute("uv");
        for (let i = 0; i < flapUvs.count; i++)
          flapUvs.setXY(
            i,
            (flapPositions.getX(i) + 1.62) / 3.24,
            (flapPositions.getY(i) + 0.12) / 1.26,
          );
        const flap = new THREE.Mesh(flapGeometry, manuscriptPrint);
        flap.position.z = 0.15;
        envelope.add(flap);
        const seal = new THREE.Mesh(
          new THREE.CylinderGeometry(0.25, 0.25, 0.06, 48),
          gold,
        );
        seal.rotation.x = Math.PI / 2;
        seal.position.set(0, -0.08, 0.2);
        envelope.add(seal);
        const sealDetail = new THREE.Mesh(
          new THREE.TorusGeometry(0.14, 0.012, 8, 48),
          inner,
        );
        sealDetail.position.set(0, -0.08, 0.24);
        envelope.add(sealDetail);
        for (const x of [-1.55, 1.55])
          addBox(envelope, [0.025, 2.15, 0.025], [x, 0, 0.16], gold);
        for (const y of [-1.05, 1.05])
          addBox(envelope, [3.1, 0.025, 0.025], [0, y, 0.16], gold);
        // Fine floating metallic accents give every chapter a shared visual rhythm.
        const motes = new THREE.Group();
        scene.add(motes);
        for (let i = 0; i < 14; i++) {
          const bead = new THREE.Mesh(
            new THREE.OctahedronGeometry(i % 3 === 0 ? 0.055 : 0.03),
            gold,
          );
          const angle = (i / 14) * Math.PI * 2;
          bead.position.set(
            Math.cos(angle) * (2.5 + (i % 2) * 0.3),
            Math.sin(angle) * 1.8,
            -1.1 + (i % 3) * 0.35,
          );
          motes.add(bead);
        }
        const resize = () => {
          const bounds = element.getBoundingClientRect();
          if (!bounds.width || !bounds.height) return;
          renderer.setSize(bounds.width, bounds.height, false);
          camera.aspect = bounds.width / bounds.height;
          camera.position.set(
            bounds.width < 700 ? 6.2 : 6,
            bounds.width < 700 ? 4.9 : 4.8,
            bounds.width < 700 ? 8.9 : 8,
          );
          camera.lookAt(0, 0.7, 0);
          camera.updateProjectionMatrix();
        };
        const clamp = (n: number) => Math.max(0, Math.min(1, n));
        let frame = 0;
        let lastFrameTime = 0;
        const motion = { open: 0, tube: 0, portfolio: 0, ending: 0, travel: 0 };
        const ease = (n: number) => THREE.MathUtils.smoothstep(n, 0, 1);
        const render = (time: number) => {
          frame = 0;
          const elapsed = lastFrameTime
            ? Math.min((time - lastFrameTime) / 1000, 0.2)
            : 1 / 60;
          lastFrameTime = time;
          const blend = 1 - Math.exp(-10 * elapsed);
          const start = host.querySelector<HTMLElement>('[data-scene="open"]');
          const change = host.querySelector<HTMLElement>('[data-scene="tube"]');
          const portfolio = host.querySelector<HTMLElement>(
            '[data-scene="portfolio"]',
          );
          const end = host.querySelector<HTMLElement>('[data-scene="ending"]');
          const h = window.innerHeight;
          const targetOpen = start
            ? clamp((h * 0.9 - start.getBoundingClientRect().top) / (h * 0.65))
            : 0;
          const targetTube = change
            ? clamp((h * 0.85 - change.getBoundingClientRect().top) / (h * 0.9))
            : 0;
          const targetPortfolio = portfolio
            ? clamp(
                (h * 0.85 - portfolio.getBoundingClientRect().top) / (h * 0.9),
              )
            : 0;
          const targetEnding = end
            ? clamp((h * 0.85 - end.getBoundingClientRect().top) / (h * 0.9))
            : 0;
          const targetTravel = Math.max(
            0,
            -host.getBoundingClientRect().top / h,
          );
          const targets = {
            open: targetOpen,
            tube: targetTube,
            portfolio: targetPortfolio,
            ending: targetEnding,
            travel: targetTravel,
          };
          let moving = false;
          for (const key of Object.keys(motion) as (keyof typeof motion)[]) {
            const difference = targets[key] - motion[key];
            motion[key] += difference * blend;
            if (Math.abs(difference) > 0.002) moving = true;
            else motion[key] = targets[key];
          }
          const open = ease(motion.open);
          const switcher = ease(motion.tube);
          const portfolioSwitch = ease(motion.portfolio);
          const endingSwitch = ease(motion.ending);
          const travel = motion.travel;
          hinge.rotation.x =
            -(open * (1 - endingSwitch) + endingSwitch * 0.55) * 1.55;
          box.rotation.y =
            -0.35 + Math.min(travel, 4) * 0.13 + endingSwitch * 0.3;
          box.rotation.z = 0.02 * Math.sin(travel);
          const boxWeight = 1 - switcher + endingSwitch;
          const tubeWeight = switcher * (1 - portfolioSwitch);
          const envelopeWeight = portfolioSwitch * (1 - endingSwitch);
          box.visible = boxWeight > 0.2;
          tube.visible = tubeWeight > 0.16;
          envelope.visible = envelopeWeight > 0.16;
          box.scale.setScalar(Math.max(0.001, boxWeight));
          box.position.set(
            -switcher * (1 - endingSwitch) * 1.5,
            -switcher * (1 - endingSwitch) * 0.35,
            0,
          );
          tube.scale.setScalar(Math.max(0.001, tubeWeight * 1.18));
          tube.rotation.y = travel * 0.55;
          tube.rotation.z = -0.13 + 0.1 * Math.sin(travel * 0.5);
          tube.position.set(
            (1 - switcher) * 1.6 - portfolioSwitch * 1.3,
            portfolioSwitch * 0.25,
            0,
          );
          tubeLid.position.y = 0.12 * ease(clamp((travel - 2.2) / 1.4));
          tubeLid.rotation.z = -0.04 * ease(clamp((travel - 2.2) / 1.4));
          envelope.scale.setScalar(Math.max(0.001, envelopeWeight * 1.12));
          envelope.rotation.y = -0.35 + Math.sin(travel * 0.35) * 0.3;
          envelope.rotation.x = -0.12 + Math.sin(travel * 0.25) * 0.08;
          envelope.rotation.z = -0.08;
          envelope.position.set(
            (1 - portfolioSwitch) * 1.4 - endingSwitch * 1.3,
            endingSwitch * 0.3,
            0,
          );
          motes.rotation.z = travel * 0.08;
          host.style.setProperty(
            "--journey-hue",
            `${Math.min(travel * 13, 48)}deg`,
          );
          host.style.setProperty(
            "--journey-prompt-opacity",
            `${1 - clamp(travel * 2)}`,
          );
          const journeyLength = Math.max(1, host.offsetHeight - h);
          host.style.setProperty(
            "--journey-progress",
            `${clamp(-host.getBoundingClientRect().top / journeyLength)}`,
          );
          host.style.setProperty("--journey-dial", `${travel * 8}deg`);
          renderer.render(scene, camera);
          if (moving) scheduleRender();
        };
        scheduleRender = () => {
          if (!frame) frame = requestAnimationFrame(render);
        };
        const observer = new IntersectionObserver(
          (entries) => {
            for (const entry of entries) {
              if (entry.isIntersecting) {
                entry.target.classList.add("is-visible");
                observer.unobserve(entry.target);
              }
            }
          },
          { threshold: 0.01 },
        );
        host
          .querySelectorAll(
            ".journey-copy, .journey-gallery-inner, .journey-extra-inner, .journey-ending-inner",
          )
          .forEach((item) => observer.observe(item));
        host.classList.add("journey-animated");
        const handleResize = () => {
          resize();
          scheduleRender();
        };
        resize();
        window.addEventListener("resize", handleResize);
        window.addEventListener("scroll", scheduleRender, { passive: true });
        scheduleRender();
        cleanup = () => {
          observer.disconnect();
          host.classList.remove("journey-animated", "journey-ready");
          cancelAnimationFrame(frame);
          window.removeEventListener("resize", handleResize);
          window.removeEventListener("scroll", scheduleRender);
          scene.traverse((object) => {
            if (object instanceof THREE.Mesh) object.geometry.dispose();
          });
          rosetteMaterial.dispose();
          rosetteTexture.dispose();
          printed.dispose();
          tubePrint.dispose();
          manuscriptPrint.dispose();
          edge.dispose();
          burgundy.dispose();
          inner.dispose();
          paperTexture.dispose();
          gold.dispose();
          shadowMaterial.dispose();
          shadowTexture.dispose();
          termehTexture.dispose();
          manuscriptTexture.dispose();
          renderer.dispose();
        };
      })
      .catch(() => {});
    return () => {
      disposed = true;
      cleanup();
    };
  }, [staticScene]);
  return (
    <div ref={root} className="persian-journey">
      <div className="journey-stage" aria-hidden="true">
        <div className="journey-filigree" />
        <div className="journey-stage-halo" />
        <div className="journey-fallback" />
        <canvas ref={canvas} className="journey-canvas" />
        <span className="journey-stage-mark" />
        <div className="journey-progress">
          <span />
        </div>
        <span className="journey-stage-prompt">
          {siteText(editableCopy, "27ca524402d6ed45", "پایین بکشید ↓")}
        </span>
      </div>
      <div className="journey-content">{children}</div>
    </div>
  );
}

export function HomeEnding() {
  const editableCopy = usePublicCopy();
  return (
    <section
      className="journey-ending"
      data-scene="ending"
      aria-labelledby="ending-title"
    >
      <div className="journey-ending-inner">
        <div aria-hidden="true">✳</div>
        <p>
          {siteText(
            editableCopy,
            "cd05ecc238c8c010",
            "پایان یک ورق، آغاز یک داستان",
          )}
        </p>
        <h2 id="ending-title">
          {siteText(
            editableCopy,
            "bf202e9f412a80d5",
            "به پایان این صفحه رسیدید.",
          )}
        </h2>
        <span>
          {siteText(
            editableCopy,
            "3db7480944afc947",
            "اما دنیای نماد ایران هنوز ادامه دارد.",
          )}
        </span>
        <nav
          aria-label={siteText(
            editableCopy,
            "875002f26c276358",
            "ادامه کاوش در سایت",
          )}
        >
          <Link href="/products">
            {siteText(editableCopy, "263dfc605980f54f", "محصولات ↖")}
          </Link>
          <Link href="/portfolio">
            {siteText(editableCopy, "1bf48fd9c457c5f7", "نمونه‌کارها ↖")}
          </Link>
          <Link href="/contact">
            {siteText(editableCopy, "17e4715424fc4236", "تماس با ما ↖")}
          </Link>
        </nav>
      </div>
    </section>
  );
}

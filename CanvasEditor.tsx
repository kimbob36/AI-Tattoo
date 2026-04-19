'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, Rect, FabricImage } from 'fabric';
import { Download, Layers, Mic, Move3D, Save, Sparkles, Upload, Wand2 } from 'lucide-react';
import { toast } from 'sonner';
import { TattooProject } from '@/lib/types';
import { appEnv, missingEnv } from '@/lib/env';
import { downloadDataUrl, fileToDataUrl } from '@/lib/utils';
import { SetupApiKeyModal } from '@/components/ui/SetupApiKeyModal';

const DEFAULT_PROMPT = `Luxury blackwork sleeve with geometric flow, ornamental filigree, premium line weight balance, tattoo-ready contrast`;

type WarpSettings = {
  rotateX: number;
  rotateY: number;
  scale: number;
  skewX: number;
  skewY: number;
};

interface CanvasEditorProps {
  initialProject: TattooProject | null;
  userId: string;
  aiEnabled: boolean;
}

export function CanvasEditor({ initialProject, userId, aiEnabled }: CanvasEditorProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fabricRef = useRef<Canvas | null>(null);
  const [prompt, setPrompt] = useState(initialProject?.prompt || DEFAULT_PROMPT);
  const [title, setTitle] = useState(initialProject?.title || 'Untitled Session');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isRefining, setIsRefining] = useState(false);
  const [bodyReference, setBodyReference] = useState<string | null>(initialProject?.body_reference_url || null);
  const [projectId, setProjectId] = useState(initialProject?.id || null);
  const [mode, setMode] = useState<'design' | 'stencil'>(initialProject?.mode || 'design');
  const [layers, setLayers] = useState<Array<{ id: string; name: string }>>([]);
  const [overlayPreview, setOverlayPreview] = useState('');
  const [setupModal, setSetupModal] = useState<{ open: boolean; title: string; description: string; missingKeys: string[] }>({
    open: false,
    title: '',
    description: '',
    missingKeys: []
  });
  const [warp, setWarp] = useState<WarpSettings>({ rotateX: 12, rotateY: -10, scale: 1, skewX: 0, skewY: 0 });
  const recognitionRef = useRef<SpeechRecognition | null>(null);

  const aiMissing = useMemo(() => missingEnv(['openRouterApiKey', 'huggingFaceApiKey']), []);

  useEffect(() => {
    if (!canvasRef.current) return;

    const canvas = new Canvas(canvasRef.current, {
      width: 1100,
      height: 1400,
      backgroundColor: '#faf7ef',
      preserveObjectStacking: true,
      selection: true
    });

    fabricRef.current = canvas;

    const baseGuide = new Rect({
      width: 900,
      height: 1200,
      left: 100,
      top: 100,
      fill: 'rgba(0,0,0,0)',
      stroke: '#D4AF37',
      strokeDashArray: [10, 10],
      rx: 24,
      ry: 24,
      selectable: false,
      evented: false
    });

    canvas.add(baseGuide);
    canvas.sendObjectToBack(baseGuide);

    const syncLayers = () => {
      const current = canvas.getObjects().filter((object) => object !== baseGuide).map((object, index) => ({
        id: object.__uid || `layer-${index}`,
        name: object.type === 'image' ? `Image Layer ${index + 1}` : `${object.type} ${index + 1}`
      }));
      setLayers(current.reverse());
      setOverlayPreview(canvas.toDataURL({ format: 'png', multiplier: 1 }));
    };

    canvas.on('object:added', syncLayers);
    canvas.on('object:removed', syncLayers);
    canvas.on('object:modified', syncLayers);

    if (initialProject?.fabric_json) {
      canvas.loadFromJSON(initialProject.fabric_json).then(() => {
        canvas.renderAll();
        syncLayers();
      }).catch(() => syncLayers());
    } else {
      syncLayers();
    }

    return () => {
      canvas.dispose();
      fabricRef.current = null;
    };
  }, [initialProject]);

  async function addImageLayer(src: string, name = 'Generated Design') {
    const canvas = fabricRef.current;
    if (!canvas) return;

    const img = await FabricImage.fromURL(src, { crossOrigin: 'anonymous' });
    img.set({
      left: 200,
      top: 180,
      scaleX: 0.8,
      scaleY: 0.8,
      cornerColor: '#39FF14',
      borderColor: '#39FF14',
      transparentCorners: false,
      shadow: '0 20px 40px rgba(0,0,0,0.28)'
    });
    // @ts-expect-error internal helper
    img.__uid = crypto.randomUUID();
    // @ts-expect-error friendly display name
    img.name = name;
    canvas.add(img);
    canvas.setActiveObject(img);
    canvas.renderAll();
  }

  async function handleBodyReferenceUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    const dataUrl = await fileToDataUrl(file);
    setBodyReference(dataUrl);
    toast.success('Body reference uploaded');
  }

  async function handleAddLocalLayer(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    const dataUrl = await fileToDataUrl(file);
    await addImageLayer(dataUrl, file.name);
    toast.success('Artwork layer added');
  }

  async function handleGenerate() {
    if (!aiEnabled) {
      toast.error('Subscribe to unlock image generation');
      return;
    }
    const missing = missingEnv(['huggingFaceApiKey']);
    if (missing.length) {
      setSetupModal({
        open: true,
        title: 'Image generation needs a Hugging Face key',
        description: 'InkSync AI uses Hugging Face Inference Providers for free-tier tattoo concept generation.',
        missingKeys: missing.map((key) => key === 'huggingFaceApiKey' ? 'HUGGINGFACE_API_KEY' : key)
      });
      return;
    }

    try {
      setIsGenerating(true);
      const res = await fetch('/api/generate-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Generation failed');
      await addImageLayer(data.image, 'AI Generation');
      toast.success('Design generated and added as a movable layer');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Generation failed');
    } finally {
      setIsGenerating(false);
    }
  }

  async function handleRefinePrompt() {
    if (!aiEnabled) {
      toast.error('Subscribe to unlock AI refinement');
      return;
    }
    const missing = missingEnv(['openRouterApiKey']);
    if (missing.length) {
      setSetupModal({
        open: true,
        title: 'Prompt refinement needs OpenRouter',
        description: 'InkSync AI uses a free OpenRouter model to strengthen tattoo prompts and stylistic constraints.',
        missingKeys: missing.map((key) => key === 'openRouterApiKey' ? 'OPENROUTER_API_KEY' : key)
      });
      return;
    }

    try {
      setIsRefining(true);
      const res = await fetch('/api/openrouter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Refinement failed');
      setPrompt(data.prompt);
      toast.success('Prompt refined');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Refinement failed');
    } finally {
      setIsRefining(false);
    }
  }

  async function handleSaveProject() {
    const canvas = fabricRef.current;
    if (!canvas) return;

    const payload = {
      id: projectId,
      title,
      prompt,
      body_reference_url: bodyReference,
      mode,
      fabric_json: JSON.stringify(canvas.toJSON())
    };

    const res = await fetch('/api/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.error || 'Save failed');
      return;
    }
    setProjectId(data.project.id);
    toast.success('Project saved to Supabase');
  }

  function handleDeleteSelected() {
    const canvas = fabricRef.current;
    const selected = canvas?.getActiveObjects() || [];
    selected.forEach((object) => canvas?.remove(object));
    canvas?.discardActiveObject();
    canvas?.renderAll();
  }

  async function handleStencilize() {
    const canvas = fabricRef.current;
    if (!canvas) return;

    const exportCanvas = canvas.toCanvasElement({ multiplier: 1 });
    const ctx = exportCanvas.getContext('2d');
    if (!ctx) return;
    const imageData = ctx.getImageData(0, 0, exportCanvas.width, exportCanvas.height);
    const sobel = applySobelStencil(imageData);
    ctx.putImageData(sobel, 0, 0);
    const dataUrl = exportCanvas.toDataURL('image/png');
    canvas.clear();
    const guide = new Rect({ width: 900, height: 1200, left: 100, top: 100, fill: 'rgba(0,0,0,0)', stroke: '#D4AF37', strokeDashArray: [10, 10], rx: 24, ry: 24, selectable: false, evented: false });
    canvas.add(guide);
    await addImageLayer(dataUrl, 'Stencil Output');
    setMode('stencil');
    toast.success('Stencil Mode applied with Sobel edge detection');
  }

  async function handleExport() {
    const canvas = fabricRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL({ format: 'png', multiplier: 2 });
    downloadDataUrl(dataUrl, `${title.toLowerCase().replace(/\s+/g, '-') || 'inksync-design'}.png`);
  }

  function startVoiceCapture() {
    const SpeechRecognitionImpl = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognitionImpl) {
      toast.error('Speech recognition is not supported on this browser');
      return;
    }

    const recognition = new SpeechRecognitionImpl();
    recognition.lang = 'en-US';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onresult = (event: SpeechRecognitionEvent) => {
      const transcript = event.results[0]?.[0]?.transcript || '';
      setPrompt((prev) => prev ? `${prev}. ${transcript}` : transcript);
      toast.success('Voice prompt captured');
    };
    recognition.onerror = () => toast.error('Microphone capture failed');
    recognition.start();
    recognitionRef.current = recognition;
  }

  return (
    <div className="grid" style={{ gridTemplateColumns: '420px minmax(0, 1fr)' }}>
      <section className="card glow" style={{ padding: 20, alignSelf: 'start', position: 'sticky', top: 20 }}>
        <div className="section-title">
          <div>
            <div className="badge">Canvas Control</div>
            <h2 style={{ margin: '10px 0 6px' }}>Tattoo Design Console</h2>
          </div>
          <div className="badge">{aiEnabled ? 'Pro Active' : 'Locked'}</div>
        </div>

        <div className="grid" style={{ marginTop: 18 }}>
          <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Session title" />
          <div style={{ position: 'relative' }}>
            <textarea className="textarea" value={prompt} onChange={(e) => setPrompt(e.target.value)} />
            <button className="btn" onClick={startVoiceCapture} style={{ position: 'absolute', right: 12, bottom: 12 }}>
              <Mic size={16} />
            </button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <button className="btn btn-primary" onClick={handleRefinePrompt} disabled={isRefining}>{isRefining ? 'Refining...' : 'Refine Prompt'}</button>
            <button className="btn btn-primary" onClick={handleGenerate} disabled={isGenerating}>{isGenerating ? 'Generating...' : 'Generate Image'}</button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <label className="btn" style={{ display: 'grid', placeItems: 'center' }}>
              <input hidden type="file" accept="image/*" onChange={handleAddLocalLayer} />
              <span style={{ display: 'inline-flex', gap: 8, alignItems: 'center' }}><Upload size={16} /> Add Layer</span>
            </label>
            <label className="btn" style={{ display: 'grid', placeItems: 'center' }}>
              <input hidden type="file" accept="image/*" onChange={handleBodyReferenceUpload} />
              <span style={{ display: 'inline-flex', gap: 8, alignItems: 'center' }}><Move3D size={16} /> Body Photo</span>
            </label>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <button className="btn" onClick={handleStencilize}><Wand2 size={16} /> Stencil Mode</button>
            <button className="btn btn-danger" onClick={handleDeleteSelected}>Delete Selected</button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <button className="btn" onClick={handleSaveProject}><Save size={16} /> Save</button>
            <button className="btn" onClick={handleExport}><Download size={16} /> Export PNG</button>
          </div>
        </div>

        <div className="card" style={{ marginTop: 18, padding: 18, borderRadius: 20 }}>
          <div className="section-title">
            <div className="badge"><Layers size={14} /> Layers</div>
            <div style={{ fontSize: 13, color: 'var(--muted)' }}>{layers.length} objects</div>
          </div>
          <div style={{ display: 'grid', gap: 10, marginTop: 14 }}>
            {layers.map((layer) => (
              <div key={layer.id} style={{ padding: '12px 14px', borderRadius: 16, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(212,175,55,0.14)' }}>
                {layer.name}
              </div>
            ))}
          </div>
        </div>

        <div className="card" style={{ marginTop: 18, padding: 18, borderRadius: 20 }}>
          <div className="badge">Anatomy Warp</div>
          <p style={{ color: 'var(--muted)', lineHeight: 1.6 }}>Overlay the canvas on a body reference and fine-tune perspective for placement previews.</p>
          {(['rotateX', 'rotateY', 'scale', 'skewX', 'skewY'] as Array<keyof WarpSettings>).map((key) => (
            <label key={key} style={{ display: 'grid', gap: 6, marginTop: 12 }}>
              <span style={{ textTransform: 'capitalize', fontSize: 14 }}>{key}: {warp[key]}</span>
              <input
                type="range"
                min={key === 'scale' ? 0.4 : -40}
                max={key === 'scale' ? 1.4 : 40}
                step={key === 'scale' ? 0.02 : 1}
                value={warp[key]}
                onChange={(e) => setWarp((prev) => ({ ...prev, [key]: Number(e.target.value) }))}
              />
            </label>
          ))}
        </div>
      </section>

      <section className="grid" style={{ gap: 18 }}>
        {bodyReference ? (
          <div className="card glow" style={{ padding: 18 }}>
            <div className="section-title">
              <div>
                <div className="badge">Body Placement Preview</div>
                <h3 style={{ margin: '10px 0 0' }}>Warped Anatomy Overlay</h3>
              </div>
              <div className="badge"><Sparkles size={14} /> Live Perspective</div>
            </div>
            <div style={{ position: 'relative', marginTop: 18, minHeight: 700, borderRadius: 28, overflow: 'hidden', background: '#0e0e0e' }}>
              <img src={bodyReference} alt="Body reference" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
              <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', perspective: 1400, pointerEvents: 'none' }}>
                <div style={{ transform: `rotateX(${warp.rotateX}deg) rotateY(${warp.rotateY}deg) scale(${warp.scale}) skew(${warp.skewX}deg, ${warp.skewY}deg)`, transformStyle: 'preserve-3d', width: '55%', boxShadow: '0 30px 80px rgba(0,0,0,0.45)' }}>
                  <img src={overlayPreview} alt="Tattoo overlay" style={{ width: '100%', opacity: 0.86, mixBlendMode: 'multiply', filter: 'contrast(1.1)' }} />
                </div>
              </div>
            </div>
          </div>
        ) : null}

        <div className="card glow" style={{ padding: 18, overflow: 'hidden' }}>
          <div className="section-title">
            <div>
              <div className="badge">Editor</div>
              <h3 style={{ margin: '10px 0 0' }}>Fabric.js Multi-Layer Canvas</h3>
            </div>
            <div className="badge">Mode: {mode}</div>
          </div>
          <div style={{ overflow: 'auto', marginTop: 18, borderRadius: 24, border: '1px solid rgba(212,175,55,0.16)' }}>
            <canvas ref={canvasRef} />
          </div>
        </div>
      </section>

      <SetupApiKeyModal
        open={setupModal.open}
        onClose={() => setSetupModal((prev) => ({ ...prev, open: false }))}
        title={setupModal.title}
        description={setupModal.description}
        missingKeys={setupModal.missingKeys}
      />
    </div>
  );
}

declare global {
  interface Window {
    SpeechRecognition?: new () => SpeechRecognition;
    webkitSpeechRecognition?: new () => SpeechRecognition;
  }

  interface SpeechRecognition extends EventTarget {
    lang: string;
    interimResults: boolean;
    maxAlternatives: number;
    onresult: ((event: SpeechRecognitionEvent) => void) | null;
    onerror: (() => void) | null;
    start: () => void;
  }

  interface SpeechRecognitionEvent {
    results: ArrayLike<ArrayLike<{ transcript: string }>>;
  }
}

function applySobelStencil(imageData: ImageData) {
  const { width, height, data } = imageData;
  const grayscale = new Uint8ClampedArray(width * height);

  for (let i = 0; i < width * height; i++) {
    const idx = i * 4;
    grayscale[i] = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
  }

  const out = new ImageData(width, height);
  const gxKernel = [-1, 0, 1, -2, 0, 2, -1, 0, 1];
  const gyKernel = [-1, -2, -1, 0, 0, 0, 1, 2, 1];

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      let gx = 0;
      let gy = 0;
      let k = 0;
      for (let ky = -1; ky <= 1; ky++) {
        for (let kx = -1; kx <= 1; kx++) {
          const pixel = grayscale[(y + ky) * width + (x + kx)];
          gx += pixel * gxKernel[k];
          gy += pixel * gyKernel[k];
          k++;
        }
      }
      const mag = Math.sqrt(gx * gx + gy * gy);
      const value = mag > 120 ? 0 : 255;
      const idx = (y * width + x) * 4;
      out.data[idx] = value;
      out.data[idx + 1] = value;
      out.data[idx + 2] = value;
      out.data[idx + 3] = 255;
    }
  }

  return out;
}

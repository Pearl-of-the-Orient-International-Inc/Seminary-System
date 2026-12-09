"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import bwipjs from "bwip-js/browser";
import QRCode from "qrcode";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Barcode,
  Bold,
  Crosshair,
  Italic,
  QrCode,
  RotateCcw,
  Type,
  Underline,
  Upload,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

import type { DiplomaCodePlacement, DiplomaCustomFont, DiplomaNamePlacement, UploadedDiplomaLayout } from "./diploma-layout.types";

type Target = "name" | "qr" | "barcode";

const DEFAULT_NAME: DiplomaNamePlacement = {
  centerXPercent: 50,
  centerYPercent: 49,
  maxWidthPercent: 62,
  fontSizePercent: 4.8,
  colorHex: "#034316",
  forceUppercase: true,
  fontFamily: "times",
  fontWeight: "bold",
  fontStyle: "normal",
  textAlign: "center",
  underline: false,
};

const DEFAULT_CODES: DiplomaCodePlacement = {
  qr: { enabled: true, centerXPercent: 86, centerYPercent: 88, sizePercent: 11 },
  barcode: { enabled: true, centerXPercent: 24, centerYPercent: 90, widthPercent: 24, heightPercent: 7 },
};

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

type Props = {
  layout: UploadedDiplomaLayout | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (id: string, placement: { namePlacement: DiplomaNamePlacement; codePlacement: DiplomaCodePlacement }) => void;
  customFonts: DiplomaCustomFont[];
  onUploadFonts: (files: File[]) => Promise<void>;
  onRemoveFont: (id: string) => Promise<void>;
};

export function DiplomaLayoutPlacementDialog({ layout, open, onOpenChange, onSave, customFonts, onUploadFonts, onRemoveFont }: Props) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const fontInputRef = useRef<HTMLInputElement | null>(null);
  const [target, setTarget] = useState<Target>("name");
  const [name, setName] = useState<DiplomaNamePlacement>(DEFAULT_NAME);
  const [codes, setCodes] = useState<DiplomaCodePlacement>(DEFAULT_CODES);
  const [dragging, setDragging] = useState(false);
  const [uploadingFonts, setUploadingFonts] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [barcodeDataUrl, setBarcodeDataUrl] = useState<string | null>(null);
  const [stageWidth, setStageWidth] = useState(0);
  const [previewFontFamily, setPreviewFontFamily] = useState<string | null>(null);
  const setStageNode = useCallback((node: HTMLDivElement | null) => {
    stageRef.current = node;
    // The placement dialog can mount after the layout is selected. Measure
    // immediately so font-size controls never remain on the 16px fallback.
    setStageWidth(node?.getBoundingClientRect().width ?? 0);
  }, []);

  useEffect(() => {
    if (!layout) return;
    setName({ ...DEFAULT_NAME, ...layout.namePlacement });
    setCodes({ ...DEFAULT_CODES, ...layout.codePlacement, qr: { ...DEFAULT_CODES.qr, ...layout.codePlacement.qr }, barcode: { ...DEFAULT_CODES.barcode, ...layout.codePlacement.barcode } });
  }, [layout]);

  useEffect(() => {
    let active = true;
    void QRCode.toDataURL("https://seminary.pearlchaplaincy.org/credentials/verify/sample", { width: 400, margin: 2 }).then((value) => active && setQrDataUrl(value));
    try {
      const canvas = document.createElement("canvas");
      bwipjs.toCanvas(canvas, { bcid: "ean13", text: "9784260000017", scale: 3, height: 22, includetext: true, textxalign: "center", textsize: 10, backgroundcolor: "FFFFFF" });
      setBarcodeDataUrl(canvas.toDataURL("image/png"));
    } catch {
      setBarcodeDataUrl(null);
    }
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const updateWidth = () => setStageWidth(stage.getBoundingClientRect().width);
    updateWidth();
    const observer = new ResizeObserver(updateWidth);
    observer.observe(stage);
    return () => observer.disconnect();
  }, [layout?.id]);

  useEffect(() => {
    const customFont = customFonts.find((font) => font.id === name.fontFamily);
    if (!customFont) {
      setPreviewFontFamily(null);
      return;
    }

    let active = true;
    const family = `diploma-preview-${customFont.id}`;
    const fontFace = new FontFace(family, customFont.bytes);
    void fontFace.load().then((loaded) => {
      if (!active) return;
      document.fonts.add(loaded);
      setPreviewFontFamily(family);
    }).catch(() => active && setPreviewFontFamily(null));
    return () => { active = false; };
  }, [customFonts, name.fontFamily]);

  const updateName = (value: Partial<DiplomaNamePlacement>) => setName((current) => ({ ...current, ...value }));
  const updateCodes = (value: { qr?: Partial<DiplomaCodePlacement["qr"]>; barcode?: Partial<DiplomaCodePlacement["barcode"]> }) => setCodes((current) => ({ qr: { ...current.qr, ...value.qr }, barcode: { ...current.barcode, ...value.barcode } }));
  const moveTarget = (x: number, y: number) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    const centerXPercent = ((x - rect.left) / rect.width) * 100;
    const centerYPercent = ((y - rect.top) / rect.height) * 100;
    if (target === "name") updateName({ centerXPercent: clamp(centerXPercent, 5, 95), centerYPercent: clamp(centerYPercent, 5, 95) });
    else updateCodes({ [target]: { centerXPercent: clamp(centerXPercent, 2, 98), centerYPercent: clamp(centerYPercent, 2, 98) } });
  };

  const activePosition = target === "name" ? name : codes[target];
  const aspectRatio = layout ? `${layout.pageWidth} / ${layout.pageHeight}` : "4 / 3";
  const previewFontSize = layout && stageWidth
    ? stageWidth * name.fontSizePercent / 100
    : 16;
  const previewFontStack = previewFontFamily
    ? `"${previewFontFamily}", serif`
    : name.fontFamily === "helvetica"
      ? "Helvetica, Arial, sans-serif"
      : name.fontFamily === "courier"
        ? "Courier New, monospace"
        : "Times New Roman, serif";

  return <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="max-w-6xl! gap-0 overflow-x-hidden overflow-y-auto p-0 sm:max-h-[92vh]">
      <DialogHeader className="border-b px-6 py-5"><DialogTitle>Diploma Element Placement</DialogTitle><DialogDescription>Set the name, QR code, and barcode positions for this diploma template.</DialogDescription></DialogHeader>
      {layout ? <div className="grid lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="border-b p-5 lg:border-b-0 lg:border-r lg:p-6">
          <div ref={setStageNode} className="relative mx-auto w-full max-w-4xl touch-none select-none overflow-hidden rounded-[1.75rem] border bg-white shadow-sm" style={{ aspectRatio }} onPointerDown={(event) => { setDragging(true); moveTarget(event.clientX, event.clientY); }} onPointerMove={(event) => dragging && moveTarget(event.clientX, event.clientY)} onPointerUp={() => setDragging(false)} onPointerLeave={() => setDragging(false)}>
            <iframe title={`${layout.name} preview`} src={`${layout.previewUrl}#toolbar=0&navpanes=0&scrollbar=0`} className="pointer-events-none absolute inset-0 h-full w-full bg-white" tabIndex={-1} />
            <div className="pointer-events-none absolute inset-0">
              <div className="absolute" style={{ left: `${name.centerXPercent}%`, top: `${name.centerYPercent}%`, width: `${name.maxWidthPercent}%`, transform: "translate(-50%, -50%)" }}>
                <span className="block whitespace-nowrap" style={{ color: name.colorHex, fontFamily: previewFontStack, fontSize: `${previewFontSize}px`, fontWeight: name.fontWeight, fontStyle: name.fontStyle, lineHeight: 1, textAlign: name.textAlign, textDecoration: name.underline ? "underline" : "none" }}>{name.forceUppercase ? "SAMPLE GRADUATE NAME" : "Sample Graduate Name"}</span>
              </div>
              {codes.qr.enabled && qrDataUrl ? <img src={qrDataUrl} alt="" className="absolute -translate-x-1/2 -translate-y-1/2 bg-white" style={{ left: `${codes.qr.centerXPercent}%`, top: `${codes.qr.centerYPercent}%`, width: `${codes.qr.sizePercent}%`, aspectRatio: "1 / 1" }} /> : null}
              {codes.barcode.enabled && barcodeDataUrl ? <img src={barcodeDataUrl} alt="" className="absolute -translate-x-1/2 -translate-y-1/2 bg-white object-fill" style={{ left: `${codes.barcode.centerXPercent}%`, top: `${codes.barcode.centerYPercent}%`, width: `${codes.barcode.widthPercent}%`, height: `${codes.barcode.heightPercent}%` }} /> : null}
            </div>
            <button type="button" className="absolute rounded-full border-2 border-white bg-emerald-950/90 p-2 text-white shadow-lg" style={{ left: `${activePosition.centerXPercent}%`, top: `${activePosition.centerYPercent}%`, transform: "translate(-50%, -50%)" }} aria-label={`Move ${target}`}>{target === "name" ? <Crosshair className="size-4" /> : target === "qr" ? <QrCode className="size-4" /> : <Barcode className="size-4" />}</button>
          </div>
          <p className="mt-3 text-sm text-muted-foreground">Choose an element, then drag anywhere on the preview to reposition it.</p>
        </div>
        <div className="space-y-5 p-5 lg:p-6">
          <div className="rounded-2xl border bg-accent/15 p-4 text-sm text-muted-foreground"><p className="font-medium text-foreground">{layout.name}</p><p className="mt-1">{Math.round(layout.pageWidth)} × {Math.round(layout.pageHeight)} PDF canvas</p></div>
          <Tabs value={target} onValueChange={(value) => setTarget(value as Target)}><TabsList className="grid w-full grid-cols-3"><TabsTrigger value="name"><Type className="size-4" />Name</TabsTrigger><TabsTrigger value="qr"><QrCode className="size-4" />QR</TabsTrigger><TabsTrigger value="barcode"><Barcode className="size-4" />Barcode</TabsTrigger></TabsList></Tabs>
          {target === "name" ? <NameControls name={name} onChange={updateName} customFonts={customFonts} fontInputRef={fontInputRef} uploadingFonts={uploadingFonts} onUploadFonts={async (files) => { setUploadingFonts(true); try { await onUploadFonts(files); } finally { setUploadingFonts(false); } }} onRemoveFont={onRemoveFont} /> : <CodeControls target={target} placement={codes[target]} onChange={(value) => updateCodes({ [target]: value })} />}
          <Button type="button" variant="outline" className="w-full" onClick={() => target === "name" ? setName(DEFAULT_NAME) : updateCodes({ [target]: DEFAULT_CODES[target] })}><RotateCcw className="size-4" />Reset {target} placement</Button>
        </div>
      </div> : null}
      <DialogFooter className="border-t px-6 py-4"><Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button><Button onClick={() => { if (!layout) return; onSave(layout.id, { namePlacement: name, codePlacement: codes }); onOpenChange(false); }}>Save placement</Button></DialogFooter>
    </DialogContent>
  </Dialog>;
}

function NameControls({ name, onChange, customFonts, fontInputRef, uploadingFonts, onUploadFonts, onRemoveFont }: { name: DiplomaNamePlacement; onChange: (value: Partial<DiplomaNamePlacement>) => void; customFonts: DiplomaCustomFont[]; fontInputRef: React.RefObject<HTMLInputElement | null>; uploadingFonts: boolean; onUploadFonts: (files: File[]) => Promise<void>; onRemoveFont: (id: string) => Promise<void> }) {
  return <div className="space-y-4">
    <div className="space-y-3 rounded-2xl border p-4"><div className="flex items-center justify-between"><Label>Font</Label><input ref={fontInputRef} type="file" accept=".ttf,.otf,font/ttf,font/otf" multiple className="hidden" onChange={(event) => { const files = Array.from(event.target.files ?? []); if (files.length) void onUploadFonts(files).finally(() => { event.target.value = ""; }); }} /><Button type="button" size="sm" variant="outline" onClick={() => fontInputRef.current?.click()} disabled={uploadingFonts}><Upload className="size-4" />{uploadingFonts ? "Uploading" : "Upload font"}</Button></div>
      <Select value={name.fontFamily} onValueChange={(fontFamily) => onChange({ fontFamily })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="times">Times New Roman</SelectItem><SelectItem value="helvetica">Helvetica</SelectItem><SelectItem value="courier">Courier New</SelectItem>{customFonts.map((font) => <SelectItem key={font.id} value={font.id}>{font.family} · {font.format.toUpperCase()}</SelectItem>)}</SelectContent></Select>
      <div className="flex flex-wrap items-center gap-2"><Select value={String(Math.round(name.fontSizePercent * 10))} onValueChange={(value) => onChange({ fontSizePercent: Number(value) / 10 })}><SelectTrigger className="w-24"><SelectValue /></SelectTrigger><SelectContent>{[18,24,30,36,42,48,60,72,84,96,120,144,180,240].map((value) => <SelectItem key={value} value={String(value)}>{value / 10}%</SelectItem>)}</SelectContent></Select><ToggleButton active={name.fontWeight === "bold"} label="Bold" onClick={() => onChange({ fontWeight: name.fontWeight === "bold" ? "normal" : "bold" })}><Bold className="size-4" /></ToggleButton><ToggleButton active={name.fontStyle === "italic"} label="Italic" onClick={() => onChange({ fontStyle: name.fontStyle === "italic" ? "normal" : "italic" })}><Italic className="size-4" /></ToggleButton><ToggleButton active={name.underline} label="Underline" onClick={() => onChange({ underline: !name.underline })}><Underline className="size-4" /></ToggleButton><span className="mx-1 h-6 border-l" />{([ ["left", AlignLeft], ["center", AlignCenter], ["right", AlignRight] ] as const).map(([align, Icon]) => <ToggleButton key={align} active={name.textAlign === align} label={`Align ${align}`} onClick={() => onChange({ textAlign: align })}><Icon className="size-4" /></ToggleButton>)}</div>
      {customFonts.length ? <div className="flex flex-wrap gap-2">{customFonts.map((font) => <span key={font.id} className="inline-flex items-center gap-1 rounded-full border px-2 py-1 text-xs">{font.family}<button type="button" onClick={() => void onRemoveFont(font.id)} aria-label={`Remove ${font.family}`}><X className="size-3" /></button></span>)}</div> : <p className="text-xs text-muted-foreground">Upload .ttf or .otf fonts. They are saved in this browser for diploma templates.</p>}</div>
    <Range label="Horizontal Position" value={name.centerXPercent} min={0} max={100} step={0.5} onChange={(centerXPercent) => onChange({ centerXPercent })} /><Range label="Vertical Position" value={name.centerYPercent} min={0} max={100} step={0.5} onChange={(centerYPercent) => onChange({ centerYPercent })} /><Range label="Text Width" value={name.maxWidthPercent} min={20} max={95} step={0.5} onChange={(maxWidthPercent) => onChange({ maxWidthPercent })} /><Range label="Font Size" value={name.fontSizePercent} min={1.5} max={24} step={0.1} onChange={(fontSizePercent) => onChange({ fontSizePercent })} />
    <div className="space-y-3 rounded-2xl border p-4"><div className="flex items-center justify-between gap-3"><div><Label>Uppercase name</Label><p className="text-xs text-muted-foreground">Match templates that expect all caps.</p></div><Switch checked={name.forceUppercase} onCheckedChange={(forceUppercase) => onChange({ forceUppercase })} /></div><div className="flex items-center justify-between"><div><Label>Name color</Label><p className="text-xs text-muted-foreground">Use the color that fits this diploma.</p></div><input type="color" value={name.colorHex} className="size-9 cursor-pointer rounded border bg-transparent p-0.5" onChange={(event) => onChange({ colorHex: event.target.value })} /></div></div>
  </div>;
}

function CodeControls({ target, placement, onChange }: { target: "qr" | "barcode"; placement: DiplomaCodePlacement["qr"] | DiplomaCodePlacement["barcode"]; onChange: (value: Record<string, number | boolean>) => void }) {
  const isBarcode = target === "barcode";
  const barcode = placement as DiplomaCodePlacement["barcode"];
  const qr = placement as DiplomaCodePlacement["qr"];
  return <div className="space-y-4"><div className="flex items-center justify-between rounded-2xl border p-4"><div><Label>Show on diploma</Label><p className="text-xs text-muted-foreground">Print this element on each diploma.</p></div><Switch checked={placement.enabled} onCheckedChange={(enabled) => onChange({ enabled })} /></div><Range label="Horizontal Position" value={placement.centerXPercent} min={0} max={100} step={0.5} onChange={(centerXPercent) => onChange({ centerXPercent })} /><Range label="Vertical Position" value={placement.centerYPercent} min={0} max={100} step={0.5} onChange={(centerYPercent) => onChange({ centerYPercent })} />{isBarcode ? <><Range label="Barcode Width" value={barcode.widthPercent} min={5} max={80} step={0.5} onChange={(widthPercent) => onChange({ widthPercent })} /><Range label="Barcode Height" value={barcode.heightPercent} min={2} max={30} step={0.5} onChange={(heightPercent) => onChange({ heightPercent })} /></> : <Range label="QR Size" value={qr.sizePercent} min={3} max={35} step={0.5} onChange={(sizePercent) => onChange({ sizePercent })} />}</div>;
}

function Range({ label, value, min, max, step, onChange }: { label: string; value: number; min: number; max: number; step: number; onChange: (value: number) => void }) { return <div className="space-y-2"><div className="flex justify-between gap-3"><Label>{label}</Label><span className="text-xs text-muted-foreground">{value.toFixed(1)}%</span></div><Slider min={min} max={max} step={step} value={[value]} onValueChange={([next]) => onChange(clamp(next ?? value, min, max))} /></div>; }
function ToggleButton({ active, label, onClick, children }: { active: boolean; label: string; onClick: () => void; children: React.ReactNode }) { return <Button type="button" size="icon-sm" variant={active ? "secondary" : "outline"} onClick={onClick} aria-label={label}>{children}</Button>; }

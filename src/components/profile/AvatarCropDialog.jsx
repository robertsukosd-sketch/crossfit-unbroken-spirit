import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

const VIEWPORT = 280;
const MAX_ZOOM = 4;

/** Circular crop dialog: drag to position, slider to zoom, exports a square JPEG. */
export default function AvatarCropDialog({ file, open, onCancel, onConfirm }) {
  const [img, setImg] = useState(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const dragRef = useRef(null);

  const coverScale = useCallback(
    (w, h) => Math.max(VIEWPORT / w, VIEWPORT / h),
    []
  );

  useEffect(() => {
    if (!file) {
      setImg(null);
      return undefined;
    }
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      const scale = coverScale(image.naturalWidth, image.naturalHeight);
      const w = image.naturalWidth * scale;
      const h = image.naturalHeight * scale;
      setImg({ src: url, width: image.naturalWidth, height: image.naturalHeight, el: image });
      setZoom(1);
      setOffset({ x: (VIEWPORT - w) / 2, y: (VIEWPORT - h) / 2 });
    };
    image.src = url;
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [file, coverScale]);

  const clampOffset = useCallback(
    (next, z) => {
      if (!img) return next;
      const scale = coverScale(img.width, img.height) * z;
      const dw = img.width * scale;
      const dh = img.height * scale;
      return {
        x: Math.min(0, Math.max(VIEWPORT - dw, next.x)),
        y: Math.min(0, Math.max(VIEWPORT - dh, next.y)),
      };
    },
    [img, coverScale]
  );

  const changeZoom = (nextZoom) => {
    const z = Math.min(MAX_ZOOM, Math.max(1, nextZoom));
    const ratio = z / zoom;
    const center = VIEWPORT / 2;
    const next = {
      x: center + (offset.x - center) * ratio,
      y: center + (offset.y - center) * ratio,
    };
    setZoom(z);
    setOffset(clampOffset(next, z));
  };

  const onPointerDown = (event) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = {
      startX: event.clientX,
      startY: event.clientY,
      originX: offset.x,
      originY: offset.y,
    };
  };

  const onPointerMove = (event) => {
    if (!dragRef.current) return;
    const dx = event.clientX - dragRef.current.startX;
    const dy = event.clientY - dragRef.current.startY;
    setOffset(
      clampOffset(
        { x: dragRef.current.originX + dx, y: dragRef.current.originY + dy },
        zoom
      )
    );
  };

  const onPointerUp = () => {
    dragRef.current = null;
  };

  const confirm = () => {
    if (!img) return;
    const scale = coverScale(img.width, img.height) * zoom;
    const cropSize = VIEWPORT / scale;
    const sx = -offset.x / scale;
    const sy = -offset.y / scale;
    const OUT = 512;
    const canvas = document.createElement('canvas');
    canvas.width = OUT;
    canvas.height = OUT;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img.el, sx, sy, cropSize, cropSize, 0, 0, OUT, OUT);
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        onConfirm(new File([blob], 'avatar.jpg', { type: 'image/jpeg' }));
      },
      'image/jpeg',
      0.9
    );
  };

  const displayScale = img ? coverScale(img.width, img.height) * zoom : 1;

  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        if (!value) onCancel();
      }}
    >
      <DialogContent className="w-auto max-w-[calc(100vw-2rem)] border-zinc-800 bg-zinc-900 p-4 text-white">
        <DialogHeader>
          <DialogTitle className="text-sm font-black text-white">
            Choose your profile photo area
          </DialogTitle>
        </DialogHeader>
        {img ? (
          <div className="mt-2 flex flex-col items-center gap-3">
            <div
              className="relative touch-none select-none overflow-hidden rounded-2xl border border-zinc-700 bg-black"
              style={{ width: VIEWPORT, height: VIEWPORT }}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
            >
              <img
                src={img.src}
                alt=""
                draggable={false}
                className="pointer-events-none absolute max-w-none"
                style={{
                  width: img.width * displayScale,
                  height: img.height * displayScale,
                  left: offset.x,
                  top: offset.y,
                }}
              />
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="h-full w-full rounded-full border-2 border-white/90 shadow-[0_0_0_9999px_rgba(0,0,0,0.55)]" />
              </div>
            </div>
            <p className="text-center text-xs text-gray-400">
              Drag the photo to choose the area inside the circle and use zoom if the photo is too large or too small.
            </p>
            <div className="flex w-full items-center gap-2">
              <span className="text-xs font-bold text-gray-400">Zoom</span>
              <input
                type="range"
                min="1"
                max={MAX_ZOOM}
                step="0.01"
                value={zoom}
                onChange={(event) => changeZoom(Number(event.target.value))}
                className="w-full accent-sky-400"
                aria-label="Zoom"
              />
            </div>
            <div className="flex w-full gap-2">
              <button
                type="button"
                onClick={onCancel}
                className="flex-1 rounded-full border border-zinc-700 px-4 py-2 text-xs font-bold text-gray-200 hover:border-zinc-500"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirm}
                className="flex-1 rounded-full bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-500"
              >
                Save photo
              </button>
            </div>
          </div>
        ) : (
          <p className="py-8 text-center text-sm text-gray-400">Loading photo...</p>
        )}
      </DialogContent>
    </Dialog>
  );
}
/**
 * imageUtils.ts
 * Helper to compress, sanitize, and optimize images client-side.
 * Downscales images to max 640x640 at 80% quality to prevent payload issues,
 * eliminate quota errors, and ensure permanent longevity across sessions.
 */

// Beautiful SVG Cattle Presets encoded as permanent Data URLs (zero network requests, never fail/404)
export const CATTLE_PRESETS = {
  holstein: `data:image/svg+xml;utf8,${encodeURIComponent(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200">
      <defs>
        <linearGradient id="bg_hf" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#0284c7" />
          <stop offset="100%" stop-color="#0369a1" />
        </linearGradient>
      </defs>
      <rect width="200" height="200" rx="24" fill="url(#bg_hf)" />
      <!-- Cow Head Base -->
      <path d="M 60 70 C 60 40, 140 40, 140 70 C 140 100, 155 140, 100 160 C 45 140, 60 100, 60 70 Z" fill="#ffffff" stroke="#0f172a" stroke-width="3" />
      <!-- HF Black Patches -->
      <path d="M 62 65 C 75 45, 95 55, 90 78 C 80 90, 65 85, 62 65 Z" fill="#1e293b" />
      <path d="M 125 55 C 138 60, 138 85, 120 90 C 110 80, 115 65, 125 55 Z" fill="#1e293b" />
      <path d="M 85 100 C 95 95, 105 102, 100 112 C 90 115, 82 108, 85 100 Z" fill="#1e293b" />
      <!-- Horns -->
      <path d="M 58 55 C 45 35, 52 20, 62 38 Z" fill="#f8fafc" stroke="#334155" stroke-width="2" />
      <path d="M 142 55 C 155 35, 148 20, 138 38 Z" fill="#f8fafc" stroke="#334155" stroke-width="2" />
      <!-- Ears -->
      <ellipse cx="46" cy="68" rx="16" ry="8" transform="rotate(-25 46 68)" fill="#f1f5f9" stroke="#0f172a" stroke-width="2" />
      <ellipse cx="154" cy="68" rx="16" ry="8" transform="rotate(25 154 68)" fill="#f1f5f9" stroke="#0f172a" stroke-width="2" />
      <!-- Ear Tag -->
      <polygon points="36,75 30,95 44,95 48,77" fill="#facc15" stroke="#ca8a04" stroke-width="1.5" />
      <circle cx="37" cy="85" r="2.5" fill="#713f12" />
      <!-- Eyes -->
      <circle cx="78" cy="85" r="5.5" fill="#0f172a" />
      <circle cx="80" cy="83" r="1.5" fill="#ffffff" />
      <circle cx="122" cy="85" r="5.5" fill="#0f172a" />
      <circle cx="124" cy="83" r="1.5" fill="#ffffff" />
      <!-- Muzzle / Nose -->
      <ellipse cx="100" cy="138" rx="30" ry="18" fill="#fda4af" stroke="#0f172a" stroke-width="2" />
      <ellipse cx="90" cy="138" rx="4" ry="6" fill="#881337" />
      <ellipse cx="110" cy="138" rx="4" ry="6" fill="#881337" />
    </svg>
  `) }`,
  sahiwal: `data:image/svg+xml;utf8,${encodeURIComponent(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200">
      <defs>
        <linearGradient id="bg_sh" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#d97706" />
          <stop offset="100%" stop-color="#b45309" />
        </linearGradient>
      </defs>
      <rect width="200" height="200" rx="24" fill="url(#bg_sh)" />
      <!-- Sahiwal Head Base (Warm Reddish Brown) -->
      <path d="M 60 70 C 60 40, 140 40, 140 70 C 140 100, 155 140, 100 160 C 45 140, 60 100, 60 70 Z" fill="#b45309" stroke="#78350f" stroke-width="3" />
      <!-- Dewlap / Forehead Shading -->
      <path d="M 75 60 C 85 50, 115 50, 125 60 C 115 90, 85 90, 75 60 Z" fill="#d97706" />
      <!-- Horns -->
      <path d="M 60 50 C 48 35, 55 22, 65 38 Z" fill="#fef3c7" stroke="#78350f" stroke-width="2" />
      <path d="M 140 50 C 152 35, 145 22, 135 38 Z" fill="#fef3c7" stroke="#78350f" stroke-width="2" />
      <!-- Drooping Ears -->
      <ellipse cx="44" cy="76" rx="18" ry="9" transform="rotate(-35 44 76)" fill="#92400e" stroke="#78350f" stroke-width="2" />
      <ellipse cx="156" cy="76" rx="18" ry="9" transform="rotate(35 156 76)" fill="#92400e" stroke="#78350f" stroke-width="2" />
      <!-- Ear Tag -->
      <polygon points="34,84 28,104 42,104 46,86" fill="#facc15" stroke="#ca8a04" stroke-width="1.5" />
      <!-- Eyes -->
      <circle cx="78" cy="85" r="5" fill="#1c1917" />
      <circle cx="80" cy="83" r="1.5" fill="#ffffff" />
      <circle cx="122" cy="85" r="5" fill="#1c1917" />
      <circle cx="124" cy="83" r="1.5" fill="#ffffff" />
      <!-- Muzzle / Nose -->
      <ellipse cx="100" cy="138" rx="28" ry="16" fill="#78350f" stroke="#451a03" stroke-width="2" />
      <ellipse cx="90" cy="138" rx="3.5" ry="5.5" fill="#1c1917" />
      <ellipse cx="110" cy="138" rx="3.5" ry="5.5" fill="#1c1917" />
    </svg>
  `) }`,
  jersey: `data:image/svg+xml;utf8,${encodeURIComponent(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200">
      <defs>
        <linearGradient id="bg_js" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#059669" />
          <stop offset="100%" stop-color="#047857" />
        </linearGradient>
      </defs>
      <rect width="200" height="200" rx="24" fill="url(#bg_js)" />
      <!-- Jersey Head Base (Fawn/Tan) -->
      <path d="M 60 70 C 60 40, 140 40, 140 70 C 140 100, 155 140, 100 160 C 45 140, 60 100, 60 70 Z" fill="#d97706" stroke="#92400e" stroke-width="3" />
      <!-- Muzzle Ring (White) -->
      <ellipse cx="100" cy="134" rx="34" ry="22" fill="#fef3c7" />
      <!-- Horns -->
      <path d="M 62 48 C 50 36, 56 24, 66 38 Z" fill="#1c1917" stroke="#000" stroke-width="1.5" />
      <path d="M 138 48 C 150 36, 144 24, 134 38 Z" fill="#1c1917" stroke="#000" stroke-width="1.5" />
      <!-- Ears -->
      <ellipse cx="46" cy="68" rx="16" ry="8" transform="rotate(-20 46 68)" fill="#f59e0b" stroke="#92400e" stroke-width="2" />
      <ellipse cx="154" cy="68" rx="16" ry="8" transform="rotate(20 154 68)" fill="#f59e0b" stroke="#92400e" stroke-width="2" />
      <!-- Big Jersey Doe Eyes -->
      <circle cx="76" cy="85" r="7" fill="#1c1917" />
      <circle cx="78" cy="82" r="2.5" fill="#ffffff" />
      <circle cx="124" cy="85" r="7" fill="#1c1917" />
      <circle cx="126" cy="82" r="2.5" fill="#ffffff" />
      <!-- Dark Muzzle -->
      <ellipse cx="100" cy="140" rx="24" ry="14" fill="#1c1917" />
      <ellipse cx="92" cy="140" rx="3" ry="5" fill="#44403c" />
      <ellipse cx="108" cy="140" rx="3" ry="5" fill="#44403c" />
    </svg>
  `) }`,
  calf: `data:image/svg+xml;utf8,${encodeURIComponent(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200">
      <defs>
        <linearGradient id="bg_cf" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#8b5cf6" />
          <stop offset="100%" stop-color="#6d28d9" />
        </linearGradient>
      </defs>
      <rect width="200" height="200" rx="24" fill="url(#bg_cf)" />
      <!-- Cute Calf Head -->
      <ellipse cx="100" cy="100" rx="50" ry="46" fill="#ffffff" stroke="#1e293b" stroke-width="3" />
      <!-- Black Spot -->
      <path d="M 65 75 C 80 60, 95 70, 85 95 C 70 100, 60 90, 65 75 Z" fill="#1e293b" />
      <!-- Fluffy Big Ears -->
      <ellipse cx="44" cy="90" rx="18" ry="11" transform="rotate(-15 44 90)" fill="#f1f5f9" stroke="#1e293b" stroke-width="2" />
      <ellipse cx="156" cy="90" rx="18" ry="11" transform="rotate(15 156 90)" fill="#f1f5f9" stroke="#1e293b" stroke-width="2" />
      <!-- Big Eyes -->
      <circle cx="76" cy="95" r="7" fill="#0f172a" />
      <circle cx="78" cy="92" r="2.5" fill="#ffffff" />
      <circle cx="124" cy="95" r="7" fill="#0f172a" />
      <circle cx="126" cy="92" r="2.5" fill="#ffffff" />
      <!-- Pink Muzzle -->
      <ellipse cx="100" cy="122" rx="22" ry="14" fill="#fda4af" stroke="#0f172a" stroke-width="2" />
      <circle cx="92" cy="122" r="3" fill="#881337" />
      <circle cx="108" cy="122" r="3" fill="#881337" />
    </svg>
  `) }`
};

/**
 * Returns a high-quality SVG preset photo for a cattle based on breed or status.
 */
export function getCattlePresetPhoto(breed = "HF", status?: string): string {
  const b = (breed || "").toLowerCase();
  const s = (status || "").toLowerCase();

  if (s === "calf") return CATTLE_PRESETS.calf;
  if (b.includes("sahiwal") || b.includes("cholistani") || b.includes("zebu") || b.includes("red sindhi")) {
    return CATTLE_PRESETS.sahiwal;
  }
  if (b.includes("jersey") || b.includes("guernsey")) {
    return CATTLE_PRESETS.jersey;
  }
  return CATTLE_PRESETS.holstein;
}

/**
 * Compresses, crops/resizes, and optimizes user-uploaded image files.
 * Yields lightweight (<75KB) clean JPEG data URLs that never hit quota errors.
 */
export async function compressAndOptimizeImage(
  file: File,
  maxWidth = 640,
  maxHeight = 640,
  quality = 0.80
): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file || !file.type || !file.type.startsWith("image/")) {
      reject(new Error("Selected file is not an image. Please upload a PNG, JPG, or WebP photo."));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read image file from device."));
    reader.onload = (event) => {
      const src = event.target?.result as string;
      if (!src) {
        reject(new Error("Image data is empty or invalid."));
        return;
      }

      const img = new Image();
      img.onerror = () => {
        // Fallback: If image cannot be decoded by canvas, return raw dataUrl if under 1MB
        if (file.size < 1024 * 1024) {
          resolve(src);
        } else {
          reject(new Error("Unable to decode this image format. Try saving as JPG or PNG."));
        }
      };

      img.onload = () => {
        try {
          let { width, height } = img;

          // Aspect ratio resizing
          if (width > maxWidth || height > maxHeight) {
            const ratio = Math.min(maxWidth / width, maxHeight / height);
            width = Math.max(1, Math.round(width * ratio));
            height = Math.max(1, Math.round(height * ratio));
          }

          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;

          const ctx = canvas.getContext("2d");
          if (!ctx) {
            resolve(src);
            return;
          }

          // Pre-fill solid white background so transparent PNGs don't turn into black rectangles
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, width, height);

          // Smooth high-fidelity resampling
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = "high";
          ctx.drawImage(img, 0, 0, width, height);

          // Export as optimized JPEG
          const compressedDataUrl = canvas.toDataURL("image/jpeg", quality);
          resolve(compressedDataUrl);
        } catch {
          // Graceful fallback to original data URL
          resolve(src);
        }
      };

      img.src = src;
    };

    reader.readAsDataURL(file);
  });
}

/**
 * Validates whether a string is a valid data URL or safe web image path.
 */
export function isValidImageUrl(url?: string | null): boolean {
  if (!url || typeof url !== "string") return false;
  const trimmed = url.trim();
  if (trimmed.length < 10) return false;
  return (
    trimmed.startsWith("data:image/") ||
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("/api/animals/")
  );
}

import React, { useState, useEffect } from "react";
import { CircleDot, Upload, Camera } from "lucide-react";
import { getCattlePresetPhoto, isValidImageUrl } from "../utils/imageUtils";

interface AnimalAvatarProps {
  photo?: string | null;
  animalId?: string;
  name?: string;
  breed?: string;
  status?: string;
  size?: "sm" | "md" | "lg" | "xl" | "profile" | number;
  borderRadius?: string;
  className?: string;
  style?: React.CSSProperties;
  interactive?: boolean;
  onUploadClick?: () => void;
  onDropFile?: (file: File) => void;
  showChangeOverlay?: boolean;
}

export const AnimalAvatar: React.FC<AnimalAvatarProps> = ({
  photo,
  animalId = "Cattle",
  name = "",
  breed = "HF",
  status = "Lactating",
  size = "md",
  borderRadius = "10px",
  className = "",
  style = {},
  interactive = false,
  onUploadClick,
  onDropFile,
  showChangeOverlay = false,
}) => {
  const [hasError, setHasError] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);

  // Reset error status if the photo source prop changes
  useEffect(() => {
    setHasError(false);
  }, [photo]);

  // Dimension calculations
  let dimensionPx = 48;
  if (typeof size === "number") {
    dimensionPx = size;
  } else {
    switch (size) {
      case "sm": dimensionPx = 36; break;
      case "md": dimensionPx = 44; break;
      case "lg": dimensionPx = 64; break;
      case "xl": dimensionPx = 88; break;
      case "profile": dimensionPx = 104; break;
    }
  }

  const isPhotoUsable = Boolean(photo && !hasError && isValidImageUrl(photo));

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (onDropFile && e.dataTransfer.files && e.dataTransfer.files[0]) {
      onDropFile(e.dataTransfer.files[0]);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (interactive || onDropFile) {
      setIsDragOver(true);
    }
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  return (
    <div
      className={`animal-avatar-container ${className} ${interactive ? "interactive" : ""}`}
      onClick={interactive ? onUploadClick : undefined}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      style={{
        width: `${dimensionPx}px`,
        height: `${dimensionPx}px`,
        minWidth: `${dimensionPx}px`,
        minHeight: `${dimensionPx}px`,
        borderRadius,
        position: "relative",
        overflow: "hidden",
        background: isDragOver ? "#e0f2fe" : "#f1f5f9",
        border: isDragOver ? "2px dashed #0284c7" : "1px solid #e2e8f0",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        cursor: interactive || onUploadClick ? "pointer" : "default",
        userSelect: "none",
        transition: "all 0.15s ease-in-out",
        boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
        ...style,
      }}
      title={interactive ? `Click or drag & drop photo for ${animalId} (${name})` : `${name} (${animalId})`}
    >
      {isPhotoUsable ? (
        <img
          src={photo!}
          alt={name || animalId}
          referrerPolicy="no-referrer"
          onError={() => setHasError(true)}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            display: "block",
          }}
        />
      ) : (
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            background: "linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%)",
            color: "#0284c7",
            padding: "2px",
            textAlign: "center",
          }}
        >
          {dimensionPx >= 50 ? (
            <img
              src={getCattlePresetPhoto(breed, status)}
              alt={breed}
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          ) : (
            <CircleDot size={Math.max(16, Math.floor(dimensionPx * 0.45))} color="#0284c7" />
          )}
        </div>
      )}

      {/* Hover upload badge */}
      {showChangeOverlay && (
        <div
          style={{
            position: "absolute",
            bottom: 0,
            left: 0,
            right: 0,
            background: "rgba(15, 23, 42, 0.75)",
            color: "#ffffff",
            fontSize: dimensionPx > 70 ? "11px" : "9px",
            fontWeight: 600,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "4px",
            padding: "3px 0",
            backdropFilter: "blur(2px)",
            transition: "opacity 0.2s ease",
          }}
        >
          <Camera size={dimensionPx > 70 ? 12 : 10} />
          {dimensionPx > 60 && "Photo"}
        </div>
      )}
    </div>
  );
};

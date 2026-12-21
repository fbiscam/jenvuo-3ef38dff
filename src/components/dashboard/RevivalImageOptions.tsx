import { Image, X } from "lucide-react";

export type ImageOptions = { ratio: string; format: string };
export const defaultImageOptions: ImageOptions = { ratio: "1:1", format: "PNG" };

/** Shared image controls for the gallery and chat; preferences accompany the prompt. */
export function RevivalImageOptions({ value, onChange, onClose, dark = false }: {
  value: ImageOptions; onChange: (value: ImageOptions) => void; onClose?: () => void; dark?: boolean;
}) {
  return <div className="revival-image-options">
    <button type="button" className="image-tool-chip" aria-label={onClose ? "Turn off Images" : "Images selected"} onClick={onClose}>
      <Image size={16}/>Images{onClose && <X size={14}/>}
    </button>

  </div>;
}
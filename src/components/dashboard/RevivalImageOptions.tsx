import { Image, SlidersHorizontal, X } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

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
    <Popover><PopoverTrigger asChild><button type="button" className="icon-button" aria-label="Image settings"><SlidersHorizontal size={18}/></button></PopoverTrigger>
      <PopoverContent side="top" align="start" className={`revival-image-settings ${dark ? "dark" : ""}`}>
        <h3>Image settings</h3>
        <fieldset><legend>Aspect ratio</legend><div className="image-option-row">
          {[["1:1", "Square"], ["3:4", "Portrait"], ["16:9", "Wide"]].map(([ratio, label]) => <button key={ratio} type="button" aria-pressed={value.ratio === ratio} onClick={() => onChange({ ...value, ratio: ratio! })}>{label} {ratio}</button>)}
        </div></fieldset>
        <fieldset><legend>Preferred format</legend><div className="image-option-row">
          {["PNG", "JPG", "WebP"].map(format => <button key={format} type="button" aria-pressed={value.format === format} onClick={() => onChange({ ...value, format })}>{format}</button>)}
        </div></fieldset>
        <p>Preferences are included in your image request. The image service determines the final output.</p>
      </PopoverContent>
    </Popover>
    <span className="image-options-summary">{value.ratio} · {value.format}</span>
  </div>;
}
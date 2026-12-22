export const DEFAULT_IMAGE_MODEL = "google/gemini-3.1-flash-lite-image";
export const DEFAULT_IMAGE_MODEL_NAME = "Gemini 3.1 Flash Lite Image";

export function imageGenerationRequest(prompt: string) {
  return { prompt, model: DEFAULT_IMAGE_MODEL };
}

export function imagePreferencePrompt(prompt: string, options: { ratio: string; format: string }): string {
  return `${prompt}\nPreferred aspect ratio: ${options.ratio}. Preferred format: ${options.format}.`;
}
export function useImageTool(selected: boolean, fileCount: number, detectedImageRequest: boolean): boolean {
  return fileCount === 0 && (selected || detectedImageRequest);
}

export function imagePreferencePrompt(prompt: string, options: { ratio: string; format: string }): string {
  return `${prompt}\nPreferred aspect ratio: ${options.ratio}. Preferred format: ${options.format}.`;
}
export function useImageTool(selected: boolean, fileCount: number, detectedImageRequest: boolean): boolean {
  return fileCount === 0 && (selected || detectedImageRequest);
}

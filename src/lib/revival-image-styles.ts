import wrappedAsset from '@/assets/revival/nova-wrapped-up.asset.json';
import evergreenAsset from '@/assets/revival/nova-evergreen-fable.asset.json';
import pineAsset from '@/assets/revival/nova-pine-overprint.asset.json';
import inversionAsset from '@/assets/revival/nova-inversion-grid.asset.json';
import bloomAsset from '@/assets/revival/nova-bloom.asset.json';
import assemblageAsset from '@/assets/revival/nova-assemblage.asset.json';
import clayAsset from '@/assets/revival/nova-style-clay.asset.json';
import animeAsset from '@/assets/revival/nova-style-anime.asset.json';
import filmAsset from '@/assets/revival/nova-style-film.asset.json';
import oilAsset from '@/assets/revival/nova-style-oil.asset.json';
import pixelAsset from '@/assets/revival/nova-style-pixel.asset.json';
import posterAsset from '@/assets/revival/nova-style-poster.asset.json';
import stickerAsset from '@/assets/revival/nova-style-sticker.asset.json';
import papercutAsset from '@/assets/revival/nova-style-papercut.asset.json';
import neonAsset from '@/assets/revival/nova-style-neon.asset.json';
import roomAsset from '@/assets/revival/nova-style-room.asset.json';
import blueprintAsset from '@/assets/revival/nova-style-blueprint.asset.json';
import isometricAsset from '@/assets/revival/nova-style-isometric.asset.json';
import productAsset from '@/assets/revival/nova-style-product.asset.json';
import sketchAsset from '@/assets/revival/nova-style-sketch.asset.json';

/** tone: the two backdrop hues and how colorful the backdrop is. */
export type ImageStyle = { name: string; handle: string; tag: string; url: string | null; tone?: [number, number, number] };
export const startStyle: ImageStyle = { name: 'Natural', handle: 'start', tag: '', url: null };
export const imageCategoryNames = ['Featured', 'Restyle', 'Design', 'Visualize'] as const;
export type ImageCategory = typeof imageCategoryNames[number];
export const imageCategories: Record<ImageCategory, ImageStyle[]> = {
  Featured: [
    { name: 'Wrapped up', handle: 'wrappedup', tag: 'Holiday', url: wrappedAsset.url, tone: [25, 150, 0.09] },
    { name: 'Evergreen fable', handle: 'evergreenfable', tag: 'Holiday', url: evergreenAsset.url, tone: [215, 180, 0.04] },
    { name: 'Pine overprint', handle: 'pineoverprint', tag: 'Holiday', url: pineAsset.url, tone: [150, 120, 0.07] },
    { name: 'Inversion grid', handle: 'inversiongrid', tag: 'Nova studio', url: inversionAsset.url, tone: [150, 100, 0.01] },
    { name: 'Bloom', handle: 'bloom', tag: 'Nova studio', url: bloomAsset.url, tone: [300, 50, 0.09] },
  ],
  Restyle: [
    { name: 'Clay figure', handle: 'clayfigure', tag: 'Restyle', url: clayAsset.url, tone: [195, 85, 0.07] },
    { name: 'Anime glow', handle: 'animeglow', tag: 'Restyle', url: animeAsset.url, tone: [300, 250, 0.09] },
    { name: 'Retro film', handle: 'retrofilm', tag: 'Restyle', url: filmAsset.url, tone: [55, 80, 0.07] },
    { name: 'Oil portrait', handle: 'oilportrait', tag: 'Restyle', url: oilAsset.url, tone: [60, 140, 0.04] },
    { name: 'Pixel hero', handle: 'pixelhero', tag: 'Restyle', url: pixelAsset.url, tone: [310, 40, 0.09] },
  ],
  Design: [
    { name: 'Assemblage', handle: 'assemblage', tag: 'Design', url: assemblageAsset.url, tone: [60, 30, 0.07] },
    { name: 'Poster shapes', handle: 'postershapes', tag: 'Design', url: posterAsset.url, tone: [30, 260, 0.09] },
    { name: 'Sticker sheet', handle: 'stickersheet', tag: 'Design', url: stickerAsset.url, tone: [300, 90, 0.05] },
    { name: 'Paper cut', handle: 'papercut', tag: 'Design', url: papercutAsset.url, tone: [190, 35, 0.07] },
    { name: 'Neon lines', handle: 'neonlines', tag: 'Design', url: neonAsset.url, tone: [340, 260, 0.1] },
  ],
  Visualize: [
    { name: 'Dream room', handle: 'dreamroom', tag: 'Visualize', url: roomAsset.url, tone: [45, 70, 0.07] },
    { name: 'Blueprint', handle: 'blueprint', tag: 'Visualize', url: blueprintAsset.url, tone: [245, 230, 0.09] },
    { name: 'Isometric world', handle: 'isometricworld', tag: 'Visualize', url: isometricAsset.url, tone: [220, 170, 0.07] },
    { name: 'Product studio', handle: 'productstudio', tag: 'Visualize', url: productAsset.url, tone: [120, 85, 0.03] },
    { name: 'Concept sketch', handle: 'conceptsketch', tag: 'Visualize', url: sketchAsset.url, tone: [60, 50, 0.03] },
  ],
};
/** The cards of one category: the blank start card, then its styles. */
export function categoryStyles(category: string): ImageStyle[] {
  return [startStyle, ...(imageCategories[category as ImageCategory] ?? imageCategories.Featured)];
}
/** Backdrop colors for a style; the start card keeps the page default. */
export function styleTone(style: ImageStyle): Record<string, string> {
  if (!style.tone) return {};
  const [a, b, c] = style.tone;
  return { '--tone-a': `oklch(.36 ${c} ${a})`, '--tone-b': `oklch(.3 ${c * 0.75} ${b})`, '--tone-base': `oklch(.13 ${c * 0.3} ${a})` };
}

/** The composer text for a picked style: the style line changes, whatever the user typed after it stays. */
export function stylePrompt(current: string, category: string, style: ImageStyle) {
  const typed = current.replace(/^(?:Restyle my photo|Create an image) in @\w+ style: /, '');
  return style.url ? `${category === 'Restyle' ? 'Restyle my photo' : 'Create an image'} in @${style.handle} style: ${typed}` : typed;
}

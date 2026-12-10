export interface ImageAsset {
  src: string;
  width: number;
  height: number;
  blurDataURL: string;
  animated: boolean;
  previewSrc?: string;
}

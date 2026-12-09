export type DiplomaTextAlign = "left" | "center" | "right";

export type DiplomaCustomFont = {
  id: string;
  family: string;
  fileName: string;
  format: "ttf" | "otf";
  bytes: ArrayBuffer;
};

export type DiplomaNamePlacement = {
  centerXPercent: number;
  centerYPercent: number;
  maxWidthPercent: number;
  fontSizePercent: number;
  colorHex: string;
  forceUppercase: boolean;
  fontFamily: string;
  fontWeight: "normal" | "bold";
  fontStyle: "normal" | "italic";
  textAlign: DiplomaTextAlign;
  underline: boolean;
};

export type DiplomaCodePlacement = {
  qr: {
    enabled: boolean;
    centerXPercent: number;
    centerYPercent: number;
    sizePercent: number;
  };
  barcode: {
    enabled: boolean;
    centerXPercent: number;
    centerYPercent: number;
    widthPercent: number;
    heightPercent: number;
  };
};

export type UploadedDiplomaLayout = {
  id: string;
  name: string;
  fileName: string;
  previewUrl: string;
  pageWidth: number;
  pageHeight: number;
  namePlacement: DiplomaNamePlacement;
  codePlacement: DiplomaCodePlacement;
};

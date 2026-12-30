declare module 'opentype.js' {
  interface OpenTypePath {
    toPathData(decimalPlaces?: number): string;
  }

  interface OpenTypeFont {
    getPath(text: string, x: number, y: number, fontSize: number): OpenTypePath;
  }

  const opentype: {
    parse(buffer: ArrayBuffer): OpenTypeFont;
  };

  export default opentype;
}

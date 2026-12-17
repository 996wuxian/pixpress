declare module 'upng-js' {
  const UPNG: {
    encode(
      imgs: ArrayBuffer[],
      w: number,
      h: number,
      cnum: number,
      dels?: number[]
    ): ArrayBuffer
    decode(buff: ArrayBuffer): {
      width: number
      height: number
      depth: number
      ctype: number
      frames: unknown[]
      tabs: Record<string, unknown>
      data: Uint8Array
    }
    toRGBA8(out: unknown): ArrayBuffer[]
  }
  export default UPNG
}

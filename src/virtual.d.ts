/** Written by scripts/light-pictures.ts: each picture's lighter copies, narrowest first. */
declare module "virtual:light-pictures" {
  const copies: Record<string, [address: string, width: number][]>;
  export default copies;
}

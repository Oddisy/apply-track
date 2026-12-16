declare module "papaparse" {
  export type ParseResult<T> = { data: T[]; errors: { message: string }[] };
  export function parse<T>(input: string, config: {
    header: true;
    skipEmptyLines: "greedy";
    transformHeader: (header: string) => string;
  }): ParseResult<T>;
  const Papa: { parse: typeof parse };
  export default Papa;
}

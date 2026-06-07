/**
 * YAML token importer for Sass (sass/node-sass custom importer API).
 *
 * Resolves `@import "*.yml"` / `@import "*.yaml"` statements by:
 *  1. Locating the file on the Sass `includePaths`.
 *  2. Parsing it via the `{props, meta}` YAML schema.
 *  3. Emitting SCSS variable declarations:
 *       $yml-<filename>:       <Sass map of props>
 *       $yml-<filename>--meta: <Sass map of meta>  (if meta is present)
 *
 * Also exports `createTokenMap` for build-time token extraction.
 */

import * as path from "node:path";
import * as fs from "node:fs";
import type { Dirent } from "node:fs";
import * as os from "node:os";
import yaml from "js-yaml";
import { convertJsToSass } from "./convert-js-to-sass.js";

/** Local helpers — no lodash dependency */
function isNil(v: unknown): v is null | undefined {
  return v == null;
}

/** Sass importer types (compatible with both sass and node-sass callback APIs) */
type SassImporterContentResult = { contents: string };
type SassImporterFileResult = { file: string };
type SassImporterResult =
  | null |
  SassImporterContentResult |
  SassImporterFileResult;

type SemiColonSeparatedString = string;
type SyncSassImporter = (
  this: SassContext,
  url: string,
  prev: string,
) => SassImporterResult;
type AsyncSassImporter = (
  this: SassContext,
  url: string,
  prev: string,
  done: (result: SassImporterResult) => void,
) => void;

export type SassImporter = SyncSassImporter | AsyncSassImporter;

type SassContext = {
  options: {
    includePaths: SemiColonSeparatedString;
  };
};

/** Internal file context */
type FileContext<T = Record<string, unknown>> = {
  name: string;
  ext: string;
  path: string;
  contents: T;
};

/** Token file schema types */
type TokenPropValue = string | number;
interface TokenPropMap extends Record<string, TokenProp> {}
interface TokenPropList extends Array<TokenProp> {}
type TokenProp = TokenPropValue | TokenPropMap | TokenPropList;
type TokenProps = TokenPropMap;

type TokenMeta = {
  keys?: Record<string, string[]>;
};

export type TokenFileContent = {
  props: TokenProps;
  meta?: TokenMeta;
};

/** File resolution + reading */
function resolveFileUrl(
  includePaths: string[],
  url: string,
  prev: string,
): string {
  const parentDirectory = includePaths.find((includePath) => {
    const proposedPath = path.resolve(includePath, url);
    return fs.existsSync(proposedPath);
  });
  if (!parentDirectory)
    throw new Error(
      `Could not resolve token file '${url}' imported from '${prev}'`,
    );
  return path.resolve(parentDirectory, url);
}

function readTokenFile<T extends TokenFileContent>(
  requestPath: string,
): FileContext<T> {
  const contents = yaml.load(fs.readFileSync(requestPath, "utf-8")) as T;
  const basename = path.basename(requestPath);
  const dotIndex = basename.indexOf(".");
  const name = dotIndex !== -1 ? basename.slice(0, dotIndex) : basename;
  const ext = dotIndex !== -1 ? basename.slice(dotIndex + 1) : "";

  if (!name)
    throw new Error(
      `Could not read token file. Requested file ${requestPath} could not be found!`,
    );
  if (!ext)
    throw new Error(
      `Could not read token file. Requested file ${requestPath} requires an extension!`,
    );

  return { name, ext, path: requestPath, contents };
}

/** Token file processing */
function getPotentiallyNullConfigKeys<O extends TokenPropMap>(
  name: string,
  props: O,
  ...keys: (keyof O)[]
): string[] {
  let level: TokenPropMap = props;
  for (const key of keys) {
    const next = level[key as string];
    if (next !== undefined && next !== null) {
      level = next as unknown as TokenPropMap;
    } else {
      console.warn(
        `Token structure does not match what is expected for '${name}'. Couldn't find '${String(key)}'. Path was '${keys.map(String).join(".")}'`,
      );
      return [];
    }
  }
  return Object.keys(level).map((k) => `${k}`);
}

type MetaKeyHandlers = {
  keys: (
    keys: Record<string, string[]>,
    file: FileContext<TokenFileContent>,
  ) => Record<string, string[]>;
};

const metaKeyHandlers: MetaKeyHandlers = {
  keys: (
    keys: Record<string, string[]>,
    file: FileContext<TokenFileContent>,
  ) => {
    const { props } = file.contents;
    if (!props)
      throw new Error(
        `Could not process meta 'keys' in token file '${file.name}'. Meta 'keys' key can not be used without 'props' key.`,
      );
    const processedKeys: Record<string, string[]> = {};
    return Object.entries(keys).reduce(
      (acc, [key, value]) => {
        acc[key] = getPotentiallyNullConfigKeys(file.name, props, ...value);
        return acc;
      },
      processedKeys,
    );
  },
} as const;

type TokenKeyHandlers = {
  props: (
    props: TokenProps,
    file: FileContext<TokenFileContent>,
  ) => TokenProps;
  meta: (meta: TokenMeta, file: FileContext<TokenFileContent>) => TokenMeta;
};

type MetaKey = keyof TokenMeta;
const allowedMetaKeys: MetaKey[] = ["keys"];
function isMetaKey(value: string): value is MetaKey {
  return (allowedMetaKeys as string[]).includes(value);
}

type TopLevelKey = keyof TokenFileContent;
const allowedTopLevelKeys: TopLevelKey[] = ["props", "meta"];
function isTopLevelKey(value: string): value is TopLevelKey {
  return (allowedTopLevelKeys as string[]).includes(value);
}

const tokenKeyHandlers: TokenKeyHandlers = {
  props: (props: TokenProps) => props,
  meta: (meta: TokenMeta, file: FileContext<TokenFileContent>): TokenMeta => {
    const processedMeta: TokenMeta = {};
    return Object.entries(meta).reduce(
      (acc, [key, value]) => {
        if (!isMetaKey(key))
          throw new Error(
            `Unknown top level key '${key}' in token file '${file.path}'. Keys must be declared.`,
          );

        switch (key) {
          case "keys": {
            const metaValue = value as Record<string, string[]>;
            acc[key] = metaKeyHandlers[key](metaValue, file);
            break;
          }
          default: {
            throw new Error(
              `Top level key '${key}' in token file '${file.path}' has no handler. Declared keys must have matching key handlers.`,
            );
          }
        }
        return acc;
      },
      processedMeta,
    ) as TokenMeta;
  },
} as const;

function processTokenFile(
  file: FileContext<TokenFileContent>,
): TokenFileContent {
  const processedFileContent: TokenFileContent = { props: {} };
  return Object.entries(file.contents).reduce(
    (acc, [key, value]) => {
      if (!isTopLevelKey(key))
        throw new Error(
          `Unknown top level key '${key}' in token file '${file.path}'. Keys must be declared.`,
        );
      switch (key) {
        case "props": {
          acc["props"] = tokenKeyHandlers["props"](
            value as TokenProps,
            file,
          );
          break;
        }
        case "meta": {
          acc["meta"] = tokenKeyHandlers["meta"](
            value as TokenMeta,
            file,
          );
          break;
        }
        default: {
          throw new Error(
            `Top level key '${key}' in token file '${file.path}' has no handler. Declared keys must have matching key handlers.`,
          );
        }
      }
      return acc;
    },
    processedFileContent,
  );
}

/** SCSS emission */
type CreateSassMapEntriesOptions = { prefix: string };
const defaultCSMEOptions: CreateSassMapEntriesOptions = { prefix: "yml-" };

function createSassMapEntries(
  contents: TokenFileContent,
  file: FileContext,
  partial: Partial<CreateSassMapEntriesOptions>,
): [string, string][] {
  const options: CreateSassMapEntriesOptions = {
    ...defaultCSMEOptions,
    ...partial,
  };

  return Object.entries(contents).reduce(
    (mapEntries: [string, string][], [key, value]) => {
      if (isNil(value)) return mapEntries;
      const suffix = key !== "props" ? `--${key}` : "";
      const varName = `$${options.prefix}${file.name}${suffix}`;
      const sassContent = convertJsToSass(value as {});
      mapEntries.push([varName, sassContent]);
      return mapEntries;
    },
    [],
  );
}

function convertEntriesToSass(entries: [string, string][]): string {
  return entries.map(([key, value]) => `${key}: ${value};`).join(os.EOL);
}

function convertProcessedTokensToSass(
  contents: TokenFileContent,
  file: FileContext<TokenFileContent>,
  prefix: string,
): string {
  const mapEntries = createSassMapEntries(contents, file, { prefix });
  return convertEntriesToSass(mapEntries);
}

/** Options for {@link createTokenImporter}. */
export type CreateTokenImporterOptions = {
  /**
   * Prefix for the emitted SCSS variable names
   * (`$<prefix><file-stem>` / `$<prefix><file-stem>--meta`).
   * Defaults to `"yml-"`.
   */
  prefix?: string;
};

/**
 * Creates a synchronous Sass custom importer that resolves `*.yml` / `*.yaml`
 * imports by converting their `{props, meta}` structure to SCSS variable
 * declarations.
 *
 * Usage (webpack sass-loader / node-sass options):
 * ```ts
 * import { createTokenImporter } from '@build-toolkit/sass-tokens';
 * // sass-loader options:
 * { importer: createTokenImporter() }
 * ```
 */
export function createTokenImporter(
  importerOptions: CreateTokenImporterOptions = {},
): SyncSassImporter {
  const { prefix = "yml-" } = importerOptions;
  const ymlPattern = /\.ya?ml$/i;

  const sassTokenImporter: SyncSassImporter = function (url, prev) {
    if (!ymlPattern.test(url)) {
      return null;
    }

    const { includePaths } = this.options;
    // node-sass joins includePaths with the platform path delimiter
    // (";" on Windows, ":" on POSIX).
    const requestPath = resolveFileUrl(
      includePaths.split(path.delimiter),
      url,
      prev,
    );
    const file = readTokenFile(requestPath);
    const processedContent = processTokenFile(file);
    const sassContent = convertProcessedTokensToSass(
      processedContent,
      file,
      prefix,
    );

    return { contents: sassContent };
  };

  return sassTokenImporter;
}

/**
 * Reads all token YAML files in a directory and returns a map keyed by file
 * stem, with each value being the processed `{props, meta}` content.
 *
 * Useful for build tools that need the full token tree at compile time.
 */
export function createTokenMap(
  tokensPath: string,
): Record<string, TokenFileContent> {
  const fileEntries = fs.readdirSync(tokensPath, {
    encoding: "utf-8",
    withFileTypes: true,
  });
  return fileEntries.reduce(
    (tokenMap: Record<string, TokenFileContent>, fileEntry: Dirent) => {
      if (fileEntry.isDirectory()) return tokenMap;
      const requestPath = path.resolve(tokensPath, fileEntry.name);
      const file = readTokenFile(requestPath);
      const processedContent = processTokenFile(file);
      tokenMap[file.name] = processedContent;
      return tokenMap;
    },
    {},
  );
}

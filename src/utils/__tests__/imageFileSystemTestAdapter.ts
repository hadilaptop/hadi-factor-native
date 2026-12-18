const files = new Map<string, string>();

export const documentDirectory = "file:///hadman-test-documents/";
export const EncodingType = { Base64: "base64" } as const;

export const fileSystemMock = {
  documentDirectory,
  EncodingType,
  async getInfoAsync(uri: string): Promise<{ exists: boolean; isDirectory: boolean }> {
    return { exists: files.has(uri), isDirectory: false };
  },
  async writeAsStringAsync(
    uri: string,
    contents: string,
    options?: { encoding?: string },
  ): Promise<void> {
    files.set(uri, options?.encoding === EncodingType.Base64
      ? decodeBase64(contents)
      : contents);
  },
  async copyAsync(options: { from: string; to: string }): Promise<void> {
    const contents = files.get(options.from);
    if (contents === undefined) throw new Error("Source file does not exist");
    files.set(options.to, contents);
  },
};

function decodeBase64(value: string): string {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  const clean = value.replace(/=+$/, "");
  let bits = 0;
  let bitCount = 0;
  let output = "";
  for (const character of clean) {
    const digit = alphabet.indexOf(character);
    if (digit < 0) throw new Error("Invalid Base64 test fixture");
    bits = (bits << 6) | digit;
    bitCount += 6;
    if (bitCount >= 8) {
      bitCount -= 8;
      output += String.fromCharCode((bits >> bitCount) & 0xff);
    }
  }
  return output;
}

export function resetImageFiles(): void {
  files.clear();
}

export function seedImageFile(uri: string, contents: string): void {
  files.set(uri, contents);
}

export function readImageFile(uri: string): string | undefined {
  return files.get(uri);
}

export function hasImageFile(uri: string): boolean {
  return files.has(uri);
}

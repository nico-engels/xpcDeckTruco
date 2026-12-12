import { Request } from 'express';

export function chunkSubstr(str: string, size: number) {
  const numChunks = Math.ceil(str.length / size);
  const chunks = new Array<string>(numChunks);

  for (let i = 0, o = 0; i < numChunks; ++i, o += size) {
    chunks[i] = str.substring(o, o + size);
  }

  return chunks;
}

// eslint-disable-next-line
export function reqToInputSchema(req: Request): any {
  return {
    token: {
      username: req.headers['username'],
      gameId: req.headers['game-id'],
    },
    ...req.body,
    ...req.params,
  };
}

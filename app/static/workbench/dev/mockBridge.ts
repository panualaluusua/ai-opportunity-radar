// Local preview only (vite --mode mock): stands in for @forge/bridge. Replaced in slice 4.
export async function invoke(name: string): Promise<unknown> {
  return { mock: name };
}
export const router = { open: async (url: string) => void window.open(url, '_blank') };
export const view = { theme: { enable: async () => undefined } };

// How a hymn and a library item are sent to the screens.
export const hymnJson = (h: { id: number; title: string; category: string; occasion: string | null; lyrics: string; audioUrl: string | null; source: string | null; status: string }, withWords = true) => ({
  id: h.id, title: h.title, category: h.category, occasion: h.occasion, audio_url: h.audioUrl, source: h.source, status: h.status, ...(withWords ? { lyrics: h.lyrics } : {}),
});

export const libraryJson = (i: { id: number; title: string; author: string | null; category: string | null; kind: string; description: string | null; url: string | null; copies: number | null; isActive: boolean }) => ({
  id: i.id, title: i.title, author: i.author, category: i.category, kind: i.kind, description: i.description, url: i.url, copies: i.copies, is_active: i.isActive,
});

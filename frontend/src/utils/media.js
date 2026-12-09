export const MAX_IMAGES = 10
export const MAX_IMAGE_MB = 5
export const MAX_VIDEO_MB = 50

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/quicktime']

// Uploaded files are served by the backend as /uploads/...
// In production, set VITE_MEDIA_BASE to the backend origin (e.g. https://api.example.com).
export const mediaUrl = (p) => {
  if (!p) return null
  if (/^https?:\/\//.test(p)) return p
  return `${import.meta.env.VITE_MEDIA_BASE || ''}${p}`
}

export function checkImages(files, existing = 0) {
  const list = Array.from(files)
  if (existing + list.length > MAX_IMAGES) {
    return { error: `You can have at most ${MAX_IMAGES} photos`, files: [] }
  }
  for (const f of list) {
    if (!IMAGE_TYPES.includes(f.type)) return { error: `${f.name}: use JPG, PNG or WebP`, files: [] }
    if (f.size > MAX_IMAGE_MB * 1024 * 1024) {
      return { error: `${f.name} is larger than ${MAX_IMAGE_MB} MB`, files: [] }
    }
  }
  return { error: null, files: list }
}

export function checkVideo(file) {
  if (!VIDEO_TYPES.includes(file.type)) return { error: 'Use an MP4, MOV or WebM video', file: null }
  if (file.size > MAX_VIDEO_MB * 1024 * 1024) {
    return { error: `The video is larger than ${MAX_VIDEO_MB} MB`, file: null }
  }
  return { error: null, file }
}
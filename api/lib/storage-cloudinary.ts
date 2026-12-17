import { createHash } from 'node:crypto'

const cloudName = () => process.env.CLOUDINARY_CLOUD_NAME || ''
const apiKey = () => process.env.CLOUDINARY_API_KEY || ''
const apiSecret = () => process.env.CLOUDINARY_API_SECRET || ''

export function cloudinaryConfigured() {
  return Boolean(cloudName() && apiKey() && apiSecret())
}

function sign(params: Record<string, string>) {
  const payload = Object.keys(params).sort().map((key) => `${key}=${params[key]}`).join('&')
  return createHash('sha1').update(payload + apiSecret()).digest('hex')
}

function publicIdFromUrl(url: string) {
  const match = url.match(/\/upload\/(?:v\d+\/)?(.+)\.[a-z0-9]+$/i)
  return match?.[1] || null
}

export const cloudinaryStorage = {
  async uploadFile(input: { fileContent: Uint8Array; fileName: string; contentType?: string }) {
    const timestamp = String(Math.floor(Date.now() / 1000))
    const publicId = input.fileName.replace(/\.[a-z0-9]+$/i, '').replace(/[^a-zA-Z0-9_\-/]+/g, '-')
    const params: Record<string, string> = { public_id: publicId, timestamp, api_key: apiKey() }
    const signature = sign({ public_id: publicId, timestamp })
    const base64 = Buffer.from(input.fileContent).toString('base64')
    const dataUri = `data:${input.contentType || 'application/octet-stream'};base64,${base64}`
    const body = new URLSearchParams({ ...params, signature, file: dataUri })
    const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName()}/image/upload`, {
      method: 'POST',
      body,
      signal: AbortSignal.timeout(60000),
    })
    if (!response.ok) throw new Error(`Cloudinary upload failed: ${response.status} ${await response.text()}`)
    const result = await response.json() as { secure_url: string; bytes: number; public_id: string }
    return { key: result.secure_url, fileName: input.fileName, size: result.bytes || input.fileContent.length }
  },

  async getPresignedUrl(input: { key: string }) {
    return { url: input.key }
  },

  async getPresignedUrls(input: { keys: string[] }) {
    return { urls: input.keys.map((key) => ({ key, url: key })) }
  },

  async deleteFile(input: { fileKey: string }) {
    const publicId = publicIdFromUrl(input.fileKey)
    if (!publicId) return false
    const timestamp = String(Math.floor(Date.now() / 1000))
    const signature = sign({ public_id: publicId, timestamp })
    const body = new URLSearchParams({ public_id: publicId, timestamp, api_key: apiKey(), signature })
    const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName()}/image/destroy`, {
      method: 'POST',
      body,
      signal: AbortSignal.timeout(30000),
    })
    return response.ok
  },
}

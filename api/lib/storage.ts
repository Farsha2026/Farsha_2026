import { storage as kimiStorage } from './storage-kimi'
import { cloudinaryStorage, cloudinaryConfigured } from './storage-cloudinary'

const isUrl = (value: string) => value.startsWith('http://') || value.startsWith('https://')
const isCloudinaryUrl = (value: string) => value.includes('res.cloudinary.com')

export const storage = {
  uploadFile(input: { fileContent: Uint8Array; fileName: string; contentType?: string }) {
    return cloudinaryConfigured() ? cloudinaryStorage.uploadFile(input) : kimiStorage.uploadFile(input)
  },
  async getPresignedUrl(input: { key: string }) {
    if (isUrl(input.key)) return { url: input.key }
    return kimiStorage.getPresignedUrl(input)
  },
  async getPresignedUrls(input: { keys: string[] }) {
    const plain = input.keys.filter(isUrl).map((key) => ({ key, url: key }))
    const kimiKeys = input.keys.filter((key) => !isUrl(key))
    if (!kimiKeys.length) return { urls: plain }
    const batch = await kimiStorage.getPresignedUrls({ keys: kimiKeys })
    return { urls: [...plain, ...batch.urls] }
  },
  deleteFile(input: { fileKey: string }) {
    if (isCloudinaryUrl(input.fileKey)) return cloudinaryStorage.deleteFile(input)
    return kimiStorage.deleteFile(input)
  },
}

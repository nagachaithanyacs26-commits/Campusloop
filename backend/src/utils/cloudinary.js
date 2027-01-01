import { createHash } from 'node:crypto'

function cloudinaryConfig() {
  const { CLOUDINARY_CLOUD_NAME: cloudName, CLOUDINARY_API_KEY: apiKey, CLOUDINARY_API_SECRET: apiSecret } = process.env
  if (!cloudName || !apiKey || !apiSecret) {
    const error = new Error('Cloudinary is not configured. Add its credentials to backend/.env.')
    error.status = 503
    throw error
  }
  return { cloudName, apiKey, apiSecret, folder: process.env.CLOUDINARY_FOLDER || 'campusloop' }
}

function signParams(params, apiSecret) {
  const payload = Object.entries(params)
    .filter(([, value]) => value !== undefined && value !== null && value !== '')
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([key, value]) => `${key}=${value}`)
    .join('&')
  return createHash('sha1').update(`${payload}${apiSecret}`).digest('hex')
}

async function cloudinaryRequest(url, body) {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(body),
    signal: AbortSignal.timeout(45000),
  })
  const result = await response.json().catch(() => ({}))
  if (!response.ok) {
    const error = new Error(result.error?.message || 'Cloudinary could not process this attachment.')
    error.status = 502
    throw error
  }
  return result
}

export async function uploadCampusAttachment({ dataUrl, name, mimeType }) {
  const { cloudName, apiKey, apiSecret, folder } = cloudinaryConfig()
  const timestamp = Math.floor(Date.now() / 1000)
  const documentExtensions = {
    'application/pdf': 'pdf',
    'application/msword': 'doc',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
    'application/vnd.ms-powerpoint': 'ppt',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'pptx',
    'application/zip': 'zip',
    'application/x-zip-compressed': 'zip',
  }
  // Store documents as raw assets. Cloudinary can block PDF/ZIP image delivery
  // depending on account security settings, while raw assets remain downloadable.
  const extension = documentExtensions[mimeType]
  const resourceType = extension ? 'raw' : 'auto'
  const publicId = extension
    ? `document-${timestamp}-${Math.random().toString(36).slice(2, 10)}.${extension}`
    : undefined
  const signedParams = { folder, timestamp, ...(publicId ? { public_id: publicId } : {}) }
  const result = await cloudinaryRequest(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/${resourceType}/upload`,
    {
      ...signedParams,
      api_key: apiKey,
      signature: signParams(signedParams, apiSecret),
      file: dataUrl,
    },
  )
  return {
    name,
    mimeType,
    url: result.secure_url,
    publicId: result.public_id,
    resourceType: result.resource_type,
    format: result.format,
    bytes: result.bytes,
  }
}

export async function deleteCampusAttachment(attachment) {
  if (!attachment?.publicId || !attachment.resourceType) return
  const { cloudName, apiKey, apiSecret } = cloudinaryConfig()
  const timestamp = Math.floor(Date.now() / 1000)
  const signedParams = { public_id: attachment.publicId, timestamp }
  return cloudinaryRequest(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/${encodeURIComponent(attachment.resourceType)}/destroy`,
    {
      ...signedParams,
      api_key: apiKey,
      signature: signParams(signedParams, apiSecret),
    },
  )
}

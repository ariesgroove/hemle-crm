import { db } from '../../lib/db'
import type { Attachment, AttachmentKind } from './types'

export const MAX_FILE_SIZE = 10 * 1024 * 1024
export const MAX_QUOTA = 50 * 1024 * 1024

export function detectKind(file: File): AttachmentKind | null {
  if (file.type.startsWith('image/')) return 'image'
  if (file.type === 'application/pdf') return 'pdf'
  if (file.type.startsWith('audio/')) return 'audio'
  if (file.type.startsWith('video/')) return 'video'
  return null
}

export async function getAttachments(
  ownerType: Attachment['ownerType'],
  ownerId: number,
): Promise<Attachment[]> {
  return db.attachments
    .where('ownerType')
    .equals(ownerType)
    .filter((attachment) => attachment.ownerId === ownerId)
    .sortBy('createdAt')
}

export async function getAttachmentQuota(ownerType: Attachment['ownerType'], ownerId: number) {
  const attachments = await getAttachments(ownerType, ownerId)
  return attachments.reduce((sum, attachment) => sum + attachment.size, 0)
}

export async function addAttachment(
  ownerType: Attachment['ownerType'],
  ownerId: number,
  file: File,
): Promise<Attachment> {
  if (file.size <= 0) throw new Error('Le fichier est vide.')
  if (file.size > MAX_FILE_SIZE) throw new Error('La taille maximale est 10 Mo.')
  const kind = detectKind(file)
  if (!kind) throw new Error('Format accepté : image, PDF, audio ou vidéo.')
  const quota = await getAttachmentQuota(ownerType, ownerId)
  if (quota + file.size > MAX_QUOTA) throw new Error('Quota de 50 Mo dépassé.')

  const attachment: Attachment = {
    id: `${ownerType}-${ownerId}-${Date.now()}-${crypto.randomUUID()}`,
    ownerType,
    ownerId,
    name: file.name,
    type: file.type,
    kind,
    size: file.size,
    blob: file,
    createdAt: new Date().toISOString(),
  }
  await db.attachments.add(attachment)
  return attachment
}

export function replaceAttachment(
  ownerType: Attachment['ownerType'],
  ownerId: number,
  oldId: string,
  file: File,
): Promise<Attachment> {
  return db.transaction('rw', db.attachments, async () => {
    const old = await db.attachments.get(oldId)
    if (!old) throw new Error('Le fichier à remplacer est introuvable.')
    if (file.size <= 0) throw new Error('Le fichier est vide.')
    if (file.size > MAX_FILE_SIZE) throw new Error('La taille maximale est 10 Mo.')
    const kind = detectKind(file)
    if (!kind) throw new Error('Format accepté : image, PDF, audio ou vidéo.')
    const all = await getAttachments(ownerType, ownerId)
    const quota = all.reduce((sum, attachment) => sum + attachment.size, 0) - old.size
    if (quota + file.size > MAX_QUOTA) throw new Error('Quota de 50 Mo dépassé.')
    const replacement: Attachment = {
      id: old.id,
      ownerType,
      ownerId,
      name: file.name,
      type: file.type,
      kind,
      size: file.size,
      blob: file,
      createdAt: new Date().toISOString(),
    }
    await db.attachments.delete(oldId)
    await db.attachments.add(replacement)
    return replacement
  })
}

export function deleteAttachment(id: string): Promise<void> {
  return db.attachments.delete(id)
}

export function downloadAttachment(attachment: Attachment): void {
  const url = URL.createObjectURL(attachment.blob)
  const link = document.createElement('a')
  link.href = url
  link.download = attachment.name
  link.click()
  URL.revokeObjectURL(url)
}

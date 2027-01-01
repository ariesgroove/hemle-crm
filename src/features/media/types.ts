export type AttachmentKind = 'image' | 'pdf' | 'audio' | 'video'

export type Attachment = {
  id: string
  ownerType: 'client' | 'opportunity' | 'quote'
  ownerId: number
  name: string
  type: string
  kind: AttachmentKind
  size: number
  blob: Blob
  createdAt: string
}

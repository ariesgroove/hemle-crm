import { useEffect, useRef, useState } from 'react'
import {
  addAttachment,
  deleteAttachment,
  downloadAttachment,
  getAttachmentQuota,
  getAttachments,
  MAX_QUOTA,
  replaceAttachment,
} from './mediaRepository'
import type { Attachment } from './types'

type Props = {
  ownerType: 'client' | 'opportunity' | 'quote'
  ownerId: number
  title?: string
}

function formatSize(size: number): string {
  if (size < 1024) return `${size} o`
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} Ko`
  return `${(size / (1024 * 1024)).toFixed(1)} Mo`
}

export function MediaManager({ ownerType, ownerId, title = 'Pièces jointes' }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const replaceRef = useRef<{ id: string } | null>(null)
  const [attachments, setAttachments] = useState<Attachment[]>([])
  const [quota, setQuota] = useState(0)
  const [preview, setPreview] = useState<Attachment | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  async function refresh() {
    setLoading(true)
    setError('')
    try {
      const [loaded, used] = await Promise.all([
        getAttachments(ownerType, ownerId),
        getAttachmentQuota(ownerType, ownerId),
      ])
      setAttachments(loaded)
      setQuota(used)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Chargement impossible.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        const [loaded, used] = await Promise.all([
          getAttachments(ownerType, ownerId),
          getAttachmentQuota(ownerType, ownerId),
        ])
        if (!cancelled) {
          setAttachments(loaded)
          setQuota(used)
          setLoading(false)
        }
      } catch (caught) {
        if (!cancelled) {
          setError(caught instanceof Error ? caught.message : 'Chargement impossible.')
          setLoading(false)
        }
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [ownerId, ownerType])

  async function processFile(file: File) {
    setError('')
    try {
      if (replaceRef.current) {
        await replaceAttachment(ownerType, ownerId, replaceRef.current.id, file)
        replaceRef.current = null
      } else {
        await addAttachment(ownerType, ownerId, file)
      }
      await refresh()
    } catch (caught) {
      replaceRef.current = null
      setError(caught instanceof Error ? caught.message : 'Ajout impossible.')
    } finally {
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  async function removeAttachment(attachment: Attachment) {
    if (!window.confirm(`Supprimer « ${attachment.name} » ?`)) return
    try {
      await deleteAttachment(attachment.id)
      await refresh()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Suppression impossible.')
    }
  }

  function startReplacement(attachment: Attachment) {
    replaceRef.current = { id: attachment.id }
    inputRef.current?.click()
  }

  return (
    <section className="media-manager" aria-label={title}>
      <header>
        <div>
          <h2>{title}</h2>
          <p>{formatSize(quota)} / {formatSize(MAX_QUOTA)} utilisés · maximum 10 Mo par fichier</p>
        </div>
        <button type="button" onClick={() => inputRef.current?.click()}>
          Ajouter
        </button>
        <input
          ref={inputRef}
          className="visually-hidden"
          type="file"
          accept="image/*,application/pdf,audio/*,video/*"
          onChange={(event) => {
            const file = event.target.files?.[0]
            if (file) void processFile(file)
          }}
        />
      </header>

      {error && <p className="error" role="alert">{error}</p>}
      {loading ? (
        <p role="status">Chargement des médias…</p>
      ) : attachments.length === 0 ? (
        <p>Aucun média disponible.</p>
      ) : (
        <ul>
          {attachments.map((attachment) => (
            <li key={attachment.id}>
              <button type="button" className="media-preview" onClick={() => setPreview(attachment)}>
                {attachment.kind === 'image' ? (
                  <img src={URL.createObjectURL(attachment.blob)} alt="" />
                ) : (
                  <span>{attachment.kind.toUpperCase()}</span>
                )}
              </button>
              <div>
                <strong>{attachment.name}</strong>
                <span>{attachment.type || 'Type inconnu'} · {formatSize(attachment.size)}</span>
              </div>
              <div className="media-actions">
                <button type="button" onClick={() => setPreview(attachment)}>Aperçu</button>
                <button type="button" onClick={() => startReplacement(attachment)}>Remplacer</button>
                <button type="button" onClick={() => downloadAttachment(attachment)}>Télécharger</button>
                <button type="button" className="danger-button" onClick={() => void removeAttachment(attachment)}>Supprimer</button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {preview && (
        <div className="modal-backdrop" role="presentation" onMouseDown={() => setPreview(null)}>
          <section
            className="media-modal"
            role="dialog"
            aria-modal="true"
            aria-label={`Aperçu de ${preview.name}`}
            onMouseDown={(event) => event.stopPropagation()}
          >
            <button type="button" className="modal-close" aria-label="Fermer" onClick={() => setPreview(null)}>×</button>
            {preview.kind === 'image' && <img src={URL.createObjectURL(preview.blob)} alt={preview.name} />}
            {preview.kind === 'pdf' && (
              <iframe src={URL.createObjectURL(preview.blob)} title={preview.name} />
            )}
            {preview.kind === 'audio' && (
              <audio controls src={URL.createObjectURL(preview.blob)}>Votre navigateur ne prend pas cet audio en charge.</audio>
            )}
            {preview.kind === 'video' && (
              <video controls src={URL.createObjectURL(preview.blob)}>Votre navigateur ne prend pas cette vidéo en charge.</video>
            )}
            <p><strong>{preview.name}</strong> · {preview.type} · {formatSize(preview.size)}</p>
          </section>
        </div>
      )}
    </section>
  )
}


import { useEffect, useState, type FormEvent } from 'react'
import {
  Heart,
  Plus,
  ArrowLeft,
  MapPin,
  CalendarDays,
  Pencil,
  Trash2,
  X,
  LoaderCircle,
  Sparkles,
  Images,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import {
  apiGet,
  apiPost,
  apiPatch,
  apiDelete,
  apiUpload,
} from '../services/api'

interface Memory {
  id: string
  space_id: string
  author_id: string
  title: string
  description: string | null
  place: string | null
  happened_at: string
  created_at: string
  updated_at: string
}

interface MemoryForm {
  title: string
  description: string
  place: string
  happened_at: string
}

interface Photo {
  id: string
  memory_id: string
  uploaded_by_id: string
  original_filename: string
  mime_type: string
  size_bytes: number
  uploaded_at: string
  url: string
}

interface PhotoPreview {
  file: File
  url: string
}

function getCurrentDateTime() {
  const now = new Date()
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000)
  return local.toISOString().slice(0, 16)
}

function formatDate(date: string) {
  return new Date(date).toLocaleString('es-CO', {
    dateStyle: 'long',
    timeStyle: 'short',
  })
}

export default function MemoriesPage() {
  const navigate = useNavigate()

  const [memories, setMemories] = useState<Memory[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editingMemory, setEditingMemory] = useState<Memory | null>(null)
  const [photosByMemory, setPhotosByMemory] = useState<
    Record<string, Photo[]>
  >({})
  const [selectedFiles, setSelectedFiles] =
    useState<PhotoPreview[]>([])
  const [uploadingPhotos, setUploadingPhotos] = useState(false)
  const [selectedMemory, setSelectedMemory] =
    useState<Memory | null>(null)
  const [viewingPhoto, setViewingPhoto] =
    useState<Photo | null>(null)

  const [form, setForm] = useState<MemoryForm>({
    title: '',
    description: '',
    place: '',
    happened_at: getCurrentDateTime(),
  })

  async function loadMemories() {
    const token = sessionStorage.getItem('access_token')

    if (!token) {
      navigate('/login')
      return
    }

    try {
      setError('')
      const data = await apiGet<Memory[]>('/memories', token)
      setMemories(data)
      await Promise.all(
        data.map((memory) => loadPhotos(memory.id))
      )
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No pudimos cargar los recuerdos.'
      )
    } finally {
      setLoading(false)
    }
  }
  async function loadPhotos(memoryId: string) {
    const token = sessionStorage.getItem('access_token')

    if (!token) {
      navigate('/login')
      return
    }

    try {
      const data = await apiGet<Photo[]>(
        `/memories/${memoryId}/photos`,
        token
      )

      setPhotosByMemory((current) => ({
        ...current,
        [memoryId]: data,
      }))
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No pudimos cargar las fotografías.'
      )
    }
  }

  useEffect(() => {
    async function loadAll() {
      await loadMemories()
    }

    void loadAll()
  }, [])

  function openCreateForm() {
    setEditingMemory(null)
    setForm({
      title: '',
      description: '',
      place: '',
      happened_at: getCurrentDateTime(),
    })
    setShowForm(true)
  }

  function openEditForm(memory: Memory) {
    setEditingMemory(memory)

    const date = new Date(memory.happened_at)
    const local = new Date(
      date.getTime() - date.getTimezoneOffset() * 60000
    )

    setForm({
      title: memory.title,
      description: memory.description || '',
      place: memory.place || '',
      happened_at: local.toISOString().slice(0, 16),
    })

    setShowForm(true)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const token = sessionStorage.getItem('access_token')
    if (!token) return navigate('/login')

    if (!form.title.trim()) {
      setError('El recuerdo necesita un título.')
      return
    }

    setSaving(true)
    setError('')

    const payload = {
      title: form.title.trim(),
      description: form.description.trim() || null,
      place: form.place.trim() || null,
      happened_at: new Date(form.happened_at).toISOString(),
    }

    try {
      if (editingMemory) {
        await apiPatch(
          `/memories/${editingMemory.id}`,
          payload,
          token
        )
      } else {
        await apiPost('/memories', payload, token)
      }

      setShowForm(false)
      setEditingMemory(null)
      await loadMemories()
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No pudimos guardar el recuerdo.'
      )
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(memory: Memory) {
    const confirmed = window.confirm(
      `¿Seguro que quieres eliminar "${memory.title}"? Esta acción no se puede deshacer.`
    )

    if (!confirmed) return

    const token = sessionStorage.getItem('access_token')
    if (!token) return navigate('/login')

    try {
      await apiDelete(`/memories/${memory.id}`, token)
      setMemories((current) =>
        current.filter((item) => item.id !== memory.id)
      )
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No pudimos eliminar el recuerdo.'
      )
    }
  }

  function handlePhotoSelection(
    memory: Memory,
    files: FileList | null
  ) {
    if (!files) return

    const selected = Array.from(files)

    if (selected.length > 10) {
      setError('Puedes seleccionar máximo 10 fotografías a la vez.')
      return
    }

    const allowedTypes = [
      'image/jpeg',
      'image/png',
      'image/webp',
    ]

    for (const file of selected) {
      if (!allowedTypes.includes(file.type)) {
        setError('Solo puedes subir imágenes JPG, PNG o WEBP.')
        return
      }

      if (file.size > 8 * 1024 * 1024) {
        setError('Cada fotografía debe pesar máximo 8 MB.')
        return
      }
    }

    selectedFiles.forEach((item) =>
      URL.revokeObjectURL(item.url)
    )

    setError('')
    setSelectedMemory(memory)
    setSelectedFiles(
      selected.map((file) => ({
        file,
        url: URL.createObjectURL(file),
      }))
    )
  }

  function cancelPhotoSelection() {
    selectedFiles.forEach((item) =>
      URL.revokeObjectURL(item.url)
    )
    setSelectedFiles([])
    setSelectedMemory(null)
  }

  async function uploadSelectedPhotos() {
    if (!selectedMemory || selectedFiles.length === 0) return

    const token = sessionStorage.getItem('access_token')

    if (!token) {
      navigate('/login')
      return
    }

    setUploadingPhotos(true)
    setError('')

    try {
      const files = selectedFiles.map((item) => item.file)

      const uploaded = await apiUpload<Photo[]>(
        `/memories/${selectedMemory.id}/photos`,
        files,
        token
      )

      setPhotosByMemory((current) => ({
        ...current,
        [selectedMemory.id]: [
          ...(current[selectedMemory.id] || []),
          ...uploaded,
        ],
      }))

      selectedFiles.forEach((item) =>
        URL.revokeObjectURL(item.url)
      )
      setSelectedFiles([])
      setSelectedMemory(null)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No pudimos subir las fotografías.'
      )
    } finally {
      setUploadingPhotos(false)
    }
  }

  return (
    <main className="memories-page">
      <header className="memories-header">
        <button
          className="memories-back"
          onClick={() => navigate('/dashboard')}
        >
          <ArrowLeft size={18} />
          Volver al inicio
        </button>

        <div className="memories-brand">
          <Heart size={22} fill="currentColor" />
          Nuestro Universo
        </div>
      </header>

      <section className="memories-content">
        <div className="memories-heading">
          <div>
            <span className="memories-eyebrow">
              <Sparkles size={15} />
              NUESTRA HISTORIA
            </span>

            <h1>
              Nuestros <em>recuerdos.</em>
            </h1>

            <p>
              Cada instante especial merece quedarse para siempre.
              Este es el lugar donde guardamos nuestra historia.
            </p>
          </div>

          <button
            className="memories-create-button"
            onClick={openCreateForm}
          >
            <Plus size={19} />
            Crear recuerdo
          </button>
        </div>

        {error && (
          <div className="memories-error">
            {error}
          </div>
        )}

        {loading ? (
          <div className="memories-loading">
            <LoaderCircle size={35} className="memories-spinner" />
            <p>Buscando nuestros momentos...</p>
          </div>
        ) : memories.length === 0 ? (
          <div className="memories-empty">
            <div className="memories-empty-icon">
              <Images size={38} />
            </div>

            <h2>Aún no hay recuerdos guardados</h2>

            <p>
              ¡Vamos a guardar el primero! Puede ser una cita,
              una aventura o simplemente un día especial.
            </p>

            <button
              className="memories-create-button"
              onClick={openCreateForm}
            >
              <Plus size={18} />
              Crear nuestro primer recuerdo
            </button>
          </div>
        ) : (
          <div className="memories-grid">
            {memories.map((memory) => (
              <article className="memory-card" key={memory.id}>
                <div className="memory-card-decoration">
                  <Heart size={25} fill="currentColor" />
                </div>

                <div className="memory-card-content">
                  <span className="memory-date">
                    <CalendarDays size={15} />
                    {formatDate(memory.happened_at)}
                  </span>

                  <h2>{memory.title}</h2>

                  {memory.description && (
                    <p>{memory.description}</p>
                  )}

                  {memory.place && (
                    <span className="memory-place">
                      <MapPin size={15} />
                      {memory.place}
                    </span>
                  )}

                  {(photosByMemory[memory.id]?.length || 0) > 0 && (
                    <div className="memory-photo-strip">
                      {photosByMemory[memory.id].map(
                        (photo) => (
                          <button
                            key={photo.id}
                            type="button"
                            onClick={() => setViewingPhoto(photo)}
                          >
                            <img
                              src={photo.url}
                              alt={photo.original_filename}
                            />
                          </button>
                        )
                      )}
                    </div>
                  )}

                  <div className="memory-card-actions">
                    <label className="memory-photo-button">
                      <Images size={16} />
                      Agregar fotos
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        multiple
                        onChange={(event) => {
                          handlePhotoSelection(
                            memory,
                            event.target.files
                          )
                          event.target.value = ''
                        }}
                      />
                    </label>

                    <button
                      onClick={() => openEditForm(memory)}
                    >
                      <Pencil size={16} />
                      Editar
                    </button>

                    <button
                      className="memory-delete-button"
                      onClick={() => handleDelete(memory)}
                    >
                      <Trash2 size={16} />
                      Eliminar
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {showForm && (
        <div className="memory-modal-overlay">
          <section className="memory-modal">
            <button
              className="memory-modal-close"
              onClick={() => setShowForm(false)}
              aria-label="Cerrar formulario"
            >
              <X size={21} />
            </button>

            <span className="memories-eyebrow">
              <Heart size={15} />
              UN MOMENTO PARA RECORDAR
            </span>

            <h2>
              {editingMemory
                ? 'Editar recuerdo'
                : 'Crear un recuerdo'}
            </h2>

            <p>
              Cuéntanos qué pasó en este momento tan especial.
            </p>

            <form onSubmit={handleSubmit}>
              <label htmlFor="memory-title">Título</label>
              <input
                id="memory-title"
                type="text"
                maxLength={150}
                placeholder="Nuestro primer viaje..."
                value={form.title}
                onChange={(event) =>
                  setForm({ ...form, title: event.target.value })
                }
                required
              />

              <label htmlFor="memory-description">Descripción</label>
              <textarea
                id="memory-description"
                rows={4}
                placeholder="Cuéntanos qué hizo especial este día..."
                value={form.description}
                onChange={(event) =>
                  setForm({
                    ...form,
                    description: event.target.value,
                  })
                }
              />

              <label htmlFor="memory-place">Lugar</label>
              <input
                id="memory-place"
                type="text"
                maxLength={200}
                placeholder="Bogotá, Colombia..."
                value={form.place}
                onChange={(event) =>
                  setForm({ ...form, place: event.target.value })
                }
              />

              <label htmlFor="memory-date">Fecha y hora del recuerdo</label>
              <input
                id="memory-date"
                type="datetime-local"
                value={form.happened_at}
                onChange={(event) =>
                  setForm({
                    ...form,
                    happened_at: event.target.value,
                  })
                }
                required
              />

              {error && (
                <div className="memories-error">{error}</div>
              )}

              <button
                className="memories-create-button memory-submit"
                type="submit"
                disabled={saving}
              >
                {saving ? (
                  <LoaderCircle size={18} className="memories-spinner" />
                ) : (
                  <Heart size={18} />
                )}

                {saving
                  ? 'Guardando...'
                  : editingMemory
                    ? 'Guardar cambios'
                    : 'Guardar recuerdo'}
              </button>
            </form>
          </section>
        </div>
      )}

      {selectedFiles.length > 0 && selectedMemory && (
        <div className="memory-modal-overlay">
          <section className="memory-modal photo-modal">
            <button
              className="memory-modal-close"
              onClick={cancelPhotoSelection}
              aria-label="Cancelar selección"
            >
              <X size={21} />
            </button>

            <span className="memories-eyebrow">
              <Images size={15} />
              NUEVAS FOTOGRAFÍAS
            </span>

            <h2>Fotos para {selectedMemory.title}</h2>

            <div className="photo-preview-grid">
              {selectedFiles.map((item) => (
                <img
                  key={item.url}
                  src={item.url}
                  alt={item.file.name}
                />
              ))}
            </div>

            <button
              className="memories-create-button memory-submit"
              type="button"
              disabled={uploadingPhotos}
              onClick={uploadSelectedPhotos}
            >
              {uploadingPhotos ? (
                <LoaderCircle
                  size={18}
                  className="memories-spinner"
                />
              ) : (
                <Plus size={18} />
              )}
              {uploadingPhotos
                ? 'Subiendo fotografías...'
                : 'Subir fotografías'}
            </button>
          </section>
        </div>
      )}

      {viewingPhoto && (
        <div
          className="memory-modal-overlay"
          onClick={() => setViewingPhoto(null)}
        >
          <section
            className="photo-viewer"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              className="memory-modal-close"
              onClick={() => setViewingPhoto(null)}
              aria-label="Cerrar fotografía"
            >
              <X size={21} />
            </button>
            <img
              src={viewingPhoto.url}
              alt={viewingPhoto.original_filename}
            />
          </section>
        </div>
      )}
            {selectedMemory && (
        <div className="memory-modal-overlay">
          <section className="memory-modal">
            <button
              className="memory-modal-close"
              onClick={() => {
                selectedFiles.forEach((item) =>
                  URL.revokeObjectURL(item.url)
                )
                setSelectedFiles([])
                setSelectedMemory(null)
              }}
              aria-label="Cerrar galería"
            >
              <X size={21} />
            </button>

            <span className="memories-eyebrow">
              <Images size={15} />
              NUESTRAS FOTOGRAFÍAS
            </span>

            <h2>Agregar fotografías</h2>

            <p>
              Selecciona los momentos que quieres guardar en:
              {' '}
              <strong>{selectedMemory.title}</strong>
            </p>

            <label htmlFor="memory-photos">
              Seleccionar imágenes
            </label>

            <input
              id="memory-photos"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              onChange={(event) =>
                handlePhotoSelection(
                  selectedMemory,
                  event.currentTarget.files
                )
              }
            />

            {selectedFiles.length > 0 && (
              <>
                <div className="memory-photo-preview">
                  {selectedFiles.map((item, index) => (
                    <img
                      key={`${item.file.name}-${index}`}
                      src={item.url}
                      alt={item.file.name}
                    />
                  ))}
                </div>

                <p>
                  {selectedFiles.length} fotografía(s) seleccionada(s).
                </p>
              </>
            )}

            {error && (
              <div className="memories-error">{error}</div>
            )}

            <button
              className="memories-create-button memory-submit"
              onClick={uploadSelectedPhotos}
              disabled={
                uploadingPhotos || selectedFiles.length === 0
              }
            >
              {uploadingPhotos ? (
                <LoaderCircle
                  size={18}
                  className="memories-spinner"
                />
              ) : (
                <Images size={18} />
              )}

              {uploadingPhotos
                ? 'Subiendo fotografías...'
                : 'Guardar fotografías'}
            </button>
          </section>
        </div>
      )}

      {viewingPhoto && (
        <div
          className="memory-photo-lightbox"
          onClick={() => setViewingPhoto(null)}
        >
          <button
            className="memory-modal-close"
            onClick={() => setViewingPhoto(null)}
            aria-label="Cerrar fotografía"
          >
            <X size={24} />
          </button>

          <img
            src={viewingPhoto.url}
            alt={viewingPhoto.original_filename}
            onClick={(event) => event.stopPropagation()}
          />
        </div>
      )}
    </main>
  )
}
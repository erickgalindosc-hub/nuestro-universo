const API_URL =
  import.meta.env.VITE_API_URL?.trim() ||
  'http://127.0.0.1:8000/api/v1'

export async function apiGet<T>(
  path: string,
  token?: string
): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    method: 'GET',
    headers: {
      ...(token && {
        Authorization: `Bearer ${token}`,
      }),
    },
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.detail || 'Error al consultar el servidor')
  }

  return response.json() as Promise<T>
}

export async function apiPost<T>(
  path: string,
  data: unknown,
  token?: string
): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token && {
        Authorization: `Bearer ${token}`,
      }),
    },
    body: JSON.stringify(data),
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.detail || 'Error al procesar la solicitud')
  }

  return response.json() as Promise<T>
}


export async function apiPatch<T>(
  path: string,
  data: unknown,
  token?: string
): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      ...(token && {
        Authorization: `Bearer ${token}`,
      }),
    },
    body: JSON.stringify(data),
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.detail || 'Error al actualizar')
  }

  return response.json() as Promise<T>
}

export async function apiDelete(
  path: string,
  token?: string
): Promise<void> {
  const response = await fetch(`${API_URL}${path}`, {
    method: 'DELETE',
    headers: {
      ...(token && {
        Authorization: `Bearer ${token}`,
      }),
    },
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.detail || 'Error al eliminar')
  }
}


export async function apiUpload<T>(
  path: string,
  files: File[],
  token?: string
): Promise<T> {
  const formData = new FormData()

  files.forEach((file) => {
    formData.append('files', file)
  })

  const response = await fetch(`${API_URL}${path}`, {
    method: 'POST',
    headers: {
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: formData,
  })

  if (!response.ok) {
    const error = await response.json().catch(() => ({}))
    throw new Error(
      error.detail || 'No se pudieron subir las fotografías.'
    )
  }

  return response.json() as Promise<T>
}

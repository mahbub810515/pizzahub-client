type UploadResponse = {
  message?: string
  imageUrl?: string
}

export async function uploadToImgBB(file: File): Promise<string> {
  const formData = new FormData()

  formData.append("image", file)

  const response = await fetch("/api/upload", {
    method: "POST",
    body: formData,
  })

  const isJson = response.headers
    .get("content-type")
    ?.includes("application/json")
  const result: UploadResponse | null = isJson ? await response.json() : null

  if (!response.ok) {
    throw new Error(result?.message || "Image upload failed")
  }

  if (!result?.imageUrl) {
    throw new Error("Image upload failed")
  }

  return result.imageUrl
}

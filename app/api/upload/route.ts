import { NextResponse } from "next/server"

const MAX_FILE_SIZE = 5 * 1024 * 1024

export async function POST(request: Request) {
  const apiKey = process.env.IMGBB_API_KEY

  if (!apiKey) {
    return NextResponse.json(
      { message: "Image upload is not configured." },
      { status: 500 }
    )
  }

  const formData = await request.formData()
  const image = formData.get("image")

  if (!image || typeof image === "string") {
    return NextResponse.json(
      { message: "No image file was provided." },
      { status: 400 }
    )
  }

  if (!image.type.startsWith("image/")) {
    return NextResponse.json(
      { message: "Only image files are allowed." },
      { status: 400 }
    )
  }

  if (image.size > MAX_FILE_SIZE) {
    return NextResponse.json(
      { message: "Image must be smaller than 5 MB." },
      { status: 413 }
    )
  }

  const imgbbFormData = new FormData()
  imgbbFormData.append("image", image)

  try {
    const response = await fetch(
      `https://api.imgbb.com/1/upload?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        body: imgbbFormData,
      }
    )

    const result = await response.json().catch(() => null)

    if (!response.ok || !result?.data?.url) {
      return NextResponse.json(
        { message: result?.error?.message ?? "Image upload failed." },
        { status: 502 }
      )
    }

    return NextResponse.json({ imageUrl: result.data.url })
  } catch {
    return NextResponse.json(
      { message: "Image upload failed. Please try again." },
      { status: 502 }
    )
  }
}

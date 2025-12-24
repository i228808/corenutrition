"use client"

import { HttpTypes } from "@medusajs/types"
import { Container, clx } from "@medusajs/ui"
import Image from "next/image"
import { useState } from "react"

type ImageGalleryProps = {
  images: HttpTypes.StoreProductImage[]
}

const ImageGallery = ({ images }: ImageGalleryProps) => {
  const [selectedImage, setSelectedImage] = useState(images?.[0] || null)

  return (
    <div className="flex flex-col gap-y-4 relative w-full overflow-hidden">
      {/* Main Image */}
      <Container
        className="relative aspect-square w-full overflow-hidden bg-brand-black border border-brand-dark group"
      >
        {!!selectedImage?.url && (
          <Image
            src={selectedImage.url}
            priority={true}
            className="absolute inset-0 transition-transform duration-500 group-hover:scale-105"
            alt={`Product image`}
            fill
            sizes="(max-width: 576px) 280px, (max-width: 768px) 360px, (max-width: 992px) 480px, 800px"
            style={{
              objectFit: "contain",
            }}
          />
        )}
      </Container>


      {/* Thumbnails Slider */}
      <div className="flex gap-x-4 overflow-x-auto no-scrollbar pb-2 snap-x">
        {images.map((image, index) => {
          return (
            <button
              key={image.id}
              onClick={() => setSelectedImage(image)}
              className={clx(
                "relative aspect-square w-20 min-w-[5rem] overflow-hidden border transition-all duration-200 snap-center rounded-none",
                {
                  "border-brand-lime ring-1 ring-brand-lime shadow-[0_0_10px_rgba(212,255,0,0.3)]": selectedImage?.id === image.id,
                  "border-brand-dark hover:border-brand-grey bg-brand-surface opacity-70 hover:opacity-100": selectedImage?.id !== image.id,
                }
              )}
            >
              {!!image.url && (
                <Image
                  src={image.url}
                  className="absolute inset-0"
                  alt={`Product thumbnail ${index + 1}`}
                  fill
                  sizes="80px"
                  style={{
                    objectFit: "cover",
                  }}
                />
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}

export default ImageGallery

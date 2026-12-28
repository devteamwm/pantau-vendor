import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

interface ImageGalleryProps {
  images: string[];
  label: string;
}

export function ImageGallery({ images, label }: ImageGalleryProps) {
  const [index, setIndex] = useState<number | null>(null);

  if (images.length === 0) return null;

  const current = index ?? 0;
  const step = (delta: number) =>
    setIndex((value) => (value === null ? value : (value + delta + images.length) % images.length));

  return (
    <>
      <ul className="flex flex-wrap gap-2">
        {images.map((source, position) => (
          <li key={position}>
            <button
              type="button"
              aria-label={`Lihat foto ${position + 1} dari ${images.length}`}
              onClick={() => setIndex(position)}
              className="overflow-hidden rounded-lg border"
            >
              <img src={source} alt={`${label} ${position + 1}`} className="size-20 object-cover" />
            </button>
          </li>
        ))}
      </ul>

      <Dialog open={index !== null} onOpenChange={(open) => !open && setIndex(null)}>
        <DialogContent className="gap-4 sm:max-w-3xl">
          <DialogHeader className="border-b px-10 pb-4 text-center sm:text-center">
            <DialogTitle className="text-xl font-bold">{label}</DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              Foto {current + 1} dari {images.length}
            </DialogDescription>
          </DialogHeader>
          <img
            src={images[current]}
            alt={`${label} ${current + 1}`}
            className="max-h-[70vh] w-full rounded-lg object-contain"
          />
          {images.length > 1 && (
            <div className="grid grid-cols-2 gap-3">
              <Button type="button" variant="outline" onClick={() => step(-1)} className="gap-1">
                <ChevronLeft className="size-4" />
                Sebelumnya
              </Button>
              <Button type="button" variant="outline" onClick={() => step(1)} className="gap-1">
                Berikutnya
                <ChevronRight className="size-4" />
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
import { useEffect, useMemo, useState } from 'react';
import { AttachmentField } from '@/components/shared/AttachmentField';
import { FormDialog } from '@/components/shared/FormDialog';
import { FormField } from '@/components/shared/FormField';
import { Input } from '@/components/ui/input';
import { useAsyncAction } from '@/hooks/useAsyncAction';
import { createAttachmentValue, resolveAttachment } from '@/lib/attachments';
import { getErrorMessage } from '@/lib/errors';
import type { AttachmentValue } from '@/types/attachment';
import type { Project } from '@/types/procurement';
import type { ProjectFormValues } from '@/types/project';

interface ProjectFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  project?: Project;
  existingProjects: Project[];
  onSubmit: (values: ProjectFormValues) => Promise<void>;
}

export function ProjectFormDialog({
  open,
  onOpenChange,
  project,
  existingProjects,
  onSubmit,
}: ProjectFormDialogProps) {
  const [name, setName] = useState('');
  const [attachment, setAttachment] = useState<AttachmentValue>(createAttachmentValue());
  const [error, setError] = useState<string | null>(null);
  const { pending, run } = useAsyncAction();

  useEffect(() => {
    if (open) {
      setName(project?.name ?? '');
      setAttachment(createAttachmentValue(project?.comparisonSheetUrl));
      setError(null);
    }
  }, [open, project]);

  const isDuplicate = useMemo(() => {
    const target = name.trim().toLowerCase();
    return (
      Boolean(target) &&
      existingProjects.some(
        (item) => item.id !== project?.id && item.name.trim().toLowerCase() === target,
      )
    );
  }, [existingProjects, name, project?.id]);

  const handleSubmit = async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Nama proyek wajib diisi.');
      return;
    }
    const resolved = resolveAttachment(attachment, project?.comparisonSheetUrl ?? '');
    if (resolved.error) {
      setError(resolved.error);
      return;
    }
    try {
      await run(() =>
        onSubmit({
          id: project?.id,
          name: trimmed,
          comparisonSheetUrl: resolved.url,
          attachment: resolved.file,
        }),
      );
      onOpenChange(false);
    } catch (err) {
      setError(getErrorMessage(err, 'Gagal menyimpan proyek.'));
    }
  };

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={project ? 'Edit Proyek' : 'Tambah Proyek'}
      description="Lengkapi nama proyek dan lembar perbandingan penawarannya."
      onSubmit={() => void handleSubmit()}
      submitting={pending}
    >
      <div className="grid gap-4">
        <FormField id="project-name" label="Nama proyek" required>
          <Input
            id="project-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Contoh: WMC Bintaro, WMC Pluit"
            className="h-11"
          />
          {isDuplicate && (
            <p className="text-xs text-muted-foreground">
              Nama proyek serupa sudah terdaftar. Pastikan tidak terjadi duplikasi cabang.
            </p>
          )}
        </FormField>

        <FormField id="project-sheet-link" label="Lembar perbandingan penawaran (opsional)">
          <AttachmentField
            id="project-sheet"
            value={attachment}
            onChange={setAttachment}
            existingUrl={project?.comparisonSheetUrl}
            linkPlaceholder="https://docs.google.com/spreadsheets/d/..."
            linkHint="Pastikan tautan sudah bisa diakses oleh tim"
          />
        </FormField>

        {error && (
          <p role="alert" className="text-xs font-medium text-destructive">
            {error}
          </p>
        )}
      </div>
    </FormDialog>
  );
}
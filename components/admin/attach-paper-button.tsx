"use client";

import { useRef, useTransition } from "react";
import { Loader2, Upload } from "lucide-react";
import { attachPaper } from "@/app/admin/actions";
import { Button } from "@/components/ui/button";
import { uploadPaper } from "./upload-paper";

/** Nút đính kèm / thay file PDF cho một công trình đã có. */
export function AttachPaperButton({
  publicationId,
  hasFile,
  onError,
}: {
  publicationId: string;
  hasFile: boolean;
  onError: (message: string) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isPending, startTransition] = useTransition();

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ""; // cho phép chọn lại cùng file
    if (!file) return;
    startTransition(async () => {
      const upload = await uploadPaper(file);
      if (!upload.ok) return onError(upload.error);
      const result = await attachPaper(publicationId, upload.path);
      if (!result.ok) onError(result.error);
    });
  }

  const label = hasFile ? "Thay PDF" : "Đính kèm PDF";
  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept="application/pdf,.pdf"
        className="hidden"
        onChange={handleChange}
      />
      <Button
        variant="ghost"
        size="icon"
        disabled={isPending}
        onClick={() => inputRef.current?.click()}
        aria-label={label}
        title={label}
        className="text-muted-foreground"
      >
        {isPending ? <Loader2 className="animate-spin" /> : <Upload />}
      </Button>
    </>
  );
}

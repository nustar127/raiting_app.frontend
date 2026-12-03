"use client";
import { MessageSquare, Pencil, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { FormField, Textarea } from "@/components/ui/Field";
import { ConfirmDialog, Drawer } from "@/components/ui/Overlay";
import { Skeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/Toast";
import { ApiError, api } from "@/lib/api";
import { formatDate } from "@/lib/format";
import type { CommentItem } from "@/lib/grades";

interface Props {
  target: { gradeId: number; studentName: string } | null;
  /** Закрытый период: комментарии только для чтения */
  readOnly: boolean;
  teacherId: number | null;
  onClose: () => void;
  onCountChange: (gradeId: number, count: number) => void;
}

export function GradeCommentsDrawer({
  target,
  readOnly,
  teacherId,
  onClose,
  onCountChange,
}: Props) {
  const toast = useToast();
  const [items, setItems] = useState<CommentItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [delId, setDelId] = useState<number | null>(null);

  const gradeId = target?.gradeId;

  const load = useCallback(async () => {
    if (!gradeId) return;
    try {
      const res = await api<{ data: CommentItem[] }>(
        `/grades/${gradeId}/comments`,
      );
      setItems(res.data);
      onCountChange(gradeId, res.data.length);
      setError(null);
    } catch (e) {
      setItems([]);
      setError(
        e instanceof ApiError ? e.message : "Не удалось загрузить комментарии.",
      );
    }
  }, [gradeId, onCountChange]);

  useEffect(() => {
    setItems(null);
    setText("");
    setEditId(null);
    setFieldError(null);
    setError(null);
    load();
  }, [load]);

  const submit = async () => {
    if (!text.trim()) {
      setFieldError("Введите текст комментария.");
      return;
    }
    setSaving(true);
    setFieldError(null);
    try {
      if (editId)
        await api(`/comments/${editId}`, {
          method: "PATCH",
          body: { comment_text: text.trim() },
        });
      else
        await api(`/grades/${gradeId}/comments`, {
          method: "POST",
          body: { comment_text: text.trim() },
        });
      setText("");
      setEditId(null);
      await load();
    } catch (e) {
      if (e instanceof ApiError && e.status === 422)
        setFieldError(e.fieldError("comment_text") ?? e.message);
      else
        toast({
          type: "error",
          title: "Не удалось сохранить комментарий",
          text: e instanceof ApiError ? e.message : undefined,
        });
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!delId) return;
    try {
      await api(`/comments/${delId}`, { method: "DELETE" });
      await load();
    } catch (e) {
      toast({
        type: "error",
        title: "Не удалось удалить комментарий",
        text: e instanceof ApiError ? e.message : undefined,
      });
    } finally {
      setDelId(null);
    }
  };

  return (
    <>
      <Drawer
        open={!!target}
        onClose={onClose}
        title="Комментарии к оценке"
        width={440}
      >
        {target && (
          <div className="flex h-full flex-col">
            <p className="border-b border-line px-6 py-3 text-sm text-ink-soft">
              Студент: <b className="text-ink">{target.studentName}</b>
            </p>

            <div className="flex-1 space-y-3 overflow-y-auto p-6">
              {items === null && (
                <>
                  <Skeleton className="h-20 w-full" />
                  <Skeleton className="h-20 w-full" />
                </>
              )}
              {error && <p className="text-sm text-danger">{error}</p>}
              {items?.length === 0 && !error && (
                <div className="flex flex-col items-center py-10 text-center">
                  <MessageSquare className="h-8 w-8 text-ink-faint" />
                  <p className="mt-2 text-sm text-ink-soft">
                    Комментариев пока нет
                  </p>
                </div>
              )}
              {items?.map((c) => {
                const mine = teacherId !== null && c.teacher_id === teacherId;
                return (
                  <div
                    key={c.id}
                    className="rounded-card border border-line p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[13px] font-semibold text-ink">
                          {c.teacher?.full_name ?? "Преподаватель"}
                        </p>
                        <p className="font-mono text-xs text-ink-soft">
                          {formatDate(c.created_at)}
                        </p>
                      </div>
                      {mine && !readOnly && (
                        <div className="flex shrink-0 gap-1">
                          <button
                            aria-label="Изменить комментарий"
                            onClick={() => {
                              setEditId(c.id);
                              setText(c.comment_text);
                              setFieldError(null);
                            }}
                            className="grid h-8 w-8 place-items-center rounded-lg text-ink-soft hover:bg-primary-soft hover:text-primary"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            aria-label="Удалить комментарий"
                            onClick={() => setDelId(c.id)}
                            className="grid h-8 w-8 place-items-center rounded-lg text-ink-soft hover:bg-danger-bg hover:text-danger"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      )}
                    </div>
                    <p className="mt-2 whitespace-pre-wrap text-sm text-ink">
                      {c.comment_text}
                    </p>
                  </div>
                );
              })}
            </div>

            {!readOnly && (
              <div className="space-y-3 border-t border-line p-6">
                <FormField
                  label={editId ? "Изменение комментария" : "Новый комментарий"}
                  htmlFor="comment-text"
                  error={fieldError ?? undefined}
                >
                  <Textarea
                    id="comment-text"
                    value={text}
                    invalid={!!fieldError}
                    placeholder="Например, отличная работа, но есть замечания к оформлению"
                    onChange={(e) => {
                      setText(e.target.value);
                      setFieldError(null);
                    }}
                  />
                </FormField>
                <div className="flex justify-end gap-2">
                  {editId && (
                    <Button
                      variant="outline"
                      onClick={() => {
                        setEditId(null);
                        setText("");
                        setFieldError(null);
                      }}
                    >
                      Отмена
                    </Button>
                  )}
                  <Button loading={saving} onClick={submit}>
                    {editId ? "Сохранить" : "Добавить"}
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
      </Drawer>
      <ConfirmDialog
        open={!!delId}
        onClose={() => setDelId(null)}
        onConfirm={remove}
        danger
        title="Удалить комментарий?"
        confirmLabel="Удалить"
        text="Комментарий будет удалён без возможности восстановления."
      />
    </>
  );
}

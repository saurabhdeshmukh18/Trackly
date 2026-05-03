"use client";

import { useActionState, useEffect, useRef } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { createComment, deleteComment } from "@/lib/actions/comments";
import { useProjectContext } from "./project-context";
import { getInitials } from "@/lib/utils";
import type { Comment, Profile } from "@/lib/types";

type CommentWithAuthor = Comment & { author: Profile | null };

export function CommentSection({
  projectId,
  taskId,
  comments,
}: {
  projectId: string;
  taskId: string;
  comments: CommentWithAuthor[];
}) {
  const ctx = useProjectContext();
  const action = createComment.bind(null, projectId, taskId);
  const [state, formAction, pending] = useActionState(action, null);
  const formRef = useRef<HTMLFormElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (state && !state.error && !pending) {
      formRef.current?.reset();
      textareaRef.current?.focus();
    }
  }, [state, pending]);

  return (
    <section className="space-y-4">
      <h3 className="text-sm font-semibold text-foreground">
        Comments {comments.length > 0 && <span className="text-muted-foreground font-normal">({comments.length})</span>}
      </h3>

      {comments.length > 0 && (
        <ul className="space-y-3">
          {comments.map((c) => (
            <li key={c.id} className="flex gap-3">
              <Avatar className="h-7 w-7 mt-0.5">
                <AvatarFallback className="bg-primary/10 text-[9px] font-semibold text-primary">
                  {getInitials(c.author?.full_name || c.author?.email)}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 rounded-lg border bg-background p-3">
                <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                  <span className="font-medium text-foreground">
                    {c.author?.full_name || c.author?.email || "Unknown"}
                  </span>
                  <div className="flex items-center gap-2">
                    <time dateTime={c.created_at}>
                      {new Date(c.created_at).toLocaleString()}
                    </time>
                    {ctx?.currentUserId === c.author_id && (
                      <form action={deleteComment}>
                        <input type="hidden" name="commentId" value={c.id} />
                        <input type="hidden" name="taskId" value={taskId} />
                        <input type="hidden" name="projectId" value={projectId} />
                        <button
                          type="submit"
                          className="text-muted-foreground hover:text-destructive transition-colors"
                          aria-label="Delete comment"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </form>
                    )}
                  </div>
                </div>
                <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-foreground/80">
                  {c.body}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}

      <form ref={formRef} action={formAction} className="space-y-2">
        <Textarea
          ref={textareaRef}
          name="body"
          required
          rows={3}
          maxLength={2000}
          placeholder="Write a comment..."
        />
        {state?.error && <p className="text-sm text-destructive">{state.error}</p>}
        <div className="flex justify-end">
          <Button type="submit" size="sm" className="rounded-full" disabled={pending}>
            {pending ? "Posting..." : "Post comment"}
          </Button>
        </div>
      </form>
    </section>
  );
}

import { z } from "zod";

export const emailSchema = z.string().email("Enter a valid email address");

export const signUpSchema = z.object({
  email: emailSchema,
  password: z.string().min(6, "Password must be at least 6 characters"),
  fullName: z.string().min(1, "Name is required").max(80),
});
export type SignUpInput = z.infer<typeof signUpSchema>;

export const signInSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Password is required"),
});
export type SignInInput = z.infer<typeof signInSchema>;

export const projectSchema = z.object({
  name: z.string().min(1, "Name is required").max(80),
  description: z.string().max(500).optional().nullable(),
  color: z
    .string()
    .regex(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i, "Must be a hex color")
    .default("#6366f1"),
});
export type ProjectInput = z.infer<typeof projectSchema>;

export const taskStatusSchema = z.enum(["todo", "in_progress", "done"]);
export const taskPrioritySchema = z.enum(["low", "medium", "high", "urgent"]);

export const taskSchema = z.object({
  title: z.string().min(1, "Title is required").max(200),
  description: z.string().max(2000).optional().nullable(),
  status: taskStatusSchema.default("todo"),
  priority: taskPrioritySchema.default("medium"),
  dueDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date")
    .optional()
    .nullable()
    .or(z.literal("")),
  assigneeId: z.string().uuid().optional().nullable().or(z.literal("")),
  labelIds: z.array(z.string().uuid()).optional().default([]),
});
export type TaskInput = z.infer<typeof taskSchema>;

export const labelSchema = z.object({
  name: z.string().min(1, "Name is required").max(40),
  color: z
    .string()
    .regex(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i, "Must be a hex color")
    .default("#94a3b8"),
});
export type LabelInput = z.infer<typeof labelSchema>;

export const commentSchema = z.object({
  body: z.string().min(1, "Comment cannot be empty").max(2000),
});
export type CommentInput = z.infer<typeof commentSchema>;

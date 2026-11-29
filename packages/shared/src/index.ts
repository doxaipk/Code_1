import { z } from "zod";

export const TodoSchema = z.object({
  id: z.string(),
  title: z.string().min(1),
  done: z.boolean(),
  createdAt: z.string(),
});
export type Todo = z.infer<typeof TodoSchema>;

export const CreateTodoSchema = z.object({
  title: z.string().trim().min(1, "title is required").max(200),
});
export type CreateTodo = z.infer<typeof CreateTodoSchema>;

export const UpdateTodoSchema = z
  .object({
    title: z.string().trim().min(1).max(200),
    done: z.boolean(),
  })
  .partial();
export type UpdateTodo = z.infer<typeof UpdateTodoSchema>;

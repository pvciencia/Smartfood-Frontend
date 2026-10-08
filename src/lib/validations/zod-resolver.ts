import { z } from "zod"
import { FieldValues, Resolver } from "react-hook-form"

export const zodResolver = <T extends FieldValues,>(
  schema: z.ZodSchema<T>,
): Resolver<T> => {
  return async (values) => {
    const result = schema.safeParse(values)
    if (result.success) {
      return { values: result.data, errors: {} }
    }

    const errors: any = {}
    for (const issue of result.error.issues) {
      const path = issue.path[0]
      if (path && typeof path === "string" && !errors[path]) {
        errors[path] = {
          type: "validation",
          message: issue.message,
        }
      }
    }

    return { values: {} as any, errors }
  }
}

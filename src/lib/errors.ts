export function getErrorMessage(error: unknown) {
  if (!error) return "Something went wrong.";

  if (typeof error === "string") return error;

  if (error instanceof Error) return error.message;

  if (typeof error === "object") {
    const value = error as { message?: unknown; error_description?: unknown };
    if (typeof value.message === "string") return value.message;
    if (typeof value.error_description === "string")
      return value.error_description;
  }

  return "Something went wrong.";
}

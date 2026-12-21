export class InvalidInputError extends Error {
  override name = "InvalidInputError";
}

export const invalidInput = (message: string): InvalidInputError => new InvalidInputError(message);

export class UsecaseError<U> extends Error {
  constructor(
    public code: U,
    message?: string
  ) {
    super(message);
  }
}
/** Thrown for any user-input problem (bad expression, unknown unit, missing input). */
export class CalcError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CalcError";
  }
}

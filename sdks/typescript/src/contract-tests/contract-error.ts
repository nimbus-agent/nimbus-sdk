/**
 * The error every contract check throws.
 *
 * @moduleStability frozen
 */

export class ExtensionContractError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ExtensionContractError";
  }
}

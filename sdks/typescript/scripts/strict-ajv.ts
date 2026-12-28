/** The strict validator the guards compile the published schemas with. */

import Ajv from "ajv";

export const newAjv = (): Ajv => new Ajv({ allErrors: true, strict: true });

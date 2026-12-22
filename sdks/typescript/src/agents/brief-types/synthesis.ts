/**
 * The persona in force and why a synthesized rewrite was or was not used.
 *
 * @moduleStability stable
 */

export type PersonaTone = "neutral" | "terse" | "formal" | "casual" | "verbose";
export type PersonaVoice = "neutral" | "opinionated" | "collective";

/** The resolved `[persona]` block in force when a brief was synthesized. */
export type NimbusPersonaToml = { tone: PersonaTone; voice: PersonaVoice };

/** Every reason a synthesis attempt can be discarded once a runner was invoked. */
export type SynthesisDiscardReason =
  | "timeout"
  | "contract_violation"
  | "egress_append_failed"
  | "provider_error"
  | "empty_result"
  | "unchanged"
  | "no_lead";

/**
 * Why a synthesized rewrite was — or was not — used.
 *
 * `remote` exists ONLY on the `used: true` arm: it is the local/remote bit, and
 * asking for it on either other arm is asking about a call that produced no text
 * anybody read. `detail` is redacted upstream before it reaches this type.
 */
export type SynthesisProvenance =
  | {
      attempted: false;
      reason:
        | "disabled"
        | "no_eligible_provider"
        | "reserved_extraction_failed"
        | "nothing_to_rewrite";
    }
  | { attempted: true; used: true; model: string; remote: boolean; persona?: NimbusPersonaToml }
  | {
      attempted: true;
      used: false;
      reason: SynthesisDiscardReason;
      violations?: string[];
      detail?: string;
      persona?: NimbusPersonaToml;
    };

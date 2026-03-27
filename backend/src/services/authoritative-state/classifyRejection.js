/* Purpose: Convert UC-43 validation failures into normalized rejection metadata. */

/**
 * Create the rejection classification helper.
 */
export function createClassifyRejection() {
  return {
    fromValidation(validation) {
      return {
        reasonCode: validation.reasonCode,
        validationStatus: validation.validationStatus
      };
    }
  };
}


export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_REQUIREMENTS_MESSAGE =
  "Use at least 8 characters, 1 uppercase letter, and 1 special character.";

export const PASSWORD_SPECIAL_CHARACTER_REGEX = /[^A-Za-z0-9]/;
export const PASSWORD_UPPERCASE_REGEX = /[A-Z]/;

export const validatePasswordStrength = (value: string) => {
  if (value.length < PASSWORD_MIN_LENGTH) {
    return `Password must be at least ${PASSWORD_MIN_LENGTH} characters`;
  }

  if (!PASSWORD_UPPERCASE_REGEX.test(value)) {
    return "Password must include at least one uppercase letter";
  }

  if (!PASSWORD_SPECIAL_CHARACTER_REGEX.test(value)) {
    return "Password must include at least one special character";
  }

  return true;
};

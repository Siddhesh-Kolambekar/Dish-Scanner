const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const COMMON_PASSWORDS = new Set([
  "Password@123",
  "Password123!",
  "Admin@123",
  "Welcome@123",
  "Qwerty@123",
  "Abc@12345",
  "Test@12345",
  "12345678",
  "123456789",
  "Password1!",
]);

export const isValidEmail = (email) => EMAIL_PATTERN.test(email);

// Returns an error message, or null when the password is acceptable.
export const getPasswordError = (password) => {
  if (password.length < 8) {
    return "Password must be at least 8 characters";
  }

  if (!/[A-Z]/.test(password)) {
    return "Password must contain at least one uppercase letter";
  }

  if (!/[a-z]/.test(password)) {
    return "Password must contain at least one lowercase letter";
  }

  if (!/[0-9]/.test(password)) {
    return "Password must contain at least one number";
  }

  if (!/[^A-Za-z0-9]/.test(password)) {
    return "Password must contain at least one special character";
  }

  if (COMMON_PASSWORDS.has(password)) {
    return "This password is too common. Please choose another password";
  }

  return null;
};

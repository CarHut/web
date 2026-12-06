/*
 * Client-side checks that mirror the backend's registration rules
 * (RegistrationService), so most mistakes are shown before the form is sent.
 */

const EMAIL_LOCAL = /^[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+(\.[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+)*$/
const EMAIL_DOMAIN = /^([A-Za-z0-9]([A-Za-z0-9-]*[A-Za-z0-9])?\.)+[A-Za-z]{2,}$/

export const isValidEmail = (email: string): boolean => {
  if (email.length === 0 || email.length > 254) {
    return false
  }
  const at = email.lastIndexOf('@')
  if (at <= 0 || at !== email.indexOf('@') || at === email.length - 1) {
    return false
  }
  const local = email.slice(0, at)
  return local.length <= 64 && EMAIL_LOCAL.test(local) && EMAIL_DOMAIN.test(email.slice(at + 1))
}

export interface PasswordCheck {
  label: string
  ok: boolean
}

/** The password rules, each with whether the password meets it (for a live checklist). */
export const passwordChecks = (password: string): PasswordCheck[] => [
  { label: 'At least 8 characters', ok: password.length >= 8 },
  { label: 'An upper case letter', ok: /\p{Lu}/u.test(password) },
  { label: 'A lower case letter', ok: /\p{Ll}/u.test(password) },
  { label: 'A digit', ok: /\p{Nd}/u.test(password) },
  { label: 'A special character', ok: /[^\p{L}\p{Nd}]/u.test(password) },
]

export const passwordError = (password: string): string | null => {
  if (!password) {
    return 'Enter a password.'
  }
  return passwordChecks(password).every((c) => c.ok)
    ? null
    : 'Use at least 8 characters with an upper case letter, a lower case letter, a digit and a special character.'
}

export interface RegistrationForm {
  firstName: string
  surname: string
  username: string
  email: string
  password: string
  repeatedPassword: string
}

export type RegistrationErrors = Partial<Record<keyof RegistrationForm, string>>

export const validateRegistration = (form: RegistrationForm): RegistrationErrors => {
  const errors: RegistrationErrors = {}
  if (form.firstName.trim().length < 2) {
    errors.firstName = 'Enter at least 2 characters.'
  }
  if (form.surname.trim().length < 2) {
    errors.surname = 'Enter at least 2 characters.'
  }
  if (form.username.trim().length < 5) {
    errors.username = 'Use at least 5 characters.'
  } else if (/\s/.test(form.username)) {
    errors.username = 'Spaces are not allowed.'
  }
  if (!isValidEmail(form.email.trim())) {
    errors.email = 'Enter a valid e-mail address, e.g. name@example.com.'
  }
  const pwd = passwordError(form.password)
  if (pwd) {
    errors.password = pwd
  }
  if (!form.repeatedPassword) {
    errors.repeatedPassword = 'Repeat the password.'
  } else if (form.repeatedPassword !== form.password) {
    errors.repeatedPassword = 'The passwords do not match.'
  }
  return errors
}

/**
 * Contact details and EmailJS settings for the brief form.
 *
 * EmailJS template variables used by the form:
 *   {{from_name}}, {{from_email}}, {{subject}}, {{message}}, {{to_email}}
 *
 * EmailJS public keys are client-side by design, so the key below is not a
 * secret. The EmailJS dashboard must restrict allowed origins to the
 * production domain; without that, any site can send mail through this account.
 */

export const contactConfig = {
  /** Email address shown on the contact page */
  email: "misbahsakin1@gmail.com",

  /** Email address that receives brief-form submissions */
  formRecipientEmail: "misbahsakin1@gmail.com",
};

/** EmailJS service, template and public key from the EmailJS dashboard */
export const emailJsConfig = {
  serviceId: "service_918yb0u",
  templateId: "template_kh2qwfu",
  publicKey: "x-j2bnlJjKZrJ4TB-",
};

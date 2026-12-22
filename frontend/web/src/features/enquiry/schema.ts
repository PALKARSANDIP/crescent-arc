import { object, string, type InferType } from "yup";

const phone = /^\+?[0-9][0-9\s-]{7,15}$/;
const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Field rules. The message keys point into close.form.errors in the messages file.
export const enquirySchema = object({
  name: string().trim().required("name").max(80, "name"),
  contact: string()
    .trim()
    .required("contact")
    .test("contact", "contact", (v) => !!v && (phone.test(v) || email.test(v))),
  space: string().oneOf(["home", "office", "villa"], "space").required("space"),
  note: string().trim().max(800, "note").default(""),
});

export type Enquiry = InferType<typeof enquirySchema>;

/** Strips control characters before anything leaves the page. */
export function sanitize(input: Enquiry): Enquiry {
  const clean = (s: string) => s.replace(/[\u0000-\u001f\u007f]/g, " ").trim();
  return { name: clean(input.name), contact: clean(input.contact), space: input.space, note: clean(input.note ?? "") };
}

export function whatsappLink(number: string, e: Enquiry): string {
  const text = `Hello Crescent Arc. ${e.name}, ${e.space}. ${e.note} (${e.contact})`.trim();
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}

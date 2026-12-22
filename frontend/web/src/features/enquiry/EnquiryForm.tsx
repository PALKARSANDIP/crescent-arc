"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { site } from "@/config/site";
import type { ValidationError } from "yup";
import { Arrow } from "@/components/shared/Arrow";

type Status = "idle" | "sending" | "concept" | "opened";
const FIELDS = ["name", "contact", "space", "note"] as const;

// Errors appear only after the visitor has left a field or tried to send, and the
// programmatic state (aria-invalid, aria-describedby) follows the visual one.
export type FormCopy = Record<
  "name" | "contact" | "contactHint" | "space" | "spaceChoose" | "spaceHome" | "spaceOffice" | "spaceVilla" | "note" | "notePlaceholder" | "submit" | "sending" | "concept" | "opened",
  string
> & { errors: Record<"name" | "contact" | "space" | "note", string> };

// Yup and the rules load the first time the visitor touches the form, not with the page.
const loadSchema = () => import("./schema");

export function EnquiryForm({ copy }: { copy: FormCopy }) {
  const t = (k: string): string => (k.startsWith("errors.") ? copy.errors[k.slice(7) as keyof FormCopy["errors"]] : (copy[k as keyof FormCopy] as string));
  const form = useRef<HTMLFormElement>(null);
  const [status, setStatus] = useState<Status>("idle");

  const setInvalid = (el: HTMLElement, invalid: boolean) => {
    const errorId = el.dataset.error!;
    el.setAttribute("aria-invalid", invalid ? "true" : "false");
    if (invalid) el.setAttribute("aria-describedby", [el.dataset.hint, errorId].filter(Boolean).join(" "));
    else if (el.dataset.hint) el.setAttribute("aria-describedby", el.dataset.hint);
    else el.removeAttribute("aria-describedby");
  };

  const checkField = async (el: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement) => {
    const { enquirySchema } = await loadSchema();
    try {
      await enquirySchema.validateAt(el.name, { [el.name]: el.value });
      setInvalid(el, false);
    } catch {
      setInvalid(el, true);
    }
  };

  useEffect(() => {
    const f = form.current!;
    const warm = () => void loadSchema();
    f.addEventListener("focusin", warm, { once: true });
    f.querySelectorAll<HTMLElement>("[data-error]").forEach((el) => setInvalid(el, false));
    const onBlur = (e: FocusEvent) => {
      const el = e.target as HTMLInputElement;
      if (el.dataset?.error && el.value !== "") checkField(el);
    };
    const onInput = (e: Event) => {
      const el = e.target as HTMLInputElement;
      if (el.getAttribute("aria-invalid") === "true") checkField(el);
    };
    f.addEventListener("blur", onBlur, true);
    f.addEventListener("input", onInput);
    return () => {
      f.removeEventListener("blur", onBlur, true);
      f.removeEventListener("input", onInput);
    };
  }, []);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (status === "sending") return;
    const f = e.currentTarget;
    const values = Object.fromEntries(new FormData(f)) as Record<string, string>;
    const { enquirySchema, sanitize, whatsappLink } = await loadSchema();
    try {
      const data = sanitize(await enquirySchema.validate(values, { abortEarly: false }));
      FIELDS.forEach((n) => setInvalid(f.elements.namedItem(n) as HTMLElement, false));
      setStatus("sending");
      if (site.contact.whatsapp) {
        window.open(whatsappLink(site.contact.whatsapp, data), "_blank", "noopener");
        setStatus("opened");
      } else {
        setStatus("concept");
      }
    } catch (err) {
      if ((err as Error).name !== "ValidationError") throw err;
      const failed = new Set((err as ValidationError).inner.map((i) => i.path));
      let first: HTMLElement | null = null;
      for (const n of FIELDS) {
        const el = f.elements.namedItem(n) as HTMLElement;
        setInvalid(el, failed.has(n));
        if (failed.has(n) && !first) first = el;
      }
      first?.focus();
      setStatus("idle");
    }
  }

  return (
    <form ref={form} noValidate onSubmit={onSubmit} className="flex flex-col gap-8">
      <div className="grid gap-8 sm:grid-cols-2">
        <div className="field">
          <label htmlFor="enq-name">{t("name")}</label>
          <input id="enq-name" name="name" autoComplete="name" required maxLength={80} data-error="enq-name-error" />
          <p id="enq-name-error" className="error">{t("errors.name")}</p>
        </div>
        <div className="field">
          <label htmlFor="enq-contact">{t("contact")}</label>
          <input
            id="enq-contact"
            name="contact"
            autoComplete="tel"
            inputMode="text"
            required
            maxLength={120}
            data-error="enq-contact-error"
            data-hint="enq-contact-hint"
          />
          <p id="enq-contact-hint" className="mt-2 text-sm text-vein-soft">{t("contactHint")}</p>
          <p id="enq-contact-error" className="error">{t("errors.contact")}</p>
        </div>
      </div>
      <div className="field">
        <label htmlFor="enq-space">{t("space")}</label>
        <select id="enq-space" name="space" required defaultValue="" data-error="enq-space-error">
          <option value="" disabled>
            {t("spaceChoose")}
          </option>
          <option value="home">{t("spaceHome")}</option>
          <option value="office">{t("spaceOffice")}</option>
          <option value="villa">{t("spaceVilla")}</option>
        </select>
        <p id="enq-space-error" className="error">{t("errors.space")}</p>
      </div>
      <div className="field">
        <label htmlFor="enq-note">{t("note")}</label>
        <textarea id="enq-note" name="note" rows={3} maxLength={800} placeholder={t("notePlaceholder")} data-error="enq-note-error" />
        <p id="enq-note-error" className="error">{t("errors.note")}</p>
      </div>
      <div className="flex flex-col items-start gap-5">
        <button type="submit" className="btn" aria-disabled={status === "sending"}>
          {status === "sending" ? t("sending") : t("submit")}
          <Arrow />
        </button>
        <p role="status" aria-live="polite" className="min-h-[1.6em] max-w-[52ch] text-vein">
          {status === "concept" ? t("concept") : status === "opened" ? t("opened") : ""}
        </p>
      </div>
    </form>
  );
}

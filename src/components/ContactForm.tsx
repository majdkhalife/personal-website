import { useForm, ValidationError } from "@formspree/react";

const field =
  "w-full border border-line-strong bg-surface px-3 py-2.5 text-[15px] text-ink placeholder:text-muted focus:border-ink";

export function ContactForm() {
  const [state, handleSubmit] = useForm("mkgzbapy");

  if (state.succeeded) {
    return (
      <p role="status" className="border border-ink bg-surface p-6 text-[16px]">
        Thanks for reaching out. I'll get back to you soon.
      </p>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4 border border-ink bg-surface p-6">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="name" className="font-mono text-[12px] uppercase text-muted">Name</label>
        <input id="name" name="name" type="text" required autoComplete="name" className={field} />
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="email" className="font-mono text-[12px] uppercase text-muted">Email</label>
        <input id="email" name="email" type="email" required autoComplete="email" placeholder="you@example.com" className={field} />
        <ValidationError prefix="Email" field="email" errors={state.errors} className="text-[14px] text-change" />
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="message" className="font-mono text-[12px] uppercase text-muted">Message</label>
        <textarea id="message" name="message" required rows={5} className={field} />
        <ValidationError prefix="Message" field="message" errors={state.errors} className="text-[14px] text-change" />
      </div>
      <button
        type="submit"
        disabled={state.submitting}
        className="min-h-11 self-start bg-accent px-5 text-[15px] font-semibold text-white hover:bg-accent-ink disabled:opacity-60"
      >
        {state.submitting ? "Sending…" : "Send message"}
      </button>
    </form>
  );
}

// A translated sentence with {email} in it. The address is shown as one unbroken,
// left-to-right piece (so it doesn't wrap at "-" or flip inside an Arabic sentence).
export function WithEmail({ text, email }: { text: string; email: string }) {
  const [before, after = ""] = text.split("{email}");
  return (
    <>
      {before}
      <bdi dir="ltr" className="inline-block max-w-full align-bottom font-semibold break-all text-ink">
        {email}
      </bdi>
      {after}
    </>
  );
}

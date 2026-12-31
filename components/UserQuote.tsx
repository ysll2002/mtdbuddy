// A real review from the first person to file through MTD Buddy, sent by email
// on 31 December 2026. They agreed to first name only and were shown this exact
// wording. Do not edit it, add details about their tax, or keep it up if they
// ask for it to come down (E-261230-01).
export default function UserQuote({ className = '' }: { className?: string }) {
  return (
    <figure lang="en" dir="ltr" className={`max-w-2xl mx-auto px-4 sm:px-6 text-center ${className}`}>
      <blockquote style={{ fontFamily: 'var(--font-display), Playfair Display, Georgia, serif', fontSize: 'clamp(1.2rem, 3vw, 1.5rem)', lineHeight: 1.45, color: '#1C1208' }}>
        &ldquo;MTD Buddy is everything I was looking for. Simple, easy to use and completely free - no brainer!&rdquo;
      </blockquote>
      <figcaption className="mt-3 text-sm" style={{ color: '#6B6256' }}>Robert, sole trader</figcaption>
    </figure>
  );
}

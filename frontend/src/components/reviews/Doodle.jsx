// Pen drawings for the pages of the slam book, in the colour of the writer's ink.
const DRAWINGS = {
  maths: (
    <>
      <path d="M14 98 L14 22 L92 98 Z" />
      <path d="M30 82 L30 60 L53 82 Z" />
      <path d="M14 38h6M14 52h6M14 66h6M14 80h6" />
      <path d="M66 30c7 0 10 22 19 22M87 30c-8 3-13 19-22 22M95 17c5-5 10 1 6 6l-7 8h11" />
    </>
  ),
  physics: (
    <>
      <ellipse cx="60" cy="60" rx="50" ry="19" />
      <ellipse cx="60" cy="60" rx="50" ry="19" transform="rotate(60 60 60)" />
      <ellipse cx="60" cy="60" rx="50" ry="19" transform="rotate(120 60 60)" />
      <circle cx="60" cy="60" r="6" fill="currentColor" />
      <circle cx="109" cy="57" r="3.5" fill="currentColor" />
      <circle cx="37" cy="17" r="3.5" fill="currentColor" />
    </>
  ),
  chemistry: (
    <>
      <path d="M47 14h26M51 14v32L22 96c-4 7 0 13 8 13h60c8 0 12-6 8-13L69 46V14" />
      <path d="M36 76c10-6 18 5 28 0s14-3 20 0" />
      <circle cx="52" cy="92" r="4" />
      <circle cx="68" cy="88" r="3" />
      <circle cx="60" cy="62" r="2.5" />
      <path d="M84 28c4-6 10-4 10 1M92 12c3-4 8-3 8 1" />
    </>
  ),
  book: (
    <>
      <path d="M60 34C48 22 28 22 10 28v62c18-6 38-6 50 6 12-12 32-12 50-6V28c-18-6-38-6-50 6Z" />
      <path d="M60 34v62M22 44c9-2 18-1 26 3M22 58c9-2 18-1 26 3M72 47c8-4 17-5 26-3M72 61c8-4 17-5 26-3" />
    </>
  ),
  clock: (
    <>
      <circle cx="60" cy="64" r="40" />
      <path d="M60 40v24l16 10M28 24 14 38M92 24l14 14M34 98l-8 10M86 98l8 10M60 24v-8M52 14h16" />
    </>
  ),
  plane: (
    <>
      <path d="M112 14 8 56l34 14 12 36 16-24 28 14Z" />
      <path d="M112 14 42 70M112 14 70 82" />
      <path d="M10 86c6-3 10 0 14 4M6 102c10-4 16 0 22 6" strokeDasharray="5 7" />
    </>
  ),
  sun: (
    <>
      <circle cx="60" cy="60" r="25" />
      <path d="M50 64c4 9 16 9 20 0M51 54v1M69 54v1" />
      <path d="M60 10v14M60 96v14M10 60h14M96 60h14M25 25l10 10M85 85l10 10M95 25 85 35M35 85 25 95" />
    </>
  ),
};

export default function Doodle({ name, className }) {
  return (
    <svg className={className} viewBox="0 0 120 120" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {DRAWINGS[name] || DRAWINGS.book}
    </svg>
  );
}

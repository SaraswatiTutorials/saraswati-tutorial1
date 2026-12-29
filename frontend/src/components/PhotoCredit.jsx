// Who took a photo and its licence, for photos whose licence asks for it. Shows nothing when
// the photo needs no credit.
export default function PhotoCredit({ credit, className = "" }) {
  if (!credit) return null;
  const link = (href, text) => <a href={href} target="_blank" rel="noopener noreferrer" className="!underline underline-offset-2">{text}</a>;
  return <small className={`block text-[13px] leading-relaxed ${className}`}>Photo: {link(credit.page, credit.by)}, {link(credit.terms, credit.licence)}, cropped</small>;
}

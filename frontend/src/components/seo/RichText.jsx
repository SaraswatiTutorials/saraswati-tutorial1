import { Link } from "react-router-dom";

const LINK = /\[([^\]]+)\]\(([^)\s]+)\)/g;

// Text with [label](/path) links: site paths become router links, full URLs plain links.
export default function RichText({ text, linkClassName = "font-bold text-blue-600 underline-offset-4 hover:underline dark:text-blue-400" }) {
  const parts = [];
  let last = 0;
  for (const match of text.matchAll(LINK)) {
    if (match.index > last) parts.push(text.slice(last, match.index));
    const [, label, href] = match;
    parts.push(
      href.startsWith("/") ? (
        <Link key={match.index} to={href} className={linkClassName}>{label}</Link>
      ) : (
        <a key={match.index} href={href} className={linkClassName}>{label}</a>
      )
    );
    last = match.index + match[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return <>{parts}</>;
}

// The same text without the link markup (for llms.txt and meta tags)
export const plainText = (text) => text.replace(LINK, "$1");

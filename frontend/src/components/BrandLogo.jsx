// Site logo: logo.png in light mode, dark_theme_logo.jpeg in dark mode.
// Only the visible one is downloaded (lazy images that are display:none don't load).
// Both files are square; width and height only reserve the space, the class sets the size.

const showFallback = (e) => {
  e.currentTarget.src = "https://placehold.co/100x100?text=ST";
};

export default function BrandLogo({ className = "", alt = "Saraswati Tutorials" }) {
  return (
    <>
      <img src="/logo.png" alt={alt} width="48" height="48" loading="lazy" decoding="async" className={`${className} dark:hidden`} onError={showFallback} />
      <img src="/dark_theme_logo.jpeg" alt={alt} width="48" height="48" loading="lazy" decoding="async" className={`${className} hidden dark:block`} onError={showFallback} />
    </>
  );
}

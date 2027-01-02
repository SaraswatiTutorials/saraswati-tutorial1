import PhotoCredit from "./PhotoCredit";

// The last line of a page: who took its photos, for the ones whose licence asks for a credit.
// photos: the page's photos; the ones without a credit are left out.
export default function PagePhotoCredits({ photos }) {
  const credits = photos.map((photo) => photo?.credit).filter(Boolean);
  if (!credits.length) return null;
  return (
    <div className="mx-auto max-w-6xl px-5 py-5 text-center">
      {credits.map((credit) => <PhotoCredit key={credit.page} credit={credit} />)}
    </div>
  );
}

import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Box } from "lucide-react";
import SiteHeader from "../components/SiteHeader";
import SiteFooter from "../components/SiteFooter";
import Seo from "../components/seo/Seo";
import RichText from "../components/seo/RichText";
import CityModel from "../components/areas/CityModel";
import { LOCAL_NAMES } from "../components/areas/names";
import { SHARE_PHOTO, AREA_PHOTOS, placeOf } from "../components/areas/photos";
import { MAP_CITIES } from "../components/about/serviceAreas";
import { CONTENT_UPDATED, LINK_PAGES, SEO_PAGES } from "../seo/content";
import { AREAS_PATH } from "../seo/routes";
import { absoluteUrl, breadcrumbSchema, itemListSchema, organizationSchema, serviceSchema, webPageSchema } from "../seo/site";
import { trackEvent } from "../utils/analytics";
import "../styles/areas.css";

// Areas We Serve: a 3D model of the city you can turn, then a photo card for
// every area. The page's text stays in seo/content.js, as one of the tuition pages.
const page = SEO_PAGES[AREAS_PATH];
const bangalore = MAP_CITIES[0];
const zones = page.sections.filter((section) => section.links);
const others = page.sections.find((section) => section.heading === "Other areas");
const steps = page.sections.find((section) => section.list);

// Structured data: the page, home tuition in every area we serve, and the list of area pages
const areaPages = bangalore.areas.filter((area) => area.to && SEO_PAGES[area.to]);
const schema = [
  organizationSchema(),
  breadcrumbSchema(page.crumbs),
  webPageSchema({ type: "CollectionPage", path: page.path, name: page.title, description: page.description, dateModified: page.updated || CONTENT_UPDATED, image: absoluteUrl(SHARE_PHOTO) }),
  serviceSchema({ name: "Home tuition across Bangalore", description: page.description, path: page.path, serviceType: "Home tuition", areas: bangalore.areas.map((area) => area.name) }),
  itemListSchema("Home tuition by area in Bangalore", areaPages.map((area) => ({ name: `Home tuition in ${area.name}`, path: area.to }))),
];

function Block({ path, onShow }) {
  const area = bangalore.areas.find((item) => item.to === path);
  const target = SEO_PAGES[path];
  const localities = target.glance.find((fact) => fact.label === "Localities").value;
  return (
    <li className={`nc-block${area.busy ? " is-busy" : ""}`}>
      <figure><img src={placeOf(area.name)} width="960" height="720" alt={AREA_PHOTOS[area.name].alt} loading="lazy" decoding="async" /></figure>
      <div className="nc-block-text">
        <p lang="kn">{LOCAL_NAMES[area.name]}</p>
        <h3><Link to={path}>{area.name}</Link></h3>
        <p className="nc-block-places">{localities}</p>
        <button type="button" onClick={() => onShow(area.id)}><Box aria-hidden="true" /> See it on the model</button>
      </div>
    </li>
  );
}

export default function AreasPage() {
  const [show, setShow] = useState(null);
  const open = (id) => setShow({ id });
  return (
    <div className="nc min-h-screen">
      <SiteHeader city="Bangalore" />
      <main data-own-colors>
        <Seo title={page.title} description={page.description} path={page.path} image={absoluteUrl(SHARE_PHOTO)} schema={schema} />
        <CityModel show={show}>
          <h1>{page.h1}</h1>
        </CityModel>

        <section className="nc-wrap nc-intro">
          {page.intro.map((text) => <p key={text}>{text}</p>)}
          <dl>
            {page.glance.map((fact) => <div key={fact.label}><dt>{fact.label}</dt><dd>{fact.value}</dd></div>)}
          </dl>
        </section>

        {zones.map((zone) => (
          <section key={zone.heading} className="nc-wrap nc-zone">
            <h2>{zone.heading}</h2>
            <ul className={`nc-blocks is-${zone.links.length}`}>
              {zone.links.map((path) => <Block key={path} path={path} onShow={open} />)}
            </ul>
          </section>
        ))}

        <section className="nc-others">
          <div className="nc-wrap">
            <h2>{others.heading}</h2>
            {others.paragraphs.map((text) => <p key={text}><RichText text={text} /></p>)}
            <ul>
              {bangalore.areas.filter((area) => area.also).map((area) => (
                <li key={area.id}>
                  <button type="button" onClick={() => open(area.id)}><span lang="kn">{LOCAL_NAMES[area.name]}</span><b>{area.name}</b></button>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="nc-wrap nc-how">
          <h2>{steps.heading}</h2>
          <ol>
            {steps.list.map((text) => <li key={text}><RichText text={text} /></li>)}
          </ol>
          <Link to="/parent-enquiry" className="nc-button" onClick={() => trackEvent("book_demo")}>Request a tutor near you</Link>
        </section>

        <nav className="nc-wrap nc-related" aria-label="Related pages">
          {page.related.map((path) => LINK_PAGES[path] && (
            <Link key={path} to={path}><b>{LINK_PAGES[path].linkLabel}</b><ArrowRight aria-hidden="true" /></Link>
          ))}
        </nav>

        <details className="nc-wrap nc-credits">
          <summary>Photo credits</summary>
          <ul>
            {Object.entries(AREA_PHOTOS).map(([name, { title, by, licence, page: source, terms }]) => (
              <li key={name}>{name}: <a href={source} target="_blank" rel="noopener noreferrer">{title}</a> by {by}, Wikimedia Commons, {terms ? <a href={terms} target="_blank" rel="noopener noreferrer license">{licence}</a> : licence}. Cropped.</li>
            ))}
          </ul>
        </details>
      </main>
      <SiteFooter city="Bangalore" />
    </div>
  );
}

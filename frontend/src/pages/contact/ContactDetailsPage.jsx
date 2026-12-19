import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import qrcode from "qrcode-generator";
import { Contact, Mail, Phone, Volume2, VolumeX } from "lucide-react";
import WhatsAppIcon from "../../components/WhatsAppIcon";
import Led from "../../components/contact/Led";
import { CallLink, ContactShell, ContactText, CopyButton, WhatsAppLink } from "../../components/contact/shared";
import { CITY_CONTACTS, CONTACT_PAGES } from "../../seo/contact";
import { SITE_NAME } from "../../seo/site";
import "../../styles/contact/booth.css";

// Contact Details: an STD ISD PCO phone booth. The keys of the telephone pick who to talk to,
// as on a helpline ("press 1 for Bangalore"), and its display dials the number. Below it, a
// page of the telephone directory has every number and email without any pressing.

const page = CONTACT_PAGES["/contact-details"];
const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "*", "0", "#"];
const KEY_NAMES = { "*": "Star", "#": "Hash" };
const cityOf = (line) => CITY_CONTACTS.find((city) => city.id === line.city);
const shortNumber = (phone) => phone.label.replace("+91 ", "");
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// The two tones every telephone key makes
const ROWS = [697, 770, 852, 941];
const COLS = [1209, 1336, 1477];
function useTones() {
  const audio = useRef(null);
  const [on, setOn] = useState(false);
  useEffect(() => () => { audio.current?.close(); audio.current = null; }, []);
  const toggle = () => {
    if (!on && !audio.current) {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) return;
      audio.current = new Context();
    }
    audio.current?.resume();
    setOn(!on);
  };
  const play = useCallback((key) => {
    const place = KEYS.indexOf(key);
    if (!on || !audio.current || place < 0) return;
    const { currentTime, destination } = audio.current;
    const volume = audio.current.createGain();
    volume.gain.setValueAtTime(0.06, currentTime);
    volume.gain.exponentialRampToValueAtTime(0.0001, currentTime + 0.14);
    volume.connect(destination);
    [ROWS[Math.floor(place / 3)], COLS[place % 3]].forEach((pitch) => {
      const tone = audio.current.createOscillator();
      tone.frequency.value = pitch;
      tone.connect(volume);
      tone.start(currentTime);
      tone.stop(currentTime + 0.15);
    });
  }, [on]);
  return { on, toggle, play };
}

function Handset() {
  return (
    <svg className="pc-handset" viewBox="0 0 320 78" aria-hidden="true">
      <path className="pc-handset-body" d="M14 62c-8-2-11-9-10-19C7 18 40 8 160 8s153 10 156 35c1 10-2 17-10 19l-42 8c-9 2-15-3-16-12l-1-11c-1-6-5-8-11-9-40-5-112-5-152 0-6 1-10 3-11 9l-1 11c-1 9-7 14-16 12z" />
      <path className="pc-handset-shine" d="M30 30c18-9 62-13 130-13s112 4 130 13" />
      <path className="pc-handset-holes" d="M34 52h0M46 50h0M40 43h0M274 50h0M286 52h0M280 43h0" />
    </svg>
  );
}

function Booth() {
  const [chosen, setChosen] = useState("1");
  const [typed, setTyped] = useState(99); // how many digits the display shows
  const [wrong, setWrong] = useState(null); // a key with nobody behind it
  const [down, setDown] = useState(null); // the key going down
  const tones = useTones();
  const timers = useRef({});

  const line = page.lines.find((item) => item.key === chosen);
  const city = cityOf(line);
  const number = city ? shortNumber(city.phone) : "";
  const dialling = !wrong && typed < number.length;

  const stop = useCallback(() => {
    clearInterval(timers.current.dial);
    clearTimeout(timers.current.up);
    setDown(null);
  }, []);
  // Dials a number: one digit after another on the display, each with its key
  const dial = useCallback((text, play) => {
    stop();
    if (!text || calm()) { setTyped(99); return; }
    let count = 0;
    setTyped(0);
    timers.current.dial = setInterval(() => {
      const digit = text[count];
      count += 1;
      setTyped(count);
      setDown(/\d/.test(digit) ? digit : null);
      if (/\d/.test(digit)) play?.(digit);
      if (count >= text.length) {
        clearInterval(timers.current.dial);
        timers.current.up = setTimeout(() => setDown(null), 160);
      }
    }, 115);
  }, [stop]);
  // The phone dials Bangalore once by itself, when the page opens
  useEffect(() => {
    dial(shortNumber(CITY_CONTACTS[0].phone));
    return stop;
  }, [dial, stop]);

  const press = (key) => {
    tones.play(key);
    const next = page.lines.find((item) => item.key === key);
    if (!next) { stop(); setWrong(key); return; }
    setWrong(null);
    setChosen(key);
    dial(next.city ? shortNumber(cityOf(next).phone) : "", tones.play);
  };
  // The number keys of a keyboard work too, while the telephone is in use
  const onKeyDown = (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey || !KEYS.includes(event.key)) return;
    event.preventDefault();
    press(event.key);
  };

  const first = wrong ? `NO LINE ON ${(KEY_NAMES[wrong] || wrong).toUpperCase()}` : line.led;
  const second = wrong ? "PRESS 1 TO 7" : city ? `${number.slice(0, typed)}${dialling ? "_" : ""}` : line.led2;

  return (
    <div className="pc-booth">
      <div className={`pc-phone${dialling ? " is-dialling" : ""}`} role="group" aria-label="Telephone. Press a number from 1 to 7" onKeyDown={onKeyDown}>
        <Handset />
        <div className="pc-screen"><Led first={first} second={second} /></div>
        <div className="pc-keys">
          {KEYS.map((key) => {
            const target = page.lines.find((item) => item.key === key);
            const look = `pc-key${target ? " has-line" : ""}${!wrong && key === chosen ? " is-chosen" : ""}${key === down ? " is-down" : ""}`;
            return <button key={key} type="button" className={look} aria-label={target ? `${key}, ${target.title}` : KEY_NAMES[key] || key} onClick={() => press(key)}>{key}</button>;
          })}
        </div>
        <button type="button" className="pc-sound" aria-pressed={tones.on} onClick={tones.toggle}>
          {tones.on ? <Volume2 aria-hidden="true" /> : <VolumeX aria-hidden="true" />} Key sounds {tones.on ? "on" : "off"}
        </button>
      </div>

      <div className="pc-rates">
        <h2>Who do you want to talk to?</h2>
        <ol>
          {page.lines.map((item) => {
            const open = item.key === chosen;
            const place = cityOf(item);
            return (
              <li key={item.key} className={open ? "is-open" : undefined}>
                <button type="button" aria-expanded={open} aria-controls={`pc-line-${item.key}`} onClick={() => press(item.key)}>
                  <b>{item.key}</b>
                  <span><strong>{item.title}</strong><small>{item.text}</small></span>
                </button>
                <div id={`pc-line-${item.key}`} className="pc-answer" hidden={!open}>
                  {place && (
                    <>
                      <p className="pc-number">{place.phone.label}</p>
                      <div className="pc-actions">
                        <CallLink phone={place.phone} className="pc-button"><Phone aria-hidden="true" /> Call</CallLink>
                        <WhatsAppLink href={place.whatsapp} className="pc-button is-green"><WhatsAppIcon /> WhatsApp</WhatsAppLink>
                        <CopyButton text={place.phone.label} className="pc-button is-plain" label={`Copy ${place.phone.label}`} />
                      </div>
                    </>
                  )}
                  {item.email && CITY_CONTACTS.map((entry) => (
                    <p key={entry.id} className="pc-mail"><span>{entry.name}</span><a href={`mailto:${entry.email}`}>{entry.email}</a></p>
                  ))}
                  {item.to && (
                    <>
                      <p className="pc-say">{item.say}</p>
                      <div className="pc-actions"><Link to={item.to} className="pc-button">{item.action}</Link></div>
                    </>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}

// A code for a phone's camera
function Qr({ text, label }) {
  const { size, path } = useMemo(() => {
    const code = qrcode(0, "M");
    code.addData(text);
    code.make();
    const count = code.getModuleCount();
    let squares = "";
    for (let y = 0; y < count; y += 1) for (let x = 0; x < count; x += 1) if (code.isDark(y, x)) squares += `M${x} ${y}h1v1h-1z`;
    return { size: count, path: squares };
  }, [text]);
  return (
    <svg className="pc-qr" viewBox={`-3 -3 ${size + 6} ${size + 6}`} role="img" aria-label={label} shapeRendering="crispEdges">
      <rect x="-3" y="-3" width={size + 6} height={size + 6} fill="#fff" />
      <path d={path} fill="#000" />
    </svg>
  );
}

// Saves the number as a contact on the visitor's phone or computer
function saveContact(city) {
  const phones = [city.phone, city.more].filter(Boolean).map((phone) => `TEL;TYPE=WORK,VOICE:${phone.tel}`);
  const card = ["BEGIN:VCARD", "VERSION:3.0", `N:;${SITE_NAME} ${city.name};;;`, `FN:${SITE_NAME} ${city.name}`, `ORG:${SITE_NAME}`, ...phones, `EMAIL;TYPE=WORK:${city.email}`, `URL:${city.site.href}`, "END:VCARD"].join("\r\n");
  const url = URL.createObjectURL(new Blob([card], { type: "text/vcard;charset=utf-8" }));
  const link = Object.assign(document.createElement("a"), { href: url, download: `Saraswati-Tutorials-${city.name}.vcf` });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

function Entry({ city }) {
  const rows = [
    { name: "Phone", value: <CallLink phone={city.phone} />, copy: city.phone.label },
    city.more && { name: "Second phone", value: <CallLink phone={city.more} />, copy: city.more.label },
    { name: "WhatsApp", value: <WhatsAppLink href={city.whatsapp}>{city.phone.label}</WhatsAppLink>, copy: city.phone.label },
    { name: "Email", value: <a href={`mailto:${city.email}`}>{city.email}</a>, copy: city.email },
    { name: "Website", value: <a href={city.site.href}>{city.site.label}</a>, copy: city.site.href },
  ].filter(Boolean);
  return (
    <article className="pc-entry" id={city.id}>
      <header>
        <h3>{city.name}</h3>
        <span lang={city.local.lang}>{city.local.text}</span>
      </header>
      <dl>
        {rows.map((row) => (
          <div key={row.name}>
            <dt>{row.name}</dt>
            <dd>{row.value} <CopyButton text={row.copy} className="pc-copy" label={`Copy the ${city.name} ${row.name.toLowerCase()}`} /></dd>
          </div>
        ))}
      </dl>
      <footer>
        <figure>
          <Qr text={city.whatsapp} label={`QR code that opens WhatsApp with ${SITE_NAME} in ${city.name}`} />
          <figcaption>On a computer? Scan this with your phone to open WhatsApp.</figcaption>
        </figure>
        <button type="button" className="pc-button is-dark" onClick={() => saveContact(city)}><Contact aria-hidden="true" /> Save to contacts</button>
      </footer>
    </article>
  );
}

export default function ContactDetailsPage() {
  const [bangalore, mumbai] = CITY_CONTACTS;
  return (
    <ContactShell page={page} look="pc">
      <section className="pc-wall">
        <div className="pc-wrap">
          <div className="pc-sign">
            <p className="pc-std" aria-hidden="true"><span>STD</span><span>ISD</span><span>PCO</span></p>
            <h1>{page.h1}</h1>
            <p className="pc-strap">{page.intro}</p>
          </div>
          <div className="pc-quick">
            <CallLink phone={bangalore.phone} className="pc-button"><Phone aria-hidden="true" /> Call {shortNumber(bangalore.phone)}</CallLink>
            <WhatsAppLink href={bangalore.whatsapp} className="pc-button is-green"><WhatsAppIcon /> WhatsApp</WhatsAppLink>
          </div>
          <Booth />
        </div>
      </section>

      <section className="pc-directory">
        <div className="pc-wrap">
          <div className="pc-guide" aria-hidden="true"><span>{bangalore.name}</span><span>{mumbai.name}</span></div>
          <header className="pc-directory-head">
            <h2>{page.directory.heading}</h2>
            <p>{page.directory.text}</p>
          </header>
          <div className="pc-entries">{CITY_CONTACTS.map((city) => <Entry key={city.id} city={city} />)}</div>
        </div>
      </section>

      <section className="pc-wrap pc-ready">
        <header>
          <h2>{page.ready.heading}</h2>
          <p>{page.ready.text}</p>
          <Link to="/parent-enquiry" className="pc-button">Or fill in the form</Link>
        </header>
        <ul>{page.ready.list.map((item) => <li key={item.title}><h3>{item.title}</h3><p>{item.text}</p></li>)}</ul>
      </section>

      <section className="pc-faqs">
        <div className="pc-wrap">
          <h2>Questions about contacting us</h2>
          <dl>{page.faqs.map((faq) => <div key={faq.q}><dt>{faq.q}</dt><dd><ContactText text={faq.a} linkClassName="pc-link" /></dd></div>)}</dl>
          <p className="pc-last"><Mail aria-hidden="true" /><span>Rather not call? <Link to="/general-enquiry" className="pc-link">Write your question instead</Link>.</span></p>
        </div>
      </section>
    </ContactShell>
  );
}

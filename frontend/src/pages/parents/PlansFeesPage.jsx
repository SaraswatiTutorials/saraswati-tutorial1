import { useState } from "react";
import { Link } from "react-router-dom";
import { Check } from "lucide-react";
import { EnquiryLink, ParentPhoto, ParentShell, RichText, otherParentPages, rupees } from "../../components/parents/shared";
import { BOARD_CHOICES, CLASS_CHOICES, PARENT_PAGES } from "../../seo/parents";
import { feeFrom } from "../../seo/fees";
import { PLANS } from "../../data/plansConfig";
import { TNC_CONFIG, computeFees } from "../../data/tncConfig";
import { calculateListPrice, calculatePlanPrice, getAvailableOptions, getEffectiveHourlyRate } from "../../pricing/feeEngine";
import "../../styles/parents/receipt.css";

// Plans & Fees: a shop counter. The fee calculator is a till: every choice prints a new
// receipt with the monthly fee from the fee engine (the same one as the enquiry form), the
// hourly rate, and what is paid once. Below, the three plans as price tags and a fee table.

const page = PARENT_PAGES["/plans-and-fees"];
const HOME = "Home Tuition / In-Person";
const ONLINE = "Online / One-to-One Tuition";
const PLAN_ORDER = ["foundation", "advance", "elite"].map((id) => PLANS.find((plan) => plan.id === id));
const SHORT = { foundation: "Foundation", advance: "Advance Growth", elite: "Elite Mentor" };
const GROUPS = [
  ["Classes 1 to 5", ["1", "2", "3", "4", "5"]],
  ["Classes 6 to 8", ["6", "7", "8"]],
  ["Classes 9 and 10", ["9", "10"]],
  ["Classes 11 and 12", ["11", "12"]],
  ["Degree", ["Degree Courses"]],
];
const TABLE_BOARDS = [["CBSE, ICSE, State Board, NIOS", "CBSE"], ["IGCSE", "IGCSE"], ["IB", "IB"]];
const hoursText = (hours) => `${hours} ${hours === 1 ? "hour" : "hours"}`;
const lowest = (grades, board, online) => Math.min(...grades.map((grade) => feeFrom(grade, board, online) ?? Infinity));

// The options a plan offers this class, and a schedule that is one of them
function settle(choice) {
  const options = getAvailableOptions(choice.plan, [{ classGrade: choice.grade, curriculum: choice.board }], choice.online ? ONLINE : HOME);
  if (!options.length) return null;
  const same = options.find((option) => option.days === choice.days && option.hours === choice.hours);
  const plan = PLANS.find((item) => item.id === choice.plan);
  const usual = options.find((option) => option.days === plan.defaultSchedule.days && option.hours === plan.defaultSchedule.hours);
  const pick = same || usual || options[0];
  return { ...choice, days: pick.days, hours: pick.hours, options };
}

function quoteOf(choice) {
  const mode = choice.online ? ONLINE : HOME;
  const price = calculatePlanPrice(choice.plan, choice.grade, choice.board, choice.days, choice.hours, mode);
  const list = choice.plan === "foundation" ? calculateListPrice(choice.grade, choice.board, choice.days, choice.hours, mode) : null;
  return { price, list: list && list !== price ? list : null, hourly: getEffectiveHourlyRate(price, choice.days, choice.hours), onboarding: computeFees(price).admissionFee };
}

function Till({ choice, setChoice }) {
  const degree = choice.grade === "Degree Courses";
  const board = degree ? "CBSE" : choice.board;
  const update = (change) => {
    const next = { ...choice, ...change };
    const settled = settle(next) || settle({ ...next, plan: "advance" });
    if (settled) setChoice(settled);
  };
  const planOpen = (planId) => getAvailableOptions(planId, [{ classGrade: choice.grade, curriculum: board }], choice.online ? ONLINE : HOME).length > 0;
  const offered = (days, hours) => choice.options.some((option) => option.days === days && option.hours === hours);
  const quote = quoteOf({ ...choice, board });
  const level = CLASS_CHOICES.find((item) => item.value === choice.grade);
  const receiptKey = [choice.plan, choice.grade, board, choice.online, choice.days, choice.hours].join("-");

  return (
    <section className="rc-till" aria-labelledby="rc-till-title">
      <div className="rc-wrap">
        <h2 id="rc-till-title" className="rc-heading">Work out the fee</h2>
        <p className="rc-lead">Each choice prints a new receipt. Choices a plan doesn't offer are greyed out.</p>
        <div className="rc-till-grid">
          <div className="rc-keys">
            <fieldset>
              <legend>Class</legend>
              <div className="rc-chips">
                {CLASS_CHOICES.map((item) => <label key={item.value} className="rc-key"><input type="radio" name="rc-class" checked={choice.grade === item.value} onChange={() => update({ grade: item.value })} /><span>{item.short}</span></label>)}
              </div>
            </fieldset>
            {!degree && (
              <fieldset>
                <legend>Board</legend>
                <div className="rc-chips">
                  {BOARD_CHOICES.map((item) => <label key={item.value} className="rc-key"><input type="radio" name="rc-board" checked={choice.board === item.value} onChange={() => update({ board: item.value })} /><span>{item.label}</span></label>)}
                </div>
              </fieldset>
            )}
            <fieldset>
              <legend>Where</legend>
              <div className="rc-chips">
                <label className="rc-key"><input type="radio" name="rc-where" checked={!choice.online} onChange={() => update({ online: false })} /><span>At home</span></label>
                <label className="rc-key"><input type="radio" name="rc-where" checked={choice.online} onChange={() => update({ online: true })} /><span>Online</span></label>
              </div>
            </fieldset>
            <fieldset>
              <legend>Plan</legend>
              <div className="rc-plans">
                {PLAN_ORDER.map((plan) => {
                  const open = planOpen(plan.id);
                  return (
                    <label key={plan.id} className={`rc-plan is-${plan.id}${open ? "" : " is-off"}`}>
                      <input type="radio" name="rc-plan" checked={choice.plan === plan.id} disabled={!open} onChange={() => update({ plan: plan.id })} />
                      <span><b>{SHORT[plan.id]}</b><small>{open ? `Tutors: ${plan.cardBenefits[0].replace("Tutor Experience: ", "")}` : "From Class 6"}</small></span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
            <fieldset>
              <legend>Days a week</legend>
              <div className="rc-chips">
                {[3, 5].map((days) => {
                  const ok = choice.options.some((option) => option.days === days);
                  return <label key={days} className={`rc-key${ok ? "" : " is-off"}`}><input type="radio" name="rc-days" disabled={!ok} checked={choice.days === days} onChange={() => update({ days })} /><span>{days} days</span></label>;
                })}
              </div>
            </fieldset>
            <fieldset>
              <legend>Hours a class</legend>
              <div className="rc-chips">
                {[1, 1.5, 2].map((hours) => {
                  const ok = offered(choice.days, hours);
                  return <label key={hours} className={`rc-key${ok ? "" : " is-off"}`}><input type="radio" name="rc-hours" disabled={!ok} checked={choice.hours === hours} onChange={() => update({ hours })} /><span>{hoursText(hours)}</span></label>;
                })}
              </div>
            </fieldset>
          </div>

          <div className="rc-machine">
            <div className="rc-slot" aria-hidden="true"><i /></div>
            <div className="rc-paper-clip">
              <div className="rc-receipt" key={receiptKey} aria-live="polite">
                <p className="rc-shop">Saraswati Tutorials</p>
                <p className="rc-center">Fee estimate · Bangalore</p>
                <hr />
                <dl className="rc-lines">
                  <div><dt>Plan</dt><dd>{SHORT[choice.plan]}</dd></div>
                  <div><dt>Class</dt><dd>{level.label}{degree ? "" : ` · ${BOARD_CHOICES.find((item) => item.value === choice.board).label}`}</dd></div>
                  <div><dt>Where</dt><dd>{choice.online ? "Online" : "At home"}</dd></div>
                  <div><dt>Schedule</dt><dd>{choice.days} days × {hoursText(choice.hours)}</dd></div>
                  <div><dt>Class time</dt><dd>~{choice.days * choice.hours * 4} hours/month</dd></div>
                </dl>
                <hr />
                {quote.list && <p className="rc-row is-struck"><span>Advance Growth price</span><s>{rupees(quote.list)}</s></p>}
                <p className="rc-row is-total"><span>Monthly fee</span><b>{rupees(quote.price)}</b></p>
                <p className="rc-row"><span>About</span><span>{rupees(quote.hourly)} an hour</span></p>
                {quote.list && <p className="rc-row is-save"><span>You save</span><span>{rupees(quote.list - quote.price)} a month</span></p>}
                <hr />
                <p className="rc-center">Paid once, before the first class</p>
                <p className="rc-row"><span>Onboarding fee ({TNC_CONFIG.admissionFeePercent}%)</span><span>{rupees(quote.onboarding)}</span></p>
                <p className="rc-row"><span>First demo class</span><span>FREE</span></p>
                <hr />
                <p className="rc-note">For one student. Your quote on the enquiry form uses the same prices. The monthly fee is due from the second month.</p>
                <p className="rc-barcode" aria-hidden="true" />
                <p className="rc-center rc-thanks">Thank you</p>
              </div>
            </div>
            <EnquiryLink className="rc-button">Book the free demo</EnquiryLink>
          </div>
        </div>
      </div>
    </section>
  );
}

function PlanTags({ choice }) {
  const board = choice.grade === "Degree Courses" ? "CBSE" : choice.board;
  const level = CLASS_CHOICES.find((item) => item.value === choice.grade);
  return (
    <section className="rc-tags" aria-labelledby="rc-tags-title">
      <div className="rc-wrap">
        <h2 id="rc-tags-title" className="rc-heading">The three plans</h2>
        <p className="rc-lead">Prices for {level.label}{choice.grade === "Degree Courses" ? "" : `, ${BOARD_CHOICES.find((item) => item.value === board).label}`}, {choice.online ? "online" : "at home"}: change them in the till above.</p>
        <ul className="rc-tag-list">
          {PLAN_ORDER.map((plan) => {
            const prices = getAvailableOptions(plan.id, [{ classGrade: choice.grade, curriculum: board }], choice.online ? ONLINE : HOME).map((option) => option.price);
            return (
              <li key={plan.id} className={`rc-tag is-${plan.id}`}>
                <i className="rc-hole" aria-hidden="true" />
                <p className="rc-badge">{plan.badge}</p>
                <h3>{plan.title}</h3>
                <p className="rc-tag-price">{prices.length ? <>from <b>{rupees(Math.min(...prices))}</b>/month</> : <b>From Class 6</b>}</p>
                <ul>{plan.cardBenefits.map((item) => <li key={item}><Check aria-hidden="true" />{item}</li>)}</ul>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

function FeeTable() {
  const [online, setOnline] = useState(false);
  return (
    <section className="rc-table-section" aria-labelledby="rc-table-title">
      <div className="rc-wrap">
        <h2 id="rc-table-title" className="rc-heading">The lowest monthly fee, by class</h2>
        <div className="rc-switch" role="group" aria-label="Home or online">
          <button type="button" aria-pressed={!online} onClick={() => setOnline(false)}>At home</button>
          <button type="button" aria-pressed={online} onClick={() => setOnline(true)}>Online</button>
        </div>
        <div className="rc-table">
          <table>
            <caption className="sr-only">Lowest monthly fee for one student, {online ? "online" : "at home"}</caption>
            <thead><tr><th scope="col">Class</th>{TABLE_BOARDS.map(([label]) => <th key={label} scope="col">{label}</th>)}</tr></thead>
            <tbody>
              {GROUPS.map(([name, grades]) => (
                <tr key={name}>
                  <th scope="row">{name}</th>
                  {TABLE_BOARDS.map(([label, board]) => <td key={label}>{name === "Degree" && board !== "CBSE" ? "—" : `from ${rupees(lowest(grades, board, online))}`}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="rc-lead">The lowest fee over every plan and schedule, for one student a month.</p>
      </div>
    </section>
  );
}

export default function PlansFeesPage() {
  const [choice, setChoice] = useState(() => settle({ grade: "7", board: "CBSE", online: false, plan: "advance", days: 3, hours: 1.5 }));
  const from = feeFrom("3");
  return (
    <ParentShell page={page} look="rc">
      <header className="rc-hero">
        <div className="rc-wrap rc-hero-grid">
          <div className="rc-hang">
            <i className="rc-string" aria-hidden="true" />
            <div className="rc-pricetag">
              <i className="rc-hole" aria-hidden="true" />
              <h1>{page.h1}</h1>
              <p className="rc-from">Home tuition from <b>{rupees(from)}</b> a month</p>
              <p className="rc-intro">{page.intro}</p>
              <div className="rc-actions">
                <a href="#rc-till-title" className="rc-button">Work out the fee</a>
                <Link to="/how-it-works" className="rc-plain">How it works</Link>
              </div>
            </div>
          </div>
          <figure className="rc-photo">
            <ParentPhoto name={page.photo} priority sizes="(min-width: 980px) 380px, 80vw" />
            <figcaption>No surprises: the fee is known before you enquire</figcaption>
          </figure>
        </div>
      </header>

      <Till choice={choice} setChoice={setChoice} />
      <PlanTags choice={choice} />
      <FeeTable />

      <section className="rc-pay" aria-labelledby="rc-pay-title">
        <div className="rc-wrap rc-pay-grid">
          <div className="rc-slip">
            <h2 id="rc-pay-title">{page.pay.heading}</h2>
            <ol>{page.pay.list.map((item) => <li key={item}>{item}</li>)}</ol>
            <p className="rc-lead">The <Link to="/terms-conditions">Terms & Conditions</Link> have the full rules.</p>
          </div>
          <div className="rc-faqs">
            <h2 className="rc-heading">Questions about fees</h2>
            {page.faqs.map((faq) => (
              <details key={faq.q}>
                <summary>{faq.q}</summary>
                <p><RichText text={faq.a} /></p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <nav className="rc-more" aria-label="More for parents">
        <div className="rc-wrap">
          <ul>
            {otherParentPages(page.path).map((link) => (
              <li key={link.to}><Link to={link.to}><b>{link.title}</b><small>{link.text}</small></Link></li>
            ))}
          </ul>
        </div>
      </nav>
    </ParentShell>
  );
}

// Plans and fees: the lift's buttons pick the class, and the three plans hang as keys with the
// monthly fee on each, from the same fee engine as the enquiry form.
import { Link } from "react-router-dom";
import { ArrowRight, Check, Crown, Sprout, Star } from "lucide-react";
import Led from "../contact/Led";
import { BOARDS, CLASSES, DEGREE, PLAN_KEYS, classLabel } from "../../seo/home";
import { rupees } from "../../seo/fees";
import { getAvailableOptions } from "../../pricing/feeEngine";
import { trackEvent } from "../../utils/analytics";
import { carryToForm } from "./carry";
import { Key } from "./art";

const MODES = [{ id: "home", label: "At home", mode: "Home Tuition / In-Person" }, { id: "online", label: "Online", mode: "Online / One-to-One Tuition" }];
// The sign on each plan's badge
const BADGE_ICONS = { foundation: Sprout, elite: Crown };
// The highest floor is at the top of a lift's panel
const FLOORS = [["10", "11", "12"], ["7", "8", "9"], ["4", "5", "6"], ["1", "2", "3"]].flat();

function lowest(plan, want) {
  const { mode } = MODES.find((item) => item.id === want.mode);
  const prices = getAvailableOptions(plan, [{ classGrade: want.klass, curriculum: want.board }], mode).map((option) => option.price).filter((price) => price > 0);
  return prices.length ? Math.min(...prices) : null;
}

export default function Keys({ want, change }) {
  const board = BOARDS.find((item) => item.value === want.board);
  const fees = PLAN_KEYS.map((plan) => ({ ...plan, fee: lowest(plan.id, want) }));
  const from = Math.min(...fees.map((plan) => plan.fee).filter(Boolean));
  return (
    <section id="plans" className="hm-plans" data-own-colors aria-labelledby="hm-plans-title">
      <div className="hm-wrap">
        <header>
          <h2 id="hm-plans-title">Press your class to see the fee</h2>
          <p>Three plans, for one child and one month. The first demo class is free.</p>
        </header>
        <div className="hm-lobby">
          <div className="hm-lift">
            <div className="hm-display"><Led first={classLabel(want.klass)} second={`From ${from}`} /></div>
            <fieldset className="hm-floors">
              <legend className="sr-only">Class</legend>
              {FLOORS.map((value) => (
                <label key={value}>
                  <input type="radio" name="hm-class" value={value} checked={want.klass === value} onChange={() => change({ klass: value })} />
                  <span><i className="sr-only">Class </i>{value}</span>
                </label>
              ))}
              <label className="is-degree">
                <input type="radio" name="hm-class" value={DEGREE} checked={want.klass === DEGREE} onChange={() => change({ klass: DEGREE })} />
                <span>Degree</span>
              </label>
            </fieldset>
            <fieldset className="hm-switches">
              <legend>Board</legend>
              {BOARDS.map((item) => (
                <label key={item.value}>
                  <input type="radio" name="hm-board" value={item.value} checked={want.board === item.value} disabled={want.klass === DEGREE} onChange={() => change({ board: item.value, boardPicked: true })} />
                  <span>{item.label}</span>
                </label>
              ))}
            </fieldset>
            <fieldset className="hm-switches is-two">
              <legend>Where</legend>
              {MODES.map((item) => (
                <label key={item.id}>
                  <input type="radio" name="hm-mode" value={item.id} checked={want.mode === item.id} onChange={() => change({ mode: item.id })} />
                  <span>{item.label}</span>
                </label>
              ))}
            </fieldset>
          </div>

          <ul className="hm-keys">
            {fees.map((plan) => {
              const BadgeIcon = BADGE_ICONS[plan.id] || Star;
              return (
              <li key={plan.id} className={`is-${plan.metal} ${plan.fee ? "" : "is-away"}`}>
                <Key metal={plan.metal} />
                <div className="hm-tag">
                  {plan.badge && <p className="hm-badge"><BadgeIcon aria-hidden="true" />{plan.badge}</p>}
                  <h3>{plan.name}</h3>
                  {plan.fee ? (
                    <>
                      <p className="hm-fee"><small>from</small> <b>{rupees(plan.fee)}</b> <small>a month</small></p>
                      <ul>
                        <li><Check aria-hidden="true" />Tutor with {plan.years} of experience</li>
                        {plan.list.map((line) => <li key={line}><Check aria-hidden="true" />{line}</li>)}
                      </ul>
                      <Link
                        to="/parent-enquiry"
                        className="hm-button"
                        aria-label={`Choose the ${plan.name} plan`}
                        onClick={() => { carryToForm(want, plan.id); trackEvent("choose_plan", plan.id); trackEvent("book_demo", plan.id); }}
                      >Choose this plan <ArrowRight aria-hidden="true" /></Link>
                    </>
                  ) : <p className="hm-none">{plan.none}</p>}
                </div>
              </li>
              );
            })}
          </ul>
        </div>
        <p className="hm-small" aria-live="polite">
          Lowest fee for {classLabel(want.klass)}{want.klass === DEGREE ? "" : `, ${board.label}${board.value === "StateBoard" ? " Board" : ""}`}, {want.mode === "home" ? "at home" : "online"}. More days or longer classes cost more.{" "}
          <Link to="/plans-and-fees">Work out your exact fee <ArrowRight aria-hidden="true" /></Link>
        </p>
      </div>
    </section>
  );
}

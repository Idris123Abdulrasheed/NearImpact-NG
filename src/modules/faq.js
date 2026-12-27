import "./styles/faq.css";
// Native <details>/<summary> accordion DEVELOPERS NOTE at the bottom 
// explains why it is our deliberate choice.

// ① FAQ DATA:
import { siteContent } from "./data/site-content.js";
const builtIn = [
  { q: "What is NearImpact Nigeria?", a: "A platform that helps people find projects, opportunities and impactmakers near them, linked to the Sustainable Development Goals." },
  { q: "Do I need an account?", a: "You can browse without one. Create a free account to save your details, list a project or apply to be an impactmaker." },
  { q: "Are listings checked?", a: "Listings sent to us are reviewed before they appear. Always confirm dates and requirements on the official page before applying." },
  { q: "Does NearImpact charge to apply?", a: "NearImpact does not charge you to browse. Never pay anyone claiming to represent a listing without verifying it." },
  { q: "How do I list a project or opportunity?", a: "Sign in, choose List a Project, fill in the form and submit it for review." },
  { q: "What are impact hours?", a: "The total time spent on the activities NearImpact has recorded." },
  { q: "How do I correct or remove my information?", a: "Contact us using the details at the bottom of the page." },
];

// ② RENDERING:
const faqItems = siteContent("faq", builtIn);

export function renderFaq() {
  return `
    <section class="faq" id="faq">
      <div class="faq__wrap">

        <div class="faq__header">
          <h2>Frequently Asked Questions</h2>
          <p>Find answers to common questions about NearImpact and how to get involved.</p>
        </div>

        <div class="faq__list">
          ${faqItems
            .map(
              (item, i) => `
              <details class="faq__item" name="faq-group" ${i === 0 ? "open" : ""}>
                <summary>
                  <span>${item.q}</span>
                  <svg class="faq__chevron" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
                    <path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                  </svg>
                </summary>
                <div class="faq__answer">
                  <p>${item.a}</p>
                </div>
              </details>
            `
            )
            .join("")}
        </div>

      </div>
    </section>
  `;
}





/*
  ▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣DEVELOPERS NOTE▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣
  ▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣DEVELOPERS NOTE▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣▣

  ARCHITECTURE OVERVIEW:
  The FAQ accordion. No initFaq() here on purpose; this uses native
  HTML <details>/<summary> elements, which already handle open/close
  behavior, and the toggle state entirely on their own. That's "let the browser do it" 
  the same philosophy behind partners.js's pure-CSS marquee, so there's zero JS needed for the
  interactive part at all.

  The name="faq-group" attribute on every <details> is what makes
  them behave like an accordion (opening one auto-closes any other
  with the same name) which is native browser behavior too, not
  something this file implements.

  Class names follow BEM where "faq" is the block. Note that [open] in
  faq.css is an HTML ATTRIBUTE selector, not a CSS class i.e we have nothing to BEM-ify here, 
  since it's not something this file ever adds or removes itself.

  BLOCKS DEFINITIONS:
  ① FAQ DATA    — the question/answer pairs. First item opens by
                  default (i === 0 check below in RENDERING) so the
                  accordion doesn't look empty on first load.
  ② RENDERING    — builds the full list of <details> elements from
                  faqItems.

  CLASS NAME GLOSSARY:
  .faq          The whole section.
  .faq__wrap    Width-constrained inner wrapper.
  .faq__header  Heading + intro text block.
  .faq__list    Container holding every FAQ item.
  .faq__item    One <details> element (one question/answer pair).
  .faq__chevron The small arrow icon that rotates on open/close.
  .faq__answer  The answer text wrapper inside an item.


*/
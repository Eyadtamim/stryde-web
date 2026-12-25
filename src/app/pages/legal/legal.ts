import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';

interface LegalSection {
  heading: string;
  body: string[];
  list?: string[];
}

interface LegalDoc {
  kind: 'privacy' | 'terms';
  eyebrow: string;
  title: string;
  intro: string;
  updated: string;
  sections: LegalSection[];
}

const CONTACT = 'ziadelsahy72@gmail.com';

const DOCS: Record<'privacy' | 'terms', LegalDoc> = {
  privacy: {
    kind: 'privacy',
    eyebrow: 'Legal',
    title: 'Privacy policy',
    intro:
      'STRYDE is a demo storefront built to show how the shop works end to end. This page explains what we collect when you browse, create an account or place an order, why we collect it, and what you can ask us to do with it.',
    updated: '25 December 2026',
    sections: [
      {
        heading: 'What we collect',
        body: ['We only ask for what an order or an account actually needs.'],
        list: [
          'Account: first and last name, email address, and optionally your phone number, date of birth and country. If you sign in with Google we receive your name, email address and Google account identifier.',
          'Password: stored only as a one-way hash. Nobody at STRYDE can read it.',
          'Orders: the items, sizes and colours you bought, the prices charged, your delivery address, contact details and order history.',
          'Bag and favourites: kept in your own browser storage so your bag survives a refresh. Clearing your browser data removes them.',
          'Basic technical data: the pages you open and errors the site records, so we can fix what breaks.',
        ],
      },
      {
        heading: 'Payments',
        body: [
          'Card payments are handled by our payment provider. Your full card number never reaches STRYDE: we keep only the card brand and the last four digits so your order history makes sense to you.',
        ],
      },
      {
        heading: 'Cookies and browser storage',
        body: [
          'We use browser storage for the things that make the shop work: your sign-in session, your bag, your favourites and your cookie choice. We do not run advertising or cross-site tracking cookies.',
        ],
      },
      {
        heading: 'How we use your data',
        body: ['We use it to:'],
        list: [
          'take payment, pack and deliver your order, and keep you updated on its status;',
          'answer support questions and handle returns;',
          'keep accounts secure and prevent abuse;',
          'understand which products and pages work, using totals rather than individual profiles.',
        ],
      },
      {
        heading: 'Who we share it with',
        body: [
          'Only the services needed to run your order: a payment processor, a delivery courier (name, address and phone), and the hosting and database providers that run the site. We do not sell your data and we do not share it for advertising.',
        ],
      },
      {
        heading: 'How long we keep it',
        body: [
          'Account data stays while your account exists. Order records are kept after that for accounting and tax purposes. You can ask us to delete your account at any time.',
        ],
      },
      {
        heading: 'Your choices',
        body: [
          'You can view and edit your details on your profile page, and you can ask us to delete your account and personal data. Write to us and we will action it, except for records we are required to keep.',
        ],
      },
      {
        heading: 'Children',
        body: ['The shop is not intended for anyone under 16, and we do not knowingly collect their data.'],
      },
      {
        heading: 'Changes and contact',
        body: [
          `If this policy changes we will update the date at the top of this page. Questions, or a request about your data: ${CONTACT}.`,
        ],
      },
    ],
  },
  terms: {
    kind: 'terms',
    eyebrow: 'Legal',
    title: 'Terms of service',
    intro:
      'These terms cover your use of the STRYDE storefront and any order you place through it. By using the site or placing an order you agree to them.',
    updated: '25 December 2026',
    sections: [
      {
        heading: 'About STRYDE',
        body: [
          'STRYDE is a demo footwear and apparel store. Products, prices and stock are real records in the shop, but the store exists to demonstrate the platform rather than to trade at scale.',
        ],
      },
      {
        heading: 'Your account',
        body: [
          'Give accurate details when you sign up and keep your password to yourself. You are responsible for orders placed from your account. One account per person, please.',
        ],
      },
      {
        heading: 'Orders and acceptance',
        body: [
          'Placing an order is an offer to buy. Our confirmation is the acceptance. If an item turns out to be out of stock, or a price or description was clearly wrong, we may cancel the order and refund you in full.',
        ],
      },
      {
        heading: 'Prices and payment',
        body: [
          'Prices are shown in Egyptian pounds and include applicable tax. Delivery costs are shown before you pay. We accept the payment methods offered at checkout; card details are handled by our payment provider, not by us.',
        ],
      },
      {
        heading: 'Delivery',
        body: [
          'Delivery times are estimates, not guarantees. Risk in the goods passes to you when they are delivered to the address you gave us. Please check your address before confirming an order.',
        ],
      },
      {
        heading: 'Returns and refunds',
        body: [
          'You may return unused items in their original condition with tags attached within 14 days of delivery. Worn, washed or altered items cannot be returned. Refunds go back to the original payment method once we have received and checked the return.',
        ],
      },
      {
        heading: 'Products and sizing',
        body: [
          'Colours can look different from screen to screen. Sizes follow the measurements in our size guide. If a fit is not right, use the returns process.',
        ],
      },
      {
        heading: 'Acceptable use',
        body: [
          'Do not attempt to break, overload or scrape the site, resell its content as your own, or use it to break the law. We may suspend an account that does.',
        ],
      },
      {
        heading: 'Intellectual property',
        body: [
          'The STRYDE name, logo, photography and site code belong to their owners and are provided here for the purposes of this demo store.',
        ],
      },
      {
        heading: 'Liability',
        body: [
          'The site is provided as it is. Nothing in these terms limits liability that cannot be limited by law, including for death, personal injury or fraud.',
        ],
      },
      {
        heading: 'Governing law',
        body: ['These terms are governed by the laws of Egypt, and the courts of Cairo have jurisdiction.'],
      },
      {
        heading: 'Changes and contact',
        body: [
          `We may update these terms; the date at the top of this page shows the current version. Questions: ${CONTACT}.`,
        ],
      },
    ],
  },
};

@Component({
  selector: 'app-legal',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="legal page-enter">
      <div class="wrap legal-wrap">
        <nav class="legal-crumb" aria-label="Breadcrumb">
          <a routerLink="/">Home</a>
          <span class="sep">/</span>
          <b>{{ doc.title }}</b>
        </nav>

        <header class="legal-head">
          <span class="legal-eyebrow">{{ doc.eyebrow }}</span>
          <h1 class="display page-title">{{ doc.title }}</h1>
          <p class="legal-intro">{{ doc.intro }}</p>
          <p class="legal-updated">Last updated {{ doc.updated }}</p>
        </header>

        <div class="legal-body">
          @for (section of doc.sections; track section.heading) {
            <article class="legal-section">
              <h2>{{ section.heading }}</h2>
              @for (paragraph of section.body; track $index) {
                <p>{{ paragraph }}</p>
              }
              @if (section.list) {
                <ul>
                  @for (item of section.list; track $index) {
                    <li>{{ item }}</li>
                  }
                </ul>
              }
            </article>
          }
        </div>

        <footer class="legal-foot">
          <a class="btn outline" routerLink="/privacy">Privacy policy</a>
          <a class="btn outline" routerLink="/terms">Terms of service</a>
          <a class="btn ghost" routerLink="/footer">Support</a>
        </footer>
      </div>
    </section>
  `,
  styles: [
    `
      .legal {
        padding-bottom: 72px;
      }
      .legal-wrap {
        max-width: 860px;
      }
      .legal-crumb {
        padding: 24px 0 14px;
        font-size: 11px;
        color: var(--mut);
        display: flex;
        gap: 6px;
        align-items: center;
        letter-spacing: 0.02em;
      }
      .legal-crumb a:hover {
        color: var(--ink);
      }
      .legal-crumb .sep {
        color: #b5b5b5;
      }
      .legal-crumb b {
        color: var(--ink);
        font-weight: 600;
      }
      .legal-head {
        padding: 10px 0 26px;
        border-bottom: 1px solid var(--line, #e6e6e6);
      }
      .legal-eyebrow {
        font-size: 11px;
        letter-spacing: 0.14em;
        text-transform: uppercase;
        color: var(--mut);
        font-weight: 700;
      }
      .legal-head h1 {
        margin: 10px 0 14px;
      }
      .legal-intro {
        font-size: 14.5px;
        line-height: 1.65;
        color: var(--ink);
        max-width: 68ch;
      }
      .legal-updated {
        margin-top: 14px;
        font-size: 11.5px;
        color: var(--mut);
        letter-spacing: 0.02em;
      }
      .legal-body {
        padding-top: 8px;
      }
      .legal-section {
        padding: 26px 0;
        border-bottom: 1px solid var(--line, #e6e6e6);
      }
      .legal-section:last-child {
        border-bottom: 0;
      }
      .legal-section h2 {
        font-size: 15px;
        font-weight: 800;
        letter-spacing: 0.06em;
        text-transform: uppercase;
        margin-bottom: 10px;
      }
      .legal-section p {
        font-size: 13.5px;
        line-height: 1.7;
        color: #3a3a3a;
        margin-bottom: 10px;
        max-width: 72ch;
      }
      .legal-section ul {
        margin: 4px 0 10px 0;
        padding-left: 20px;
        list-style: disc;
      }
      .legal-section li {
        font-size: 13.5px;
        line-height: 1.7;
        color: #3a3a3a;
        margin-bottom: 8px;
        max-width: 70ch;
      }
      .legal-foot {
        display: flex;
        flex-wrap: wrap;
        gap: 10px;
        padding-top: 30px;
      }
    `,
  ],
})
export class LegalPage {
  private readonly route = inject(ActivatedRoute);
  private readonly kind: 'privacy' | 'terms' =
    this.route.snapshot.data['kind'] === 'terms' ? 'terms' : 'privacy';

  protected readonly doc = DOCS[this.kind];

  constructor() {
    inject(Title).setTitle(`${this.doc.title} — STRYDE`);
  }
}

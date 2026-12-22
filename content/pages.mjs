import { SUPPORT_EMAIL, SITE, owner, legal, proposed, NON_AFFILIATION, BUSINESS } from './site-config.mjs';

// NC70-MP (21 Dec 2026): this file holds the INTERIM public content only (the service as it really is:
// no payment is accepted). The conditional financial terms that would apply to any future paid entry,
// wallet deposit or withdrawal (with their OWNER and LEGAL placeholders) are kept OUT of the public pages,
// in 04_DOCUMENTATION\CASHFREE_MERCHANT_PREPARATION_NC70\09_REFUND_AND_REMATCH_POLICY_DRAFT.md and
// 08_PRODUCT_AND_PAYMENT_DISCLOSURE.md. They may be published only after regulatory eligibility is
// established and owner + counsel approve them.

const grievanceContact = proposed(
  'grievance contact; or appoint and name a Grievance Officer',
  `No separate Grievance Officer has been appointed. Complaints are handled by the proprietor of ${BUSINESS.enterprise} through ${`<a href="mailto:${SUPPORT_EMAIL}" class="contact-link">${SUPPORT_EMAIL}</a>`}.`
);

const mail = `<a href="mailto:${SUPPORT_EMAIL}" class="contact-link">${SUPPORT_EMAIL}</a>`;
const tel = `<a href="tel:${BUSINESS.phoneTel}" class="contact-link">${BUSINESS.phoneDisplay}</a>`;
const link = (slug, text) => `<a href="/${slug}/" class="contact-link">${text}</a>`;

const sec = (title, inner) => `
      <section class="legal-section">
        <h2>${title}</h2>
${inner}
      </section>`;

const box = (title, inner, kind = 'disclosure-box') => `
        <div class="${kind}" role="note">
          <h3>${title}</h3>
          ${inner}
        </div>`;

const registrationStatus = box(
  'Tournament joining is not currently available',
  `<p><strong>Current published service:</strong> players can sign in, complete a profile and browse Free Fire tournament listings. The production backend does not currently expose a working tournament-registration endpoint, including free-entry joins, so in-app match room access that depends on joining is also unavailable. Registration and room-conduct instructions describe intended operation after a separately verified release, not an active service.</p>`,
  'warning-box'
);

const financialStatus = box(
  'Current availability of paid features',
  `<p><strong>Currently:</strong> wallet deposits, paid tournament entry, cash-prize settlement and withdrawals are not available in Nexus Arena. <strong>Proposed, not active:</strong> the platform was designed with a wallet and paid-entry capability. Any such feature may be offered in future only after separate legal, security and payment-provider approvals, none of which is claimed or implied here, and only after this website is updated to say so.</p>`
);

// Each page: slug (canonical clean URL: /<slug>/), aliases (legacy URLs the shipped Android app opens),
// title, badge, description, body.
export const PAGES = [
  {
    slug: 'about',
    aliases: ['about.html'],
    title: 'About Nexus Arena',
    badge: 'About Us',
    description: 'About Nexus Arena: an independent Free Fire esports tournament platform and Android app for players in India.',
    body: [
      sec('1. Who we are', `
        <p>Nexus Arena is an esports tournament platform and Android app for <strong>Free Fire</strong> players in India. Players can sign in with Google, complete a profile and browse Solo, Duo and Squad tournament listings. Tournament joining and the related room-access journey are not currently available through the production service.</p>
        <p>${NON_AFFILIATION}</p>`),
      sec('2. What the app offers', `
        <ul>
          <li><strong>Tournament listings:</strong> Solo, Duo and Squad formats are listed in the app; schedules and availability vary.</li>
          <li><strong>Profile:</strong> players provide a Free Fire UID and in-game name. A future Duo or Squad registration would require a team leader (IGL), team name and roster details; joining is not active.</li>
          <li><strong>Match rooms:</strong> the app has a room-details screen, but access relies on a completed tournament registration and is not presently reachable through production joining.</li>
          <li><strong>Results and history:</strong> the app has screens for match results and your activity history; they depend on tournament participation, which is not currently available.</li>
          <li><strong>Wallet area:</strong> the app contains a wallet area showing a balance and transaction history.</li>
        </ul>
        ${registrationStatus}
        ${financialStatus}`),
      sec('3. Eligibility', `
        <p>Nexus Arena is intended only for people aged 18 or over. Age is currently confirmed by self-declaration. Additional location-based eligibility conditions may apply: ${legal('state-wise eligibility statement')}.</p>`),
      sec('4. Business details', `
        <p>Nexus Arena is independently operated. The following details identify the operator of this website and are published only where confirmed by the owner.</p>
        <ul>
          <li><strong>Enterprise name:</strong> ${BUSINESS.enterprise}</li>
          <li><strong>Udyam registration number:</strong> ${BUSINESS.udyam} (registered ${BUSINESS.udyamRegistered})</li>
          <li><strong>Enterprise classification:</strong> ${BUSINESS.classification}</li>
          <li><strong>Activity recorded on the Udyam registration:</strong> ${BUSINESS.activity}</li>
          <li><strong>Service actually provided:</strong> organising and listing Free Fire esports tournaments through the Nexus Arena app and this website (see section 2 for what is currently available)</li>
          <li><strong>Proprietor:</strong> ${BUSINESS.proprietor}, trading as ${BUSINESS.enterprise}</li>
          <li><strong>Constitution:</strong> ${BUSINESS.constitution}</li>
          <li><strong>Business location:</strong> ${BUSINESS.location}</li>
          <li><strong>GST registration:</strong> ${BUSINESS.gst}</li>
          <li><strong>Support email:</strong> ${mail}</li>
          <li><strong>Support telephone:</strong> ${tel}</li>
          <li><strong>Website:</strong> <a href="${SITE}/" class="contact-link">${SITE}/</a></li>
        </ul>
        <p>Udyam registration identifies the enterprise as a micro enterprise under the Government of India's MSME framework. It is not a licence, approval or endorsement of any gaming, esports or payment activity, and Nexus Arena does not present it as one.</p>`),
      sec('5. Contact', `
        <p>See the ${link('contact', 'Contact Us')} page. Complaints are handled under the ${link('grievance-redressal', 'Grievance and Dispute Resolution')} page.</p>`),
    ].join('\n'),
  },

  {
    slug: 'contact',
    aliases: ['contact.html'],
    title: 'Contact Us',
    badge: 'Contact',
    description: 'How to contact Nexus Arena support for account, tournament, privacy and grievance queries.',
    body: [
      sec('1. Support', `
        <ul>
          <li><strong>Email:</strong> ${mail}</li>
          <li><strong>Telephone:</strong> ${tel}</li>
          <li><strong>Business location:</strong> NEXUS ARENA, ${BUSINESS.location}</li>
          <li><strong>Support hours:</strong> ${proposed('support hours', 'Support is handled by email. No fixed support hours are currently offered.')}</li>
        </ul>
        <p>No fixed reply time is currently promised. Please include your registered Google email address and your Free Fire UID so we can find your account. Never send passwords, OTPs, or card or bank details.</p>`),
      sec('2. Choose the right page', `
        <ul>
          <li>Complaint about a match, account action or wallet entry: ${link('grievance-redressal', 'Grievance and Dispute Resolution')}.</li>
          <li>Delete your account or personal data: ${link('account-data-deletion', 'Account and Data Deletion')}.</li>
          <li>Privacy questions: ${link('privacy-policy', 'Privacy Policy')}.</li>
          <li>Suspected cheating: ${link('fair-play-policy', 'Fair Play and Anti-Cheat Policy')}.</li>
        </ul>`),
      sec('3. Grievance contact', `
        <p>${grievanceContact}</p>`),
    ].join('\n'),
  },

  {
    slug: 'privacy-policy',
    aliases: ['legal/privacy-policy.html'],
    title: 'Privacy Policy',
    badge: 'Privacy Policy',
    description: 'Nexus Arena Privacy Policy: what personal data the app collects, how Google Sign-In data is used, and how to request deletion.',
    body: [
      sec('1. Introduction', `
        <p>This Privacy Policy explains how Nexus Arena ("we", "us") handles personal information when you use <a href="${SITE}/" class="contact-link">${SITE}/</a> and the Nexus Arena Android app. The service is operated by ${BUSINESS.enterprise}, ${BUSINESS.location}. Further operator details are on the ${link('about', 'About Us')} page.</p>`),
      sec('2. Google Sign-In', `
        ${box('Google data we receive', `<p>When you sign in with Google we receive your email address, name and profile picture URL, where Google provides them. We use them only to create and secure your Nexus Arena account and to prevent duplicate or fraudulent accounts. The app asks Google for the <em>email</em> scope and the standard sign-in identity token. We do not request access to Gmail, Drive, Contacts, Calendar or location data, and we do not sell Google user data or use it for advertising.</p>`)}`),
      sec('3. Information we collect', `
        <ul>
          <li><strong>Account and profile:</strong> Google account details (above), full name, in-game name, Free Fire UID and phone number (all required to complete the profile), and an optional contact email entered during profile setup.</li>
          <li><strong>Age confirmation:</strong> a self-declaration that you are at least 18.</li>
          <li><strong>Tournament data:</strong> registrations, team names and roster details for Duo and Squad entries, room-join records, results and rankings.</li>
          <li><strong>Wallet and transaction records:</strong> the wallet ledger and any payment or withdrawal references recorded in the app. Payment features are not confirmed as available (see ${link('payment-information', 'Payment Information')}). We do not store full card details.</li>
          <li><strong>Technical data:</strong> device and app version information, IP address, and security and crash logs.</li>
          <li><strong>In-app notifications:</strong> notices about your matches, rooms and account, stored so they can be shown in the app.</li>
          <li><strong>Support communications:</strong> messages you send us.</li>
        </ul>`),
      sec('4. How we use information', `
        <ul>
          <li>To provide sign-in, your profile and tournament participation.</li>
          <li>To run tournaments: room allocation, results and rankings.</li>
          <li>To maintain wallet records and, once enabled, to process payments or payouts.</li>
          <li>To detect cheating, fraud, duplicate accounts and abuse.</li>
          <li>To respond to support requests, grievances and legal obligations.</li>
        </ul>`),
      sec('5. Service providers', `
        <ul>
          <li><strong>Supabase:</strong> database hosting, authentication tokens and backend services.</li>
          <li><strong>Google:</strong> sign-in (Google Identity Services).</li>
          <li><strong>Payment and payout providers:</strong> none is currently engaged, because Nexus Arena does not accept payments or make payouts. Any provider will be named on this page before a paid feature is offered.</li>
        </ul>
        <p>We do not sell personal information. We may disclose information where required by law or to protect against fraud.</p>`),
      sec('6. Security and retention', `
        <p>Data is transmitted over HTTPS and stored in access-controlled cloud databases. No security measure is absolute, and we make no claim of certification or guaranteed security. We keep information while your account is active and afterwards for as long as needed for accounting, legal, fraud-prevention and dispute purposes. Specific retention periods: ${legal('retention schedule')}.</p>`),
      sec('7. Your choices and rights', `
        <p>You may ask us to access, correct or delete the personal information we hold about you, and to withdraw consent where processing is based on consent, by emailing ${mail}. You may also use the ${link('grievance-redressal', 'grievance process')}. Statutory rights and consent wording under applicable Indian data-protection law: ${legal('DPDP Act review')}.</p>`),
      sec('8. Account and data deletion', `
        <p>To request deletion, follow the steps on the ${link('account-data-deletion', 'Account and Data Deletion')} page. Some records may be retained where the law or a legitimate dispute or fraud investigation requires it.</p>`),
      sec('9. Children', `
        <p>Nexus Arena is for people aged 18 or over. We do not knowingly collect information from anyone under 18. If you believe a minor has registered, contact ${mail} and we will review the account.</p>`),
      sec('10. Third-party links and games', `
        <p>The website or app may refer to third-party games or services, including Free Fire. We are not responsible for their privacy practices.</p>`),
      sec('11. Changes', `
        <p>We may update this policy. The "Last Updated" date above shows the latest revision.</p>`),
      sec('12. Contact', `
        <p>${mail} &middot; ${tel} &middot; ${BUSINESS.enterprise}, ${BUSINESS.location}<br>Grievance contact: ${grievanceContact}</p>`),
    ].join('\n'),
  },

  {
    slug: 'terms-of-service',
    aliases: ['legal/terms-and-conditions.html'],
    title: 'Terms and Conditions',
    badge: 'Terms &amp; Conditions',
    description: 'Nexus Arena Terms and Conditions: eligibility, accounts, tournament participation, fair play, wallet and liability.',
    body: [
      sec('1. Acceptance', `
        <p>These Terms govern your use of <a href="${SITE}/" class="contact-link">${SITE}/</a> and the Nexus Arena Android app, operated by ${BUSINESS.enterprise}, an independently operated micro enterprise registered under Udyam (${BUSINESS.udyam}), at ${BUSINESS.location}. Registration as a micro enterprise is not a gaming licence or regulatory approval. By using Nexus Arena you agree to these Terms and the ${link('privacy-policy', 'Privacy Policy')}. If you do not agree, do not use the platform.</p>`),
      sec('2. Eligibility', `
        <ul>
          <li>You must be at least 18 years old and able to enter a binding contract.</li>
          <li>You must follow the laws that apply to you. Location-based restrictions: ${legal('states or territories where participation is restricted')}.</li>
          <li>We may refuse or end access where eligibility cannot be satisfied.</li>
        </ul>`),
      sec('3. Accounts', `
        <ul>
          <li>Accounts are created through Google Sign-In and are personal to you.</li>
          <li>Provide accurate details, including your Free Fire UID, in-game name and phone number. Some details cannot be changed after saving; contact support for corrections.</li>
          <li>One person may hold one account. Duplicate accounts are prohibited.</li>
          <li>You are responsible for activity on your account and for the security of your Google account.</li>
        </ul>`),
      sec('4. Tournaments', `
        ${registrationStatus}
        <p>Nexus Arena lists Free Fire tournaments in Solo, Duo and Squad formats. Each tournament's schedule, format, slots and any entry terms or prizes are shown in the app for that tournament and may change. See ${link('tournament-rules', 'Tournament Rules')}.</p>
        <ul>
          <li>Join the room with the exact UID you registered. Joining with another UID may lead to disqualification.</li>
          <li>Keep room ID and password private. Do not share them.</li>
          <li>Final prizes, where offered, depend on valid registered players.</li>
        </ul>`),
      sec('5. Fair play and suspension', `
        <p>Cheating, emulator use where prohibited, multiple accounts, collusion, exploiting bugs and false result claims are prohibited. Consequences range from match invalidation to disqualification and account suspension. See ${link('fair-play-policy', 'Fair Play and Anti-Cheat Policy')} and ${link('account-suspension-policy', 'Account Suspension and Ban Policy')}. Any handling of wallet balances on a suspension: ${legal('treatment of balances on suspension')}.</p>`),
      sec('6. Wallet, payments and withdrawals', `
        ${financialStatus}
        <p>The app records wallet balances and transactions. See ${link('payment-information', 'Payment Information')}, ${link('withdrawals-and-availability', 'Withdrawals and Financial Availability')} and ${link('refund-cancellation-policy', 'Refund and Cancellation Policy')}. Because no paid feature is offered, these Terms set no price, fee, prize, tax or refund term for one. Any such terms will be published before a paid feature is offered.</p>`),
      sec('7. Intellectual property and non-affiliation', `
        <p>The Nexus Arena name, logo, website and app are owned by the operator. ${NON_AFFILIATION}</p>`),
      sec('8. Availability and liability', `
        <p>The platform is provided "as is" and "as available". We do not guarantee uninterrupted service. We are not responsible for game-server outages or maintenance by the game publisher. To the extent permitted by law we are not liable for indirect or consequential loss. Any financial limit of liability: ${legal('limitation of liability clause')}. Nothing in these Terms limits liability that cannot be limited by law.</p>`),
      sec('9. Disputes and governing law', `
        <p>Raise complaints through ${link('grievance-redressal', 'Grievance and Dispute Resolution')}. Governing law and jurisdiction: ${legal('governing law, courts and dispute forum')}.</p>`),
      sec('10. Changes', `
        <p>We may revise these Terms. The updated date appears at the top of this page. Continued use after changes means you accept them.</p>`),
      sec('11. Contact', `<p>${mail}</p>`),
    ].join('\n'),
  },

  {
    slug: 'refund-cancellation-policy',
    aliases: ['legal/refund-cancellation-policy.html'],
    title: 'Refund and Cancellation Policy',
    badge: 'Refunds',
    description: 'Nexus Arena Refund and Cancellation Policy for tournament cancellations and wallet transactions.',
    body: [
      sec('1. Scope', `
        ${financialStatus}
        <p>This policy describes how tournament cancellations, rescheduling and rematches are handled in the service as it operates today. Nexus Arena does not currently accept any payment, so no refund of money arises from current use of the service, and no automated refund process is in operation. The refund, cancellation and rematch terms that would apply to any paid entry in future have not been approved. They will be published on this page before paid entry is offered, and they will not limit any refund right you have under applicable consumer law.</p>`),
      sec('2. Tournament cancelled or rescheduled by Nexus Arena', `
        <p>Nexus Arena may cancel or reschedule a tournament, for example where the minimum number of players or teams stated for that tournament is not reached, or where it cannot be run fairly. Registered players are informed through the app. Free-entry tournaments involve no payment, so there is nothing to refund. While paid entry is unavailable, this page creates no entry-fee refund right because no entry fee can be charged.</p>`),
      sec('3. Withdrawal by the player', `
        <p>The app currently offers no self-service way to cancel a registration. To withdraw from a tournament, email ${mail} before the tournament starts, with your registered email and the tournament name.</p>`),
      sec('4. Cheating, hacking and technical problems', `
        <p>Suspected cheating or hacking is investigated by Nexus Arena staff. If it is confirmed, the affected match may be invalidated and replayed (a rematch) under the ${link('tournament-rules', 'Tournament Rules')}, and the players involved may be disqualified or suspended under the ${link('fair-play-policy', 'Fair Play and Anti-Cheat Policy')}. If a match cannot be completed because of a technical problem, including a game-server problem outside Nexus Arena's control, staff may reschedule or replay it, and registered players are informed through the app.</p>`),
      sec('5. Payments made in error', `
        <p>If you believe you have been charged by, or have paid money to, Nexus Arena at any time, email ${mail} with the date, the amount and any transaction reference. Never send your card number, PIN, OTP or password. Each report is reviewed individually, and you will receive a written reply stating the outcome.</p>`),
      sec('6. How to ask', `
        <p>Email ${mail} with your registered email, the tournament or transaction reference and a short description. Unresolved matters follow the ${link('grievance-redressal', 'grievance process')}.</p>`),
    ].join('\n'),
  },

  {
    slug: 'tournament-rules',
    aliases: [],
    title: 'Tournament Rules',
    badge: 'Rules',
    description: 'General tournament rules for Nexus Arena Free Fire tournaments: formats, registration, room conduct and results.',
    body: [
      sec('1. Game and formats', `
        ${registrationStatus}
        <p>Tournaments are played in <strong>Free Fire</strong> as Solo (one player), Duo (two players) or Squad (four players). Tournaments are created and scheduled by Nexus Arena staff, and each tournament's page in the app states its format, schedule, slots and any entry terms. Where the app and this page differ for a particular tournament, the tournament page in the app applies.</p>`),
      sec('2. Registration', `
        <ul>
          <li>Register only with your own correct Free Fire UID and in-game name.</li>
          <li>Duo and Squad entries are registered by one team leader (IGL), who provides the team name and roster details.</li>
          <li>Entries are accepted while slots remain and may be closed before the start time.</li>
          <li>A tournament may state a minimum number of players or teams. If that minimum is not reached, Nexus Arena may cancel or reschedule the tournament and will inform registered players through the app.</li>
        </ul>`),
      sec('3. Room conduct', `
        <ul>
          <li>Room ID and password appear in the app after you join. Keep them private.</li>
          <li>Enter the room before the match starts, using the registered UID. Late entry cannot be guaranteed.</li>
          <li>Follow the match settings announced for the tournament.</li>
        </ul>`),
      sec('4. Fair play', `
        <p>Hacks, cheats, prohibited tools, collusion and exploiting bugs are not allowed. Suspected cheating or hacking is investigated by Nexus Arena staff. If it is confirmed, the match may be invalidated and replayed (a rematch), and the players involved may be disqualified or suspended. See ${link('fair-play-policy', 'Fair Play and Anti-Cheat Policy')}.</p>`),
      sec('5. Results', `
        <p>Results are decided by performance in the match under these rules. They are entered and verified by Nexus Arena staff from the registered players or teams, and are shown in the app. A result found to be wrong may be corrected. The app publishes final placements (rank and, where given, a placement note); no separate points formula is published or applied by the platform.</p>`),
      sec('6. Prizes and entry fees', `
        <p>Whether a tournament has an entry fee or a prize is shown on that tournament in the app, if at all. Final prizes depend on valid registered players and may change. Paid features are subject to the status described in ${link('payment-information', 'Payment Information')}.</p>`),
      sec('7. Disputes', `
        <p>Raise concerns through ${link('grievance-redressal', 'Grievance and Dispute Resolution')}, with the match ID and any evidence.</p>`),
    ].join('\n'),
  },

  {
    slug: 'fair-play-policy',
    aliases: ['legal/fair-play-anti-fraud.html'],
    title: 'Fair Play and Anti-Cheat Policy',
    badge: 'Fair Play',
    description: 'Nexus Arena Fair Play and Anti-Cheat Policy: prohibited conduct, investigation of cheating and hacking, rematches and consequences.',
    body: [
      sec('1. Prohibited conduct', `
        <ul>
          <li>Cheats, hacks, aim assistance, modified game clients or other unauthorized tools.</li>
          <li>Use of emulators or devices where a tournament requires mobile play.</li>
          <li>Multiple accounts or entering with another person's account or UID.</li>
          <li>Teaming with opponents, match-fixing or collusion.</li>
          <li>Exploiting game bugs or network manipulation.</li>
          <li>Submitting false evidence, false result claims or fraudulent payment activity.</li>
        </ul>`),
      sec('2. Review', `
        <p>Nexus Arena staff investigate reports and signs of cheating or hacking, and may review match information, results and account activity. The players concerned may be asked for an explanation or evidence. If cheating or hacking is confirmed, the affected match may be invalidated and replayed (a rematch), and the consequences below may apply. Using a hacked or modified game client also breaches the game publisher's own rules and can lead to action by the publisher.</p>`),
      sec('3. Consequences', `
        <p>Depending on severity: warning, removal from a match, disqualification, or suspension or permanent ban of the account. See ${link('account-suspension-policy', 'Account Suspension and Ban Policy')}. Any financial consequence for suspended accounts: ${legal('treatment of any wallet balance on a ban')}.</p>`),
      sec('4. Corrections', `
        <p>If a published result is later found to be incorrect, staff may correct it and record the reason.</p>`),
      sec('5. Reporting', `
        <p>Report suspected cheating or errors to ${mail} or through the ${link('grievance-redressal', 'grievance process')}, with the match ID and any screenshots or recordings. The app has no evidence-upload feature at present.</p>`),
    ].join('\n'),
  },

  {
    slug: 'responsible-participation',
    aliases: ['legal/responsible-gaming.html'],
    title: 'Responsible Participation Policy',
    badge: 'Responsible Participation',
    description: 'Nexus Arena Responsible Participation Policy: age limit, healthy play and how to ask for an account break.',
    body: [
      sec('1. Age', `
        <p>Nexus Arena is only for people aged 18 or over. Age is currently confirmed by self-declaration, not by government ID verification. Do not register if you are under 18.</p>`),
      sec('2. Healthy participation', `
        <ul>
          <li>Treat tournaments as entertainment and take regular breaks.</li>
          <li>If paid features are ever enabled, spend only what you can comfortably afford and review your wallet history regularly.</li>
          <li>Do not play when it affects sleep, study, work or relationships.</li>
        </ul>`),
      sec('3. Taking a break', `
        <p>The app has no self-exclusion setting. To ask us to suspend your account temporarily or permanently, email ${mail} from your registered address.</p>`),
      sec('4. Legal classification', `
        <p>How Nexus Arena tournaments are classified under Indian law, including under the Promotion and Regulation of Online Gaming Act, 2025 (in force since 1 May 2026), and any related statement: ${legal('skill/chance and online-gaming law position')}. No such statement is made on this page until it is approved.</p>`),
    ].join('\n'),
  },

  {
    slug: 'account-data-deletion',
    aliases: ['legal/account-data-deletion.html'],
    title: 'Account and Data Deletion',
    badge: 'Data Deletion',
    description: 'How to ask Nexus Arena to delete your account and personal data.',
    body: [
      sec('1. How to request', `
        <p>The app has no in-app delete button yet. To request deletion, email ${mail} from the Google email address registered with your account, with the subject <strong>Account &amp; Data Deletion Request</strong>. We may ask you to confirm your identity, for example by replying from the registered address and confirming your Free Fire UID. You may also call ${tel} for help with the request; send identifying details by email only.</p>`),
      sec('2. What happens', `
        <ul>
          <li>We review the request and, where there is no reason to keep them, delete or anonymise your profile and personal details. Receiving a request does not mean deletion is complete.</li>
          <li>Some transaction, wallet and audit records may be kept where the law, accounting, fraud prevention or an open dispute requires it. Retention periods: ${legal('retention schedule')}.</li>
          <li>If your account shows a wallet balance, contact us first so it can be handled. Funds cannot be moved out by the deletion itself, and withdrawals are not currently available (see ${link('withdrawals-and-availability', 'Withdrawals and Financial Availability')}).</li>
        </ul>`),
      sec('3. Timing', `
        <p>We handle requests manually. We will confirm receipt and process your request as promptly as reasonably possible. Committed completion time: ${owner('deletion turnaround you can honor; none is promised until supplied')}.</p>`),
      sec('4. Complaints', `
        <p>If you are unhappy with how a request was handled, use ${link('grievance-redressal', 'Grievance and Dispute Resolution')}.</p>`),
    ].join('\n'),
  },

  {
    slug: 'grievance-redressal',
    aliases: ['legal/grievance-redressal.html'],
    title: 'Grievance and Dispute Resolution',
    badge: 'Grievances',
    description: 'How to raise a complaint or dispute with Nexus Arena and how it is handled.',
    body: [
      sec('1. What you can raise', `
        <p>Account issues, tournament disputes, match results, technical problems, privacy concerns, policy violations (including suspected cheating), disputes about historical wallet or transaction records, or any other part of Nexus Arena.</p>`),
      sec('2. How to raise it', `
        <p>Email ${mail} (telephone ${tel}; email is preferred so that there is a written record). Include your registered Google email, Free Fire UID, the match ID or transaction reference, the date, and screenshots if you have them.</p>`),
      sec('3. Grievance contact', `
        <p>${grievanceContact} The support mailbox is not presented as a formally appointed statutory officer. Whether applicable law requires a designated officer, address or acknowledgement timeline: ${legal('statutory grievance-officer requirement')}.</p>`),
      sec('4. How we handle it', `
        <ul>
          <li>Acknowledgement of your complaint: ${owner('acknowledgement time, if any')}.</li>
          <li>Review by staff who were not involved in the original decision where practicable.</li>
          <li>A written reply stating the outcome and reasons. Target resolution time: ${owner('resolution time, if any')}.</li>
        </ul>`),
      sec('5. Escalation and law', `
        <p>If you are not satisfied, you may reply asking for a second review. Further remedies, forum and governing law: ${legal('dispute forum and governing law')}.</p>`),
    ].join('\n'),
  },

  {
    slug: 'payment-information',
    aliases: ['legal/payment-disclosures.html'],
    title: 'Payment Information',
    badge: 'Payments',
    description: 'Current status of payments, wallet and prizes on Nexus Arena, and what will be disclosed before they are offered.',
    body: [
      sec('1. Current status', `
        ${financialStatus}
        <p>Nexus Arena has not published approved terms for charging entry fees, accepting wallet deposits or paying cash prizes. Whether any paid feature may lawfully be offered also depends on how it is classified under the Promotion and Regulation of Online Gaming Act, 2025, which has not been determined. This page is a disclosure of that position, not an offer.</p>`),
      sec('2. The in-app wallet', `
        <p>The app has a wallet area with a balance and a transaction history. Each movement is recorded as a separate entry. Whether a particular function in your installed app version is available depends on server-side settings that this page does not confirm.</p>`),
      sec('3. What will be disclosed before paid features are offered', `
        <p>No payment or payout provider is currently engaged, and no price, fee or prize is offered. Before any paid feature is offered, this page will state:</p>
        <ul>
          <li>the currency (INR), the entry fee for each tournament and any platform fee;</li>
          <li>how prizes are funded, how they are determined and when they are paid;</li>
          <li>the payment provider and the accepted payment methods;</li>
          <li>the taxes that apply, including GST and any tax deducted on prizes;</li>
          <li>the refund, cancellation and withdrawal terms, which will also appear on the ${link('refund-cancellation-policy', 'Refund and Cancellation Policy')} and ${link('withdrawals-and-availability', 'Withdrawals and Financial Availability')} pages.</li>
        </ul>`),
      sec('4. Safety', `
        <p>Nexus Arena will never ask for your card number, PIN, OTP or password by email or message. Report suspicious requests to ${mail}.</p>`),
    ].join('\n'),
  },

  {
    slug: 'withdrawals-and-availability',
    aliases: ['legal/withdrawal-payout-policy.html'],
    title: 'Withdrawals and Financial Availability',
    badge: 'Withdrawals',
    description: 'Current availability of withdrawals on Nexus Arena and what will be disclosed before they are offered.',
    body: [
      sec('1. Current availability', `
        ${box('Withdrawals are not available', `<p>In the current Android app (version 1.0.6) the withdrawal function is switched off. Nexus Arena does not offer withdrawals, payouts or instant payouts at present, and nothing on this website promises them or any processing time.</p>`, 'warning-box')}
        ${financialStatus}`),
      sec('2. Wallet balance', `
        <p>A wallet balance shown in the app is a record of ledger entries. It should not be taken to mean that the amount can be withdrawn, now or in future.</p>`),
      sec('3. What will be published before withdrawals are offered', `
        <p>No withdrawal terms have been approved. Before withdrawals are offered, this page will state:</p>
        <ul>
          <li>the payout destinations (for example UPI or bank), minimum and maximum amounts and frequency limits;</li>
          <li>any identity (KYC) checks required;</li>
          <li>any fees and the processing time;</li>
          <li>tax deducted at source and related reporting;</li>
          <li>when a payout may be held or reversed during a fraud review or an account suspension.</li>
        </ul>`),
      sec('4. Questions', `
        <p>Email ${mail}. Complaints follow the ${link('grievance-redressal', 'grievance process')}.</p>`),
    ].join('\n'),
  },

  {
    slug: 'account-suspension-policy',
    aliases: ['legal/account-suspension-policy.html'],
    title: 'Account Suspension and Ban Policy',
    badge: 'Suspension',
    description: 'When and how Nexus Arena may suspend an account, and how to ask for a review.',
    body: [
      sec('1. Reasons', `
        <p>We may suspend or ban an account for breaches of the ${link('terms-of-service', 'Terms and Conditions')} or the ${link('fair-play-policy', 'Fair Play and Anti-Cheat Policy')}, including cheating, multiple accounts, collusion, false information or fraudulent activity. A staff member decides, and a reason is recorded.</p>`),
      sec('2. Effect', `
        <p>A suspended account may be blocked from using the app, joining tournaments and wallet functions. Handling of any wallet balance: ${legal('treatment of balances')}.</p>`),
      sec('3. Review', `
        <p>The app has no appeal screen. To ask for a review, email ${mail} or use the ${link('grievance-redressal', 'grievance process')}. Include your registered email and Free Fire UID. A fixed review time is not promised.</p>`),
    ].join('\n'),
  },

  {
    // NC70-MP: Cashfree's onboarding FAQ lists a "Shipping and delivery policy" as conditional on the business
    // model. Nexus Arena ships nothing; this page states how the online service is delivered, truthfully.
    slug: 'service-delivery',
    aliases: [],
    title: 'Service Delivery',
    badge: 'Delivery',
    description: 'How Nexus Arena delivers its online tournament service: no physical goods, what is delivered in the app today, and how a tournament is fulfilled.',
    body: [
      sec('1. No physical goods', `
        <p>Nexus Arena is an online service delivered through the Nexus Arena Android app and this website. Nothing is shipped or posted, and no physical product is sold.</p>`),
      sec('2. What is delivered today', `
        ${registrationStatus}
        <ul>
          <li><strong>Account:</strong> created immediately when you sign in with Google.</li>
          <li><strong>Profile:</strong> saved in the app when you complete the profile form.</li>
          <li><strong>Tournament listings:</strong> shown in the app; schedules and availability vary.</li>
          <li><strong>Notifications and support:</strong> in-app notices about your account, and support by email at ${mail}.</li>
        </ul>
        ${financialStatus}`),
      sec('3. How a tournament is fulfilled when joining is available', `
        <ol>
          <li>Nexus Arena staff create and schedule the tournament, and its page in the app shows the format, schedule and slots.</li>
          <li>Your registration is confirmed in the app.</li>
          <li>The room ID and password are shown in the app to registered players before the match starts.</li>
          <li>The match is played inside Free Fire, under the ${link('tournament-rules', 'Tournament Rules')}.</li>
          <li>Results are verified by staff and published in the app.</li>
        </ol>
        <p>If a tournament is cancelled, rescheduled or replayed, the ${link('refund-cancellation-policy', 'Refund and Cancellation Policy')} explains what happens. Delivery of anything you have not received can be raised through ${link('grievance-redressal', 'Grievance and Dispute Resolution')}.</p>`),
    ].join('\n'),
  },
];

// Pages shown in footer / hub, in display order.
export const FOOTER_GROUPS = [
  ['Company', ['about', 'contact', 'service-delivery']],
  ['Policies', ['privacy-policy', 'terms-of-service', 'refund-cancellation-policy', 'account-data-deletion', 'grievance-redressal']],
  ['Play', ['tournament-rules', 'fair-play-policy', 'responsible-participation', 'account-suspension-policy']],
  ['Money', ['payment-information', 'withdrawals-and-availability']],
];
